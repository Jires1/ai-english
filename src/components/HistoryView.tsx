import { ArrowRight, Trash2, Video } from "lucide-react";
import { SavedCallRecord } from "../types";
import { getScenarioById, getTutorById } from "../data/tutors";
import { formatDuration } from "../utils/storage";
import { TutorAvatar } from "./TutorAvatar";

interface HistoryViewProps {
  records: SavedCallRecord[];
  onSelectRecord: (record: SavedCallRecord) => void;
  onDeleteRecord: (id: string) => void;
  onStartCall: () => void;
}

export function HistoryView({
  records,
  onSelectRecord,
  onDeleteRecord,
  onStartCall,
}: HistoryViewProps) {
  return (
    <main className="mx-auto max-w-[1040px] px-6 py-10 lg:px-10 lg:py-14 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium tracking-wide text-sky-400">
          Journal de progression
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          Historique de vos appels
        </h1>
        <p className="text-sm text-slate-400">
          Retrouvez vos bilans, vos corrections et suivez l'évolution de votre niveau oral.
        </p>
      </div>

      {records.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#10161E] p-12 text-center space-y-4">
          <p className="font-display text-xl text-white">
            Aucun appel enregistré pour le moment
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Lancez votre premier FaceTime avec Claire, Marcus ou Sofia pour générer votre premier bilan personnalisé.
          </p>
          <button
            type="button"
            onClick={onStartCall}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-sm font-semibold cursor-pointer"
          >
            <Video className="h-4 w-4" />
            Lancer un appel
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#10161E] overflow-hidden">
          {records.map((rec) => {
            const tutor = getTutorById(rec.tutorId);
            const scenario = getScenarioById(rec.scenarioId);
            const dateLabel = new Date(rec.createdAt).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={rec.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-5 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-14 w-20 rounded-lg overflow-hidden shrink-0 border border-white/[0.08]">
                    <TutorAvatar tutor={tutor} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="font-display text-base font-semibold text-white truncate">
                      {tutor.name} — {scenario.title}
                    </h2>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {dateLabel} · {formatDuration(rec.durationSeconds)} ·{" "}
                      {rec.report?.estimatedLevel || rec.level}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    Voir le bilan
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    aria-label="Supprimer cet appel"
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.04] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
