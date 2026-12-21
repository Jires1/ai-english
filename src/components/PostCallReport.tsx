import { useState } from "react";
import {
  Volume2,
  Loader2,
  Video,
  BookOpen,
  ArrowLeft,
  Check,
  BookmarkPlus,
} from "lucide-react";
import { SavedCallRecord } from "../types";
import { getScenarioById, getTutorById } from "../data/tutors";
import { formatDuration } from "../utils/storage";
import { playTutorTts } from "../utils/audio";

interface PostCallReportProps {
  record: SavedCallRecord;
  loading: boolean;
  error: string | null;
  onRetryAnalyze: () => void;
  onStartNewCall: () => void;
  onOpenVocab: () => void;
  onBackToLobby: () => void;
  onSaveExpression: (english: string, french: string, example: string, category: string) => void;
}

export function PostCallReport({
  record,
  loading,
  error,
  onRetryAnalyze,
  onStartNewCall,
  onOpenVocab,
  onBackToLobby,
  onSaveExpression,
}: PostCallReportProps) {
  const tutor = getTutorById(record.tutorId);
  const scenario = getScenarioById(record.scenarioId);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const [savedSet, setSavedSet] = useState<Set<string>>(new Set());

  const handlePlay = async (text: string) => {
    setPlayingText(text);
    try {
      await playTutorTts(text, tutor.id);
    } catch {
      // ignore
    } finally {
      setPlayingText(null);
    }
  };

  const handleSave = (english: string, french: string, example: string, category: string) => {
    onSaveExpression(english, french, example, category);
    setSavedSet((prev) => new Set(prev).add(english));
  };

  const report = record.report;

  return (
    <main className="mx-auto max-w-[980px] px-6 py-10 lg:px-10 lg:py-14 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au salon
          </button>
          <h1 className="font-display text-3xl font-semibold text-white">
            Bilan de votre appel avec {tutor.name}
          </h1>
          <p className="text-sm text-slate-400 tabular-nums">
            {scenario.title} · {formatDuration(record.durationSeconds)} · {record.transcript.length} échanges
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenVocab}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.12] text-sm font-medium text-slate-200 hover:bg-white/[0.05] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            Voir le carnet
          </button>
          <button
            type="button"
            onClick={onStartNewCall}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Video className="h-4 w-4" />
            Nouvel appel
          </button>
        </div>
      </div>

      {loading && (
        <div className="py-20 text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-sky-400 mx-auto" />
          <p className="font-display text-xl text-white">
            Analyse de votre conversation…
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Nous préparons vos corrections personnalisées et les expressions clés à retenir.
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-6 space-y-3">
          <p className="text-sm text-rose-200">{error}</p>
          {record.transcript.length > 0 && (
            <button
              type="button"
              onClick={onRetryAnalyze}
              className="px-4 py-2 rounded-lg bg-sky-400 text-[#06121C] text-sm font-semibold cursor-pointer"
            >
              Relancer l'analyse
            </button>
          )}
        </div>
      )}

      {!loading && !error && !report && record.transcript.length === 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#10161E] p-8 text-center space-y-3">
          <p className="font-display text-xl text-white">
            Appel trop court pour un bilan
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Parlez au moins une ou deux fois avec {tutor.name} pour recevoir vos corrections personnalisées et enrichir votre carnet.
          </p>
        </div>
      )}

      {!loading && report && (
        <div className="space-y-10">
          {/* Summary strip */}
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6 rounded-2xl border border-white/[0.08] bg-[#10161E] p-6">
            <div className="md:col-span-8 space-y-2">
              <p className="text-xs font-medium text-sky-400">Synthèse</p>
              <p className="text-base text-slate-100 leading-relaxed">
                {report.summary}
              </p>
              <p className="text-sm text-slate-400 pt-1">{report.fluencyNote}</p>
            </div>
            <div className="md:col-span-4 md:border-l md:border-white/[0.08] md:pl-6 flex flex-col justify-center space-y-1">
              <span className="text-xs text-slate-400">Niveau observé</span>
              <span className="font-display text-4xl font-semibold text-white font-mono tabular-nums">
                {report.estimatedLevel}
              </span>
              <span className="text-xs text-slate-500">
                Objectif sélectionné : {record.level}
              </span>
            </div>
          </section>

          {/* Strengths */}
          {report.strengths.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-white">
                Points forts
              </h2>
              <ul className="space-y-2">
                {report.strengths.map((s, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-300 leading-relaxed"
                  >
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Corrections */}
          {report.corrections.length > 0 && (
            <section className="space-y-4 border-t border-white/[0.07] pt-8">
              <h2 className="font-display text-xl font-semibold text-white">
                Corrections & formulations plus naturelles
              </h2>
              <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#10161E] overflow-hidden">
                {report.corrections.map((item, idx) => (
                  <div key={idx} className="p-5 space-y-2.5">
                    <p className="text-sm text-slate-400 line-through decoration-rose-400/60">
                      {item.original}
                    </p>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-base font-medium text-emerald-300">
                        {item.better}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePlay(item.better)}
                          aria-label="Écouter la version naturelle"
                          className="p-2 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.05] cursor-pointer"
                        >
                          {playingText === item.better ? (
                            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSave(item.better, item.explanationFr, item.better, "Correction")
                          }
                          aria-label="Ajouter au carnet"
                          className="p-2 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-white/[0.05] cursor-pointer"
                        >
                          {savedSet.has(item.better) ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <BookmarkPlus className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-300">{item.explanationFr}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Key vocabulary */}
          {report.vocabulary.length > 0 && (
            <section className="space-y-4 border-t border-white/[0.07] pt-8">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold text-white">
                  Vocabulaire à retenir
                </h2>
                <span className="text-xs text-slate-400">
                  Ajouté automatiquement à votre carnet
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.vocabulary.map((word) => (
                  <div
                    key={word.english}
                    className="rounded-xl border border-white/[0.08] bg-[#10161E] p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-semibold text-white">
                          {word.english}
                        </p>
                        <p className="text-sm text-sky-300">{word.french}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePlay(word.example || word.english)}
                        aria-label={`Écouter ${word.english}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.05] cursor-pointer shrink-0"
                      >
                        {playingText === (word.example || word.english) ? (
                          <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 italic">« {word.example} »</p>
                    <p className="text-xs text-slate-500">{word.category}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
