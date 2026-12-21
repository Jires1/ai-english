import { LearningProgress, SavedCallRecord, SavedVocabItem } from "../types";

const VOCAB_KEY = "parlo_vocab_v1";
const HISTORY_KEY = "parlo_history_v1";
const PROGRESS_KEY = "parlo_progress_v1";

const STARTER_VOCAB: SavedVocabItem[] = [
  {
    id: "seed-1",
    english: "Nice to meet you",
    french: "Enchanté(e) de faire votre connaissance",
    example: "Hi Claire! Nice to meet you.",
    category: "Niveau 1",
    tutorId: "claire",
    mastered: false,
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: "seed-2",
    english: "How do you spell that?",
    french: "Comment ça s'épelle ?",
    example: "Sorry, how do you spell that word?",
    category: "Niveau 2",
    tutorId: "claire",
    mastered: false,
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: "seed-3",
    english: "Could I get it to go?",
    french: "Puis-je l'avoir à emporter ?",
    example: "One cappuccino, please. Could I get it to go?",
    category: "Niveau 4",
    tutorId: "sofia",
    mastered: false,
    createdAt: Date.now() - 86400000,
  },
];

export function loadVocab(): SavedVocabItem[] {
  try {
    const raw = localStorage.getItem(VOCAB_KEY);
    if (!raw) return STARTER_VOCAB;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : STARTER_VOCAB;
  } catch {
    return STARTER_VOCAB;
  }
}

export function saveVocab(items: SavedVocabItem[]): void {
  try {
    localStorage.setItem(VOCAB_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota issues
  }
}

export function loadHistory(): SavedCallRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: SavedCallRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, 40)));
  } catch {
    // ignore storage quota issues
  }
}

export function loadProgress(): LearningProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { practicedFormulaIds: [], completedTopicIds: [] };
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    return {
      practicedFormulaIds: Array.isArray(parsed.practicedFormulaIds)
        ? parsed.practicedFormulaIds
        : [],
      completedTopicIds: Array.isArray(parsed.completedTopicIds)
        ? parsed.completedTopicIds
        : [],
    };
  } catch {
    return { practicedFormulaIds: [], completedTopicIds: [] };
  }
}

export function saveProgress(progress: LearningProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
