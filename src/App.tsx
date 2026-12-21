import { useCallback, useEffect, useState } from "react";
import {
  AppView,
  CallConfig,
  CallReport,
  CefrLevel,
  CorrectionMode,
  LearningProgress,
  SavedCallRecord,
  SavedVocabItem,
  ScenarioId,
  TranscriptEntry,
  TutorId,
} from "./types";
import { getScenarioById, getTutorById } from "./data/tutors";
import {
  loadHistory,
  loadProgress,
  loadVocab,
  saveHistory,
  saveProgress,
  saveVocab,
} from "./utils/storage";
import { TopBar } from "./components/TopBar";
import { LobbyView } from "./components/LobbyView";
import { ScenariosView } from "./components/ScenariosView";
import { CallStage } from "./components/CallStage";
import { PostCallReport } from "./components/PostCallReport";
import { VocabularyView } from "./components/VocabularyView";
import { HistoryView } from "./components/HistoryView";

export default function App() {
  const [view, setView] = useState<AppView>("lobby");
  const [callConfig, setCallConfig] = useState<CallConfig>({
    tutorId: "claire",
    scenarioId: "level_1_intro",
    level: "A1-A2",
    correctionMode: "coach",
    startWithCamera: true,
  });

  const [vocab, setVocab] = useState<SavedVocabItem[]>(() => loadVocab());
  const [history, setHistory] = useState<SavedCallRecord[]>(() => loadHistory());
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());
  const [activeRecord, setActiveRecord] = useState<SavedCallRecord | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  useEffect(() => {
    saveVocab(vocab);
  }, [vocab]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const markFormulaPracticed = useCallback((formulaId: string) => {
    setProgress((prev) => {
      if (prev.practicedFormulaIds.includes(formulaId)) return prev;
      const nextPracticed = [...prev.practicedFormulaIds, formulaId];
      // Check if any guided topic just became complete
      const nextCompleted = [...prev.completedTopicIds];
      const topic = getScenarioById(callConfig.scenarioId);
      if (
        topic.isGuidedTopic &&
        topic.formulas.length > 0 &&
        topic.formulas.every((f) => nextPracticed.includes(f.id)) &&
        !nextCompleted.includes(topic.id)
      ) {
        nextCompleted.push(topic.id);
      }
      return {
        practicedFormulaIds: nextPracticed,
        completedTopicIds: nextCompleted,
      };
    });
  }, [callConfig.scenarioId]);

  const addVocabItem = (
    english: string,
    french: string,
    example: string,
    category: string,
    tutorId: TutorId = callConfig.tutorId
  ) => {
    const cleanEn = english.trim();
    if (!cleanEn) return;
    setVocab((prev) => {
      if (prev.some((v) => v.english.toLowerCase() === cleanEn.toLowerCase())) {
        return prev;
      }
      const next: SavedVocabItem = {
        id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        english: cleanEn,
        french: french.trim(),
        example: example.trim() || cleanEn,
        category: category.trim() || "Expression",
        tutorId,
        mastered: false,
        createdAt: Date.now(),
      };
      return [next, ...prev];
    });
  };

  const runCallAnalysis = async (record: SavedCallRecord) => {
    const tutor = getTutorById(record.tutorId);
    const scenario = getScenarioById(record.scenarioId);
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch("/api/analyze-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: record.transcript,
          tutorName: tutor.name,
          scenarioTitle: scenario.title,
          level: record.level,
          durationSeconds: record.durationSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Impossible d'analyser l'appel.");
      }
      const report = data as CallReport;
      const updated: SavedCallRecord = { ...record, report };
      setActiveRecord(updated);
      setHistory((prev) => [
        updated,
        ...prev.filter((r) => r.id !== updated.id),
      ]);

      if (Array.isArray(report.vocabulary)) {
        report.vocabulary.forEach((v) => {
          addVocabItem(v.english, v.french, v.example, v.category, record.tutorId);
        });
      }
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : "Erreur lors de l'analyse."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartCall = (overrideScenario?: ScenarioId, forceCamera?: boolean) => {
    setCallConfig((prev) => {
      const nextScenarioId = overrideScenario ?? prev.scenarioId;
      const scenario = getScenarioById(nextScenarioId);
      return {
        ...prev,
        scenarioId: nextScenarioId,
        level: overrideScenario ? scenario.recommendedCefr : prev.level,
        startWithCamera: forceCamera ?? prev.startWithCamera,
      };
    });
    setView("call");
  };

  const handleHangUp = (transcript: TranscriptEntry[], durationSeconds: number) => {
    const record: SavedCallRecord = {
      id: `call-${Date.now()}`,
      tutorId: callConfig.tutorId,
      scenarioId: callConfig.scenarioId,
      level: callConfig.level,
      correctionMode: callConfig.correctionMode,
      durationSeconds,
      createdAt: Date.now(),
      transcript,
      report: null,
    };

    setActiveRecord(record);
    setView("report");

    if (transcript.length >= 1) {
      setHistory((prev) => [record, ...prev]);
      runCallAnalysis(record);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#F1F5F9] flex flex-col">
      {view !== "call" && (
        <TopBar
          activeView={view}
          onNavigate={setView}
          onQuickStartCall={() => handleStartCall()}
        />
      )}

      {view === "lobby" && (
        <LobbyView
          selectedTutorId={callConfig.tutorId}
          selectedScenarioId={callConfig.scenarioId}
          level={callConfig.level}
          correctionMode={callConfig.correctionMode}
          startWithCamera={callConfig.startWithCamera}
          progress={progress}
          onSelectTutor={(tutorId: TutorId) =>
            setCallConfig((prev) => ({ ...prev, tutorId }))
          }
          onSelectScenario={(scenarioId: ScenarioId) =>
            setCallConfig((prev) => ({
              ...prev,
              scenarioId,
              level: getScenarioById(scenarioId).recommendedCefr,
              startWithCamera: scenarioId === "show_and_tell" ? true : prev.startWithCamera,
            }))
          }
          onChangeLevel={(level: CefrLevel) =>
            setCallConfig((prev) => ({ ...prev, level }))
          }
          onChangeCorrectionMode={(correctionMode: CorrectionMode) =>
            setCallConfig((prev) => ({ ...prev, correctionMode }))
          }
          onToggleCamera={() =>
            setCallConfig((prev) => ({
              ...prev,
              startWithCamera: !prev.startWithCamera,
            }))
          }
          onStartCall={() => handleStartCall()}
          onOpenScenarios={() => setView("scenarios")}
          vocabCount={vocab.length}
          callCount={history.length}
        />
      )}

      {view === "scenarios" && (
        <ScenariosView
          selectedTutorId={callConfig.tutorId}
          selectedScenarioId={callConfig.scenarioId}
          progress={progress}
          onStartScenario={(scenarioId, forceCamera) =>
            handleStartCall(scenarioId, forceCamera)
          }
        />
      )}

      {view === "vocab" && (
        <VocabularyView
          items={vocab}
          defaultTutorId={callConfig.tutorId}
          onToggleMastered={(id) =>
            setVocab((prev) =>
              prev.map((item) =>
                item.id === id ? { ...item, mastered: !item.mastered } : item
              )
            )
          }
          onDelete={(id) =>
            setVocab((prev) => prev.filter((item) => item.id !== id))
          }
          onAdd={(en, fr, ex, cat) => addVocabItem(en, fr, ex, cat)}
        />
      )}

      {view === "history" && (
        <HistoryView
          records={history}
          onSelectRecord={(rec) => {
            setActiveRecord(rec);
            setAnalyzeError(null);
            setView("report");
          }}
          onDeleteRecord={(id) =>
            setHistory((prev) => prev.filter((r) => r.id !== id))
          }
          onStartCall={() => handleStartCall()}
        />
      )}

      {view === "report" && activeRecord && (
        <PostCallReport
          record={activeRecord}
          loading={analyzing}
          error={analyzeError}
          onRetryAnalyze={() => runCallAnalysis(activeRecord)}
          onStartNewCall={() => handleStartCall()}
          onOpenVocab={() => setView("vocab")}
          onBackToLobby={() => setView("lobby")}
          onSaveExpression={(en, fr, ex, cat) =>
            addVocabItem(en, fr, ex, cat, activeRecord.tutorId)
          }
        />
      )}

      {view === "call" && (
        <CallStage
          config={callConfig}
          practicedFormulaIds={progress.practicedFormulaIds}
          onMarkFormulaPracticed={markFormulaPracticed}
          onUpdateConfig={(patch) =>
            setCallConfig((prev) => ({ ...prev, ...patch }))
          }
          onHangUp={handleHangUp}
          onQuickSavePhrase={(en, fr, ex, cat) =>
            addVocabItem(en, fr, ex || en, cat || "Expression", callConfig.tutorId)
          }
        />
      )}
    </div>
  );
}
