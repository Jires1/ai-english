import { useState } from "react";
import { Video, VideoOff, Volume2, Loader2, ArrowRight, Mic, CheckCircle2 } from "lucide-react";
import {
  CefrLevel,
  CorrectionMode,
  LearningProgress,
  Scenario,
  ScenarioId,
  Tutor,
  TutorId,
} from "../types";
import { CORRECTION_MODES, GUIDED_TOPICS, LEVELS, TUTORS } from "../data/tutors";
import { TutorAvatar } from "./TutorAvatar";
import { playTutorTts } from "../utils/audio";

interface LobbyViewProps {
  selectedTutorId: TutorId;
  selectedScenarioId: ScenarioId;
  level: CefrLevel;
  correctionMode: CorrectionMode;
  startWithCamera: boolean;
  progress: LearningProgress;
  onSelectTutor: (id: TutorId) => void;
  onSelectScenario: (id: ScenarioId) => void;
  onChangeLevel: (level: CefrLevel) => void;
  onChangeCorrectionMode: (mode: CorrectionMode) => void;
  onToggleCamera: () => void;
  onStartCall: () => void;
  onOpenScenarios: () => void;
  vocabCount: number;
  callCount: number;
}

export function LobbyView({
  selectedTutorId,
  selectedScenarioId,
  level,
  correctionMode,
  startWithCamera,
  progress,
  onSelectTutor,
  onSelectScenario,
  onChangeLevel,
  onChangeCorrectionMode,
  onToggleCamera,
  onStartCall,
  onOpenScenarios,
  vocabCount,
  callCount,
}: LobbyViewProps) {
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const activeTutor: Tutor = TUTORS.find((t) => t.id === selectedTutorId) || TUTORS[0];
  const activeScenario: Scenario =
    GUIDED_TOPICS.find((s) => s.id === selectedScenarioId) || GUIDED_TOPICS[0];
  const activeCorrection =
    CORRECTION_MODES.find((c) => c.id === correctionMode) || CORRECTION_MODES[0];

  const handlePreviewVoice = async (tutor: Tutor) => {
    setPreviewError(null);
    setPreviewLoadingId(tutor.id);
    try {
      await playTutorTts(tutor.sampleGreeting, tutor.id);
    } catch (err) {
      setPreviewError(
        err instanceof Error ? err.message : "Lecture audio indisponible."
      );
    } finally {
      setPreviewLoadingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10 lg:py-14 space-y-16">
      {/* Hero 2-column balanced split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Left: Editorial headline + concise session settings */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-sky-400">
              Appel vidéo animé · Aide en français & épellation
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-white">
              Apprenez l'anglais pas à pas, en face à face.
            </h1>
            <p className="text-base leading-relaxed text-slate-400 max-w-[46ch]">
              Un tuteur vivant qui comprend votre français dès que vous bloquez, épelle chaque mot difficile et vous guide du Niveau 1 jusqu'à B2.
            </p>
          </div>

          <div className="space-y-6 pt-2">
            {/* Level selector */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-300">Votre rythme</span>
                <span className="text-slate-500">
                  {LEVELS.find((l) => l.id === level)?.hint}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#121820] p-1 border border-white/[0.06]">
                {LEVELS.map((item) => {
                  const active = level === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeLevel(item.id)}
                      className={`py-2 px-3 rounded-md text-xs font-medium font-mono tabular-nums cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                        active
                          ? "bg-white text-[#0B0F14]"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Correction style selector */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-300">Style de coaching</span>
                <span className="text-slate-500 truncate max-w-[230px]">
                  {activeCorrection.description}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#121820] p-1 border border-white/[0.06]">
                {CORRECTION_MODES.map((item) => {
                  const active = correctionMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeCorrectionMode(item.id)}
                      className={`py-2 px-3 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                        active
                          ? "bg-white text-[#0B0F14]"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA + camera toggle */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartCall}
                className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#06121C] font-semibold text-sm cursor-pointer whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F14]"
              >
                <Video className="h-4 w-4 shrink-0" />
                {activeScenario.levelNumber
                  ? `Démarrer ${activeScenario.shortLabel}`
                  : `Appeler ${activeTutor.name}`}
              </button>

              <button
                type="button"
                onClick={onToggleCamera}
                aria-pressed={startWithCamera}
                className={`inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border text-sm font-medium cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                  startWithCamera
                    ? "bg-[#121820] border-white/[0.12] text-slate-100 hover:border-white/[0.25]"
                    : "bg-transparent border-white/[0.08] text-slate-400 hover:text-slate-200"
                }`}
              >
                {startWithCamera ? (
                  <>
                    <Video className="h-4 w-4 text-sky-400" />
                    Caméra activée
                  </>
                ) : (
                  <>
                    <VideoOff className="h-4 w-4" />
                    Audio seul
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5" />
                Parlez français ou anglais
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{vocabCount} mots</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{callCount} appels</span>
            </div>
          </div>
        </div>

        {/* Right: Featured living FaceTime preview window */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="relative flex-1 min-h-[340px] sm:min-h-[420px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#121820]">
            <TutorAvatar
              tutor={activeTutor}
              alive
              className="absolute inset-0 w-full h-full"
            />

            {/* Measured bottom gradient scrim for legible overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#06090D]/95 via-[#06090D]/55 to-transparent"
            />

            {/* Top subtle label */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
              <div className="rounded-lg bg-[#0B0F14]/75 backdrop-blur-md border border-white/[0.1] px-3 py-1.5 text-xs text-slate-200 truncate">
                {activeScenario.levelNumber
                  ? `Niveau ${activeScenario.levelNumber} · ${activeScenario.title}`
                  : activeScenario.title}
              </div>
              <button
                type="button"
                onClick={() => handlePreviewVoice(activeTutor)}
                disabled={previewLoadingId === activeTutor.id}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B0F14]/75 hover:bg-[#0B0F14]/90 backdrop-blur-md border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-white cursor-pointer whitespace-nowrap transition-colors duration-150 disabled:opacity-70"
              >
                {previewLoadingId === activeTutor.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                )}
                Écouter sa voix
              </button>
            </div>

            {/* Bottom info overlay */}
            <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="font-display text-2xl font-semibold text-white">
                  {activeTutor.name}
                </h2>
                <span className="text-sm text-slate-300">
                  {activeTutor.city} · {activeTutor.accentLabel} · {activeTutor.specialty}
                </span>
              </div>
              <p className="text-sm text-slate-200/90 italic max-w-[54ch]">
                « {activeTutor.sampleGreeting} »
              </p>
              {previewError && (
                <p className="text-xs text-rose-300 mt-1">{previewError}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* First beginner progressive topics right on the lobby */}
      <section className="space-y-5 border-t border-white/[0.07] pt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Commencez depuis le niveau débutant
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Des conversations guidées où votre tuteur enseigne chaque formule et coche votre progression en direct.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenScenarios}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            Voir les 8 niveaux
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GUIDED_TOPICS.slice(0, 3).map((topic) => {
            const active = topic.id === selectedScenarioId;
            const doneCount = topic.formulas.filter((f) =>
              progress.practicedFormulaIds.includes(f.id)
            ).length;
            const complete =
              progress.completedTopicIds.includes(topic.id) ||
              (topic.formulas.length > 0 && doneCount === topic.formulas.length);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onSelectScenario(topic.id)}
                className={`text-left p-5 rounded-xl border cursor-pointer transition-colors duration-150 space-y-2 ${
                  active
                    ? "border-sky-400 bg-[#141C26]"
                    : "border-white/[0.07] bg-[#10161E] hover:border-white/[0.18]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-sky-400 font-medium">
                    Niveau {topic.levelNumber} · {topic.cefrTag}
                  </span>
                  {complete ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Fait
                    </span>
                  ) : (
                    <span className="text-slate-500 tabular-nums">
                      {doneCount}/{topic.formulas.length} formules
                    </span>
                  )}
                </div>
                <p className="font-display text-base font-semibold text-white">
                  {topic.title}
                </p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {topic.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tutor selection row */}
      <section className="space-y-5 border-t border-white/[0.07] pt-10">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Choisissez votre interlocuteur
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Trois accents et visages expressifs pour entraîner votre oreille à l'oral.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TUTORS.map((tutor) => {
            const isSelected = tutor.id === selectedTutorId;
            return (
              <button
                key={tutor.id}
                type="button"
                onClick={() => onSelectTutor(tutor.id)}
                className={`group text-left rounded-xl overflow-hidden border transition-colors duration-150 cursor-pointer flex flex-col ${
                  isSelected
                    ? "border-sky-400 bg-[#141C26]"
                    : "border-white/[0.07] bg-[#10161E] hover:border-white/[0.18]"
                }`}
              >
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <TutorAvatar
                    tutor={tutor}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 space-y-1.5 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-semibold text-white">
                      {tutor.name}
                    </span>
                    <span className="text-xs text-slate-400">{tutor.city}</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {tutor.accentLabel} · {tutor.specialty}
                  </p>
                  <p className="text-sm text-slate-300/90 leading-relaxed pt-1">
                    {tutor.bio}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
