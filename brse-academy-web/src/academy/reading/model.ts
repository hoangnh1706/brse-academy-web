import { useLocale } from "@/i18n/locale";
export type Line = [string, string];
export type Question = {
  question: Line;
  choices: Line[];
  correct: number;
  evidence: number[];
};
export type Lesson = {
  id: string;
  day: number;
  title: string;
  vi: string;
  en: string;
  source: string;
  body: Line[];
  questions: Question[];
  vocab: [string, string, string][];
  grammar: Line[];
};
export const clean = (s: string) => s.replace(/\[[^\]]+\]/g, "");
export const speakable = (s: string) => clean(s).replace(/[①-⑩・【】]/g, "");
export const lengthOf = (l: Lesson) =>
  l.body.reduce((a, [jp]) => a + clean(jp).length, 0);
export const weight = (text: string) =>
  Math.max(1.1, speakable(text).length / 5.25);
export const duration = (l: Lesson) =>
  l.body.reduce((a, [jp]) => a + weight(jp), 0);
export const clock = (sec: number) =>
  Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
export const mark = (l: Lesson) => "read · " + l.title;
export function useText() {
  const locale = useLocale();
  return (vi: string, ja: string, en: string) =>
    locale === "ja" ? ja : locale === "en" ? en : vi;
}
