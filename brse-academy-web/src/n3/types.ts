export interface VocabTableItem {
  id: number;
  kanji: string;
  hira: string;
  hanViet: string;
  meaning: string;
  freq: number;
}

export interface SynonymPairItem {
  id: number;
  word1: string;
  hanViet1: string;
  word2: string;
  hanViet2: string;
  meaning: string;
}

export interface GrammarExample {
  jp: string;
  vi: string;
}

export interface GrammarPatternItem {
  id: number;
  pattern: string;
  meaning: string;
  examples: GrammarExample[];
}

export type ExerciseCategoryKey =
  | "kanji"
  | "vocab"
  | "synonym"
  | "usage"
  | "grammar"
  | "star";

export interface PracticeQuestion {
  id: number;
  section?: string;
  prompt: string;
  underlined?: string;
  options: string[];
  answer: number; // 1..4
  starOrder?: number[]; // 4 numbers [a,b,c,d] for star questions
  vi: string;
  explain: string;
}

export interface N3StudyBundle {
  kanji282: VocabTableItem[];
  vocab540: VocabTableItem[];
  synonyms100: SynonymPairItem[];
  grammar75: GrammarPatternItem[];
}

export type N3QuestionsBundle = Record<ExerciseCategoryKey, PracticeQuestion[]>;

export type N3MondaiKey = "m1" | "m2" | "m3" | "m4" | "m5" | "m6" | "m7" | "m8";

export interface N3ExamQuestion {
  id: number;
  mondai: N3MondaiKey;
  prompt: string;
  underlined?: string;
  options: string[];
  answer: number; // 1..4
  starOrder?: number[];
  vi: string;
  explain: string;
}

export interface N3FullExam {
  day: number;
  title: string;
  tongueTwister?: string;
  passage?: string;
  passageNotes?: string[];
  passageVi?: string;
  questions: N3ExamQuestion[];
}
