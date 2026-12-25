"use client";
import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import messages from "./messages.json";

export const languages = {
  vi: "Tiếng Việt",
  ja: "日本語",
  en: "English",
} as const;
export type Locale = keyof typeof languages;
// Reuse the old landing preference so returning learners keep their language.
const key = "brsego.landing.language";
const signal = "brse-language";
const LocaleContext = createContext<Locale>("vi");
const labels: Record<string, string[]> = messages;
let fallback: Locale = "vi";
function current(): Locale {
  try {
    const value = localStorage.getItem(key);
    return value && Object.hasOwn(languages, value) ? (value as Locale) : "vi";
  } catch {
    return fallback;
  }
}
function subscribe(refresh: () => void) {
  const sync = (event: StorageEvent) => {
    if (!event.key || event.key === key) refresh();
  };
  window.addEventListener("storage", sync);
  window.addEventListener(signal, refresh);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(signal, refresh);
  };
}
export function setLocale(value: Locale) {
  fallback = value;
  try {
    localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(signal));
}
export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, current, () => "vi" as const);
  const path = usePathname();
  useEffect(() => {
    document.documentElement.lang = locale;
    if (path !== "/")
      document.title = {
        vi: "BrSEgo | Học tiếng Nhật",
        ja: "BrSEgo | 日本語学習",
        en: "BrSEgo | Learn Japanese",
      }[locale];
  }, [locale, path]);
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}
export const useLocale = () => useContext(LocaleContext);
function translate(value: string, locale: Locale) {
  if (!value) return value;
  const text = value.trim().replace(/\s+/g, " ");
  const entry = labels[text];
  if (!entry || !Array.isArray(entry)) return value;
  // Older labels can also have a Vietnamese replacement without changing stored keys.
  const translation = entry[locale === "ja" ? 0 : locale === "en" ? 1 : 2];
  return translation ? value.replace(value.trim(), () => translation) : value;
}
const translators = {
  vi: (s: string) => translate(s, "vi"),
  ja: (s: string) => translate(s, "ja"),
  en: (s: string) => translate(s, "en"),
};
export function useTranslation() {
  return translators[useLocale()];
}
