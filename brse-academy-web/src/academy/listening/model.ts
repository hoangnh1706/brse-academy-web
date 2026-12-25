import { useLocale } from "@/i18n/locale";
export type Clip = [
  page: number,
  top?: number,
  bottom?: number,
  left?: number,
  right?: number,
];
export type Label = [string, string, string];
export type Exercise = {
  answers: string[];
  options: string;
  labels?: string[];
  size?: number;
  dictation?: string[];
};
export type Track = {
  id: string;
  unit: number;
  cd: number;
  track: number;
  title: Label;
  book: Clip[];
  script: Clip[];
  solution: number[];
  task?: Exercise;
  section?: number;
  q?: number;
};
export type Recordings = Array<Track & { seconds: number }>;

export type ListeningLine = {
  speaker: string;
  jp: string;
  vi: string;
  isEvidence?: boolean;
  start?: number;
  end?: number;
};

export type ListeningChoice = {
  label: string;
  jp: string;
  vi: string;
  isCorrect: boolean;
  why?: string;
};

export type ListeningVocab = {
  jp: string;
  read: string;
  vi: string;
};

export type TrackExplanation = {
  cue: string;
  cueVi?: string;
  summary: string;
};

export type TrackTranscript = {
  id: string;
  intro?: { jp: string; vi: string } | null;
  lines: ListeningLine[];
  question?: { jp: string; vi: string } | null;
  choices: ListeningChoice[];
  explanation: TrackExplanation;
  vocab: ListeningVocab[];
  hasIllustration?: boolean;
};

export type TrackStatus = "passed" | "wrong" | "listened" | "unstarted";

export const units: Label[] = [
  ["Hiểu nhiệm vụ", "課題理解", "Task comprehension"],
  ["Nắm bắt thông tin chính", "ポイント理解", "Key details"],
  ["Nghe hiểu ý chính", "概要理解", "Overall meaning"],
  ["Diễn đạt theo tình huống", "発話表現", "Situational expressions"],
  ["Phản xạ hội thoại", "即時応答", "Quick responses"],
  ["Ngữ điệu tiếng Nhật", "イントネーション", "Japanese intonation"],
  ["Đề luyện nghe 01", "実践問題 第１回", "Practice test 01"],
  ["Đề luyện nghe 02", "実践問題 第２回", "Practice test 02"],
];
export const home = "/learn/listen";
export const link = (id: string) => home + "?track=" + id;
export const clock = (secs: number) =>
  Math.floor(secs / 60) + ":" + String(Math.floor(secs % 60)).padStart(2, "0");
export function useText() {
  const locale = useLocale();
  return (...labels: Label) =>
    labels[locale === "ja" ? 1 : locale === "en" ? 2 : 0];
}
export const groupKey = (l: Track) => (l.cd === 1 ? l.id : "exam-" + l.unit);

/** Strip [furigana] brackets from OCR Japanese text. */
export const stripReading = (s: string) => s.replace(/\[[^\]]+\]/g, "");

// Dictation accepts kana even when the printed key uses kanji.
const kana: Record<string, string> = {
  二人: "ふたり",
  勉強: "べんきょう",
  拝見: "はいけん",
  召し上: "めしあ",
  雨: "あめ",
  暑: "あつ",
  食: "た",
  帰: "かえ",
  覚: "おぼ",
  読: "よ",
  迷: "まよ",
  買: "か",
  作: "つく",
  運: "はこ",
  早: "はや",
  書: "か",
  終: "お",
  乗: "の",
  遅: "おく",
  飲: "の",
  休: "やす",
  出: "だ",
  捨: "す",
  片: "かた",
  目: "め",
  座: "すわ",
};
export const normalize = (answer: string) =>
  answer
    .normalize("NFKC")
    .replace(
      /二人|勉強|拝見|召し上|[雨暑食帰覚読迷買作運早書終乗遅飲休出捨片目座]/g,
      (word) => kana[word],
    )
    .replace(/[、,。・\s/／]/g, "")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
export const isRight = (answer: string, key: string) =>
  normalize(answer || "") === normalize(key);
export const title = (l: Track, t: ReturnType<typeof useText>) =>
  (l.section ? t(...units[l.section - 1]) + " · " : "") + t(...l.title);

export type AnswerField = {
  id: string;
  answer: string;
  label: string;
  options: string;
};

export function trackFields(l: Track): AnswerField[] {
  const task = l.task;
  if (!task) return [];
  return task.answers.flatMap((answer, i) => {
    const label =
      task.labels?.[i] ||
      (task.size
        ? Math.floor(i / task.size) + 1 + "." + ((i % task.size) + 1)
        : String(i + 1));
    const item = { id: l.id + "." + i, answer, label, options: task.options };
    return task.dictation
      ? [
          {
            ...item,
            id: item.id + "w",
            options: "",
            answer: task.dictation[i],
          },
          item,
        ]
      : [item];
  });
}

export function trackScore(
  l: Track,
  responses: Record<string, string>,
): { right: number; total: number } {
  const items = trackFields(l);
  const right = items.filter((x) => isRight(responses[x.id], x.answer)).length;
  return { right, total: items.length };
}

export function trackStatus(
  l: Track,
  listening: Record<
    string,
    { responses: Record<string, string>; submitted: boolean }
  >,
  listened: string[],
): TrackStatus {
  if (l.task) {
    const session = listening[groupKey(l)];
    if (session?.submitted) {
      const { right, total } = trackScore(l, session.responses);
      return total > 0 && right === total ? "passed" : "wrong";
    }
    return listened.includes(l.id) ? "listened" : "unstarted";
  }
  return listened.includes(l.id) ? "passed" : "unstarted";
}
