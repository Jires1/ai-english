import { useState } from "react";
import { Video, Volume2, Loader2, Camera, CheckCircle2, Circle } from "lucide-react";
import { LearningProgress, ScenarioId, TutorId } from "../types";
import { GUIDED_TOPICS, OPEN_SCENARIOS, getTutorById } from "../data/tutors";
import { playTutorTts } from "../utils/audio";

interface ScenariosViewProps {
  selectedTutorId: TutorId;
  selectedScenarioId: ScenarioId;
  progress: LearningProgress;
  onStartScenario: (scenarioId: ScenarioId, forceCamera?: boolean) => void;
}

export function ScenariosView({
  selectedTutorId,
  selectedScenarioId,
  progress,
  onStartScenario,
}: ScenariosViewProps) {
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tutor = getTutorById(selectedTutorId);

  const handlePlay = async (text: string, slow = false) => {
    const key = `${text}-${slow}`;
    setError(null);
    setPlayingKey(key);
    try {
      await playTutorTts(text, tutor.id, slow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lecture impossible.");
    } finally {
      setPlayingKey(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10 lg:py-14 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium tracking-wide text-sky-400">
          Parcours progressif · Du débutant absolu à B2
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
          Apprenez les formules étape par étape, en appel vidéo.
        </h1>
        <p className="text-base text-slate-400">
          Chaque niveau vous enseigne les expressions essentielles avec {tutor.name} : prononciation guidée, aide en français et épellation dès que vous hésitez.
        </p>
        {error && <p className="text-sm text-rose-300">{error}</p>}
      </div>

      {/* Progressive Curriculum: Niveau 1 -> Niveau 8 */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] pb-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Sujets guidés par niveau
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {progress.completedTopicIds.length} / {GUIDED_TOPICS.length} niveaux complétés
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {GUIDED_TOPICS.map((topic) => {
            const practicedInTopic = topic.formulas.filter((f) =>
              progress.practicedFormulaIds.includes(f.id)
            ).length;
            const totalFormulas = topic.formulas.length;
            const isComplete =
              progress.completedTopicIds.includes(topic.id) ||
              (totalFormulas > 0 && practicedInTopic === totalFormulas);
            const isSelected = topic.id === selectedScenarioId;

            return (
              <article
                key={topic.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${
                  isSelected
                    ? "border-sky-400/70 bg-[#131C26]"
                    : "border-white/[0.08] bg-[#10161E]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                        <span className="text-sky-400 font-medium">
                          Niveau {topic.levelNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{topic.cefrTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{topic.recommendedLevel}</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-white">
                        {topic.title}
                      </h3>
                    </div>

                    <span
                      className={`text-xs font-medium shrink-0 inline-flex items-center gap-1.5 ${
                        isComplete ? "text-emerald-400" : "text-slate-500"
                      }`}
                    >
                      {isComplete ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Terminé
                        </>
                      ) : (
                        <span className="tabular-nums">
                          {practicedInTopic}/{totalFormulas}
                        </span>
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {topic.description}
                  </p>

                  {/* Key formulas to practice in this level */}
                  <div className="border-t border-white/[0.06] pt-3.5 space-y-2.5">
                    <p className="text-xs font-medium text-slate-400">
                      Formules clés enseignées dans ce niveau
                    </p>
                    {topic.formulas.map((f) => {
                      const done = progress.practicedFormulaIds.includes(f.id);
                      const playNormKey = `${f.en}-false`;
                      const playSlowKey = `${f.en}-true`;
                      return (
                        <div
                          key={f.id}
                          className="flex items-start justify-between gap-3 py-1"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm text-slate-100 leading-snug">
                                {f.en}
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {f.fr}
                                <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                                <span className="text-slate-500 italic">{f.phoneticFr}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handlePlay(f.en, true)}
                              title="Écouter lentement"
                              className="px-2 py-1 rounded-md text-[11px] text-slate-400 hover:text-sky-300 hover:bg-white/[0.05] cursor-pointer"
                            >
                              {playingKey === playSlowKey ? "…" : "Lent"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePlay(f.en, false)}
                              aria-label={`Écouter ${f.en}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.05] cursor-pointer"
                            >
                              {playingKey === playNormKey ? (
                                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <span className="text-xs text-slate-500 truncate max-w-[260px]">
                    {topic.objective}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartScenario(topic.id)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Video className="h-4 w-4" />
                    {isComplete ? "Refaire" : "Commencer"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Open practice modes */}
      <section className="space-y-4 border-t border-white/[0.07] pt-10">
        <h2 className="font-display text-xl font-semibold text-white">
          Pratique libre & caméra
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {OPEN_SCENARIOS.map((scenario) => (
            <article
              key={scenario.id}
              className="rounded-2xl border border-white/[0.08] bg-[#10161E] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {scenario.title}
                  </h3>
                  {scenario.usesCamera && (
                    <span className="inline-flex items-center gap-1 text-xs text-sky-300">
                      <Camera className="h-3.5 w-3.5" />
                      Caméra
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {scenario.description}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onStartScenario(scenario.id, scenario.usesCamera ? true : undefined)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.15] hover:bg-white/[0.06] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
                >
                  <Video className="h-4 w-4 text-sky-400" />
                  Lancer
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
