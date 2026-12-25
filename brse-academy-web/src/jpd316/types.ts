export interface Jpd316KanjiWord {
  word: string;
  read: string;
  meaning: string;
}

export interface Jpd316Kanji {
  id: string;
  kanji: string;
  hanViet: string;
  on: string;
  kun: string;
  words: Jpd316KanjiWord[];
}

export interface Jpd316GrammarExample {
  jp: string;
  read?: string;
  vi: string;
}

export interface Jpd316GrammarPitfall {
  wrong: string;
  right: string;
  note: string;
}

export interface Jpd316QuickCheck {
  prompt: string;
  options: string[];
  answer: number; // 1..4
  explain: string;
}

export interface Jpd316Grammar {
  id: string;
  pattern: string;
  slot?: string;
  connection: string;
  meaningVi: string;
  nuance?: string;
  examples: Jpd316GrammarExample[];
  pitfall?: Jpd316GrammarPitfall;
  quickCheck?: Jpd316QuickCheck;
}

export interface Jpd316Vocab {
  word: string;
  read: string;
  hanViet?: string;
  meaning: string;
  exampleJp?: string;
  exampleVi?: string;
  tag?: string;
}

export interface Jpd316DialogueLine {
  speaker: string;
  jp: string;
  vi: string;
}

export interface Jpd316Dialogue {
  title: string;
  context: string;
  lines: Jpd316DialogueLine[];
}

export type Jpd316QuestionType = "kanji" | "vocab" | "grammar" | "usage";

export interface Jpd316Question {
  id: number;
  type: Jpd316QuestionType;
  prompt: string;
  underlined?: string;
  options: string[];
  answer: number; // 1..4
  vi: string;
  explain: string;
}

export interface Jpd316Lesson {
  day: number;
  titleJp: string;
  titleVi: string;
  theme: string;
  canDo: string[];
  kanji: Jpd316Kanji[];
  grammar: Jpd316Grammar[];
  vocab: Jpd316Vocab[];
  dialogues: Jpd316Dialogue[];
  quiz: Jpd316Question[];
}

export interface Jpd316Course {
  course: string;
  subtitle: string;
  lessons: Jpd316Lesson[];
}

export type Jpd316Tab = "kanji" | "grammar" | "vocab" | "quiz";

export interface Jpd316Progress {
  masteredKanji: string[];
  masteredGrammar: string[];
  quizAnswers: Record<string, number>;
  wrongQuestions: string[];
  lastLesson: number;
  lastTab: Jpd316Tab;
}
