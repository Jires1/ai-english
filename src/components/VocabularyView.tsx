import React, { useMemo, useState } from "react";
import { Volume2, Loader2, Trash2, Check, Plus, Eye, EyeOff, Search } from "lucide-react";
import { SavedVocabItem, TutorId } from "../types";
import { playTutorTts } from "../utils/audio";

interface VocabularyViewProps {
  items: SavedVocabItem[];
  defaultTutorId: TutorId;
  onToggleMastered: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (english: string, french: string, example: string, category: string) => void;
}

export function VocabularyView({
  items,
  defaultTutorId,
  onToggleMastered,
  onDelete,
  onAdd,
}: VocabularyViewProps) {
  const [filter, setFilter] = useState<"all" | "review" | "mastered">("all");
  const [search, setSearch] = useState("");
  const [quizMode, setQuizMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newEn, setNewEn] = useState("");
  const [newFr, setNewFr] = useState("");
  const [newEx, setNewEx] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "review" && item.mastered) return false;
      if (filter === "mastered" && !item.mastered) return false;
      if (!q) return true;
      return (
        item.english.toLowerCase().includes(q) ||
        item.french.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const masteredCount = items.filter((i) => i.mastered).length;

  const handlePlay = async (item: SavedVocabItem) => {
    setPlayingId(item.id);
    try {
      await playTutorTts(item.example || item.english, item.tutorId || defaultTutorId);
    } catch {
      // ignore
    } finally {
      setPlayingId(null);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEn.trim() || !newFr.trim()) return;
    onAdd(newEn.trim(), newFr.trim(), newEx.trim() || newEn.trim(), "Personnel");
    setNewEn("");
    setNewFr("");
    setNewEx("");
    setShowAdd(false);
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <main className="mx-auto max-w-[1160px] px-6 py-10 lg:px-10 lg:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-sky-400">
            Carnet personnel · {masteredCount} / {items.length} maîtrisées
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            Votre vocabulaire appris en appel.
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-sm font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Ajouter une expression
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-white/[0.1] bg-[#10161E] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="vocab-en" className="text-xs text-slate-400">
              En anglais
            </label>
            <input
              id="vocab-en"
              type="text"
              required
              value={newEn}
              onChange={(e) => setNewEn(e.target.value)}
              placeholder="Ex : To catch up"
              className="w-full rounded-lg bg-[#0B0F14] border border-white/[0.12] px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="vocab-fr" className="text-xs text-slate-400">
              En français
            </label>
            <input
              id="vocab-fr"
              type="text"
              required
              value={newFr}
              onChange={(e) => setNewFr(e.target.value)}
              placeholder="Ex : Prendre des nouvelles"
              className="w-full rounded-lg bg-[#0B0F14] border border-white/[0.12] px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="vocab-ex" className="text-xs text-slate-400">
                Exemple (optionnel)
              </label>
              <input
                id="vocab-ex"
                type="text"
                value={newEx}
                onChange={(e) => setNewEx(e.target.value)}
                placeholder="Let's catch up soon!"
                className="w-full rounded-lg bg-[#0B0F14] border border-white/[0.12] px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-white text-[#0B0F14] text-sm font-semibold cursor-pointer h-[38px]"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121820] border border-white/[0.06]">
          {[
            { id: "all", label: "Toutes" },
            { id: "review", label: "À revoir" },
            { id: "mastered", label: "Maîtrisées" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as "all" | "review" | "mastered")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? "bg-white text-[#0B0F14]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="rounded-lg bg-[#121820] border border-white/[0.08] pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-52"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setQuizMode((q) => !q);
              setRevealedIds(new Set());
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
              quizMode
                ? "border-sky-400/50 bg-sky-400/15 text-sky-300"
                : "border-white/[0.1] text-slate-300 hover:bg-white/[0.04]"
            }`}
          >
            {quizMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            Mode révision
          </button>
        </div>
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-400">
          Aucune expression ne correspond à ce filtre.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const hidden = quizMode && !revealedIds.has(item.id);
            return (
              <article
                key={item.id}
                className="rounded-xl border border-white/[0.08] bg-[#10161E] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-white">
                        {item.english}
                      </h2>
                      {hidden ? (
                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          className="text-xs text-sky-400 hover:text-sky-300 mt-1 cursor-pointer"
                        >
                          Afficher la traduction
                        </button>
                      ) : (
                        <p className="text-sm text-sky-300 mt-0.5">{item.french}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlay(item)}
                      aria-label={`Écouter ${item.english}`}
                      className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.06] cursor-pointer"
                    >
                      {playingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {item.example && !hidden && (
                    <p className="text-xs text-slate-400 italic leading-relaxed">
                      « {item.example} »
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
                  <span className="text-slate-500">{item.category}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleMastered(item.id)}
                      className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        item.mastered
                          ? "text-emerald-400"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {item.mastered ? "Maîtrisée" : "Marquer acquise"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="Supprimer"
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
