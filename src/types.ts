export type TutorId = "claire" | "marcus" | "sofia";
export type ScenarioId =
  | "level_1_intro"
  | "level_2_polite"
  | "level_3_daily"
  | "level_4_cafe"
  | "level_5_travel"
  | "level_6_past"
  | "level_7_interview"
  | "level_8_debate"
  | "free_talk"
  | "show_and_tell";

export type CefrLevel = "A1-A2" | "B1-B2" | "C1";
export type CorrectionMode = "gentle" | "coach" | "immersion";

export type TutorExpression =
  | "warm_smile"
  | "listening"
  | "encouraging"
  | "curious"
  | "celebrating";

export type AppView = "lobby" | "scenarios" | "vocab" | "history" | "call" | "report";

export interface Tutor {
  id: TutorId;
  name: string;
  city: string;
  accentLabel: string;
  specialty: string;
  bio: string;
  voiceName: string;
  sampleGreeting: string;
  imageUrl: string;
  /** Photorealistic expression frames edited from the exact same base photo */
  speakingImageUrl: string;
  blinkImageUrl: string;
  /** Tailored focal point and zoom so every generated photo frames like a real FaceTime camera */
  imageClassName: string;
  accentColor: string;
}

export interface TopicFormula {
  id: string;
  en: string;
  fr: string;
  phoneticFr: string;
  example?: string;
}

export interface Scenario {
  id: ScenarioId;
  /** Optional level number for the structured beginner-to-advanced track */
  levelNumber?: number;
  cefrTag?: string;
  title: string;
  shortLabel: string;
  description: string;
  objective?: string;
  recommendedLevel: string;
  recommendedCefr: CefrLevel;
  usesCamera?: boolean;
  isGuidedTopic?: boolean;
  formulas: TopicFormula[];
  starterPhrases: Array<{ en: string; fr: string }>;
}

export interface WordCoachCard {
  id: string;
  frenchWord: string;
  englishWord: string;
  spelling: string;
  phoneticFr: string;
  exampleSentence: string;
}

export interface TranscriptEntry {
  id: string;
  role: "tutor" | "user";
  text: string;
  timestamp: number;
  translationFr?: string;
}

export interface CallConfig {
  tutorId: TutorId;
  scenarioId: ScenarioId;
  level: CefrLevel;
  correctionMode: CorrectionMode;
  startWithCamera: boolean;
}

export interface CorrectionItem {
  original: string;
  better: string;
  explanationFr: string;
}

export interface VocabSuggestion {
  english: string;
  french: string;
  example: string;
  category: string;
}

export interface CallReport {
  summary: string;
  estimatedLevel: string;
  fluencyNote: string;
  strengths: string[];
  corrections: CorrectionItem[];
  vocabulary: VocabSuggestion[];
}

export interface SavedVocabItem extends VocabSuggestion {
  id: string;
  tutorId: TutorId;
  mastered: boolean;
  createdAt: number;
}

export interface SavedCallRecord {
  id: string;
  tutorId: TutorId;
  scenarioId: ScenarioId;
  level: CefrLevel;
  correctionMode: CorrectionMode;
  durationSeconds: number;
  createdAt: number;
  transcript: TranscriptEntry[];
  report: CallReport | null;
}

export interface LearningProgress {
  practicedFormulaIds: string[];
  completedTopicIds: string[];
}
