"use client";
import { useTranslation } from "@/i18n/locale";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import { Volume2, Bookmark, Mic, Square } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { gamificationService } from "@/services/gamificationService";
import type { Entry } from "./content";
export type Mark = Entry & { due: number; interval: number };
export const initial = {
  level: "N5",
  deck: [] as Mark[],
  listening: {} as Record<
    string,
    { responses: Record<string, string>; submitted: boolean }
  >,
  listened: [] as string[],
  lastAudio: "",
  done: [] as string[],
  log: [] as { date: string; title: string; score: number; total: number }[],
  rate: 1,
  voice: "",
  size: 100,
  font: "inherit",
  accent: "#d84024",
  goal: 10,
  widget: true,
  last: "",
  furigana: true,
};
export type State = typeof initial;
export const Study = createContext<ReturnType<typeof useJournal> | null>(null);
export function useStudy() {
  const value = useContext(Study);
  if (!value) throw Error("Missing Study provider");
  return value;
}
export function useClock() {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  return now;
}
export const identity = (e: Entry) => [e.tag, e.jp, e.vi].join("::");
export const today = () => new Date().toLocaleDateString("sv-SE");
export function useJournal(topic: string) {
  const tr = useTranslation();

  const user = useAuthStore((a) => a.user);
  const key = "brse.journal." + user?.id;
  const [s, set] = useState<State>(() => {
    try {
      return {
        ...initial,
        ...JSON.parse(localStorage.getItem(key) || "{}"),
        ...(!["dashboard", "settings", "rank", "widget", "assistant"].includes(
          topic,
        )
          ? { last: topic }
          : {}),
      };
    } catch {
      return initial;
    }
  });
  const [message, notify] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      queueMicrotask(() => notify(tr("Thiết bị không cho phép lưu tiến độ.")));
    }
    document.documentElement.style.setProperty("--accent", s.accent);
    document.documentElement.style.setProperty("--jp", s.font);
    document.documentElement.style.fontSize = s.size + "%";
  }, [key, s, tr]);
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
      const style = document.documentElement.style;
      for (const key of ["--accent", "--jp", "font-size"])
        style.removeProperty(key);
    },
    [],
  );
  function patch(v: Partial<State>) {
    set((old) => ({ ...old, ...v }));
  }
  function complete(title: string, score: number, total: number) {
    set((old) => ({
      ...old,
      done: Array.from(new Set([...old.done, title])),
      log: [{ title, score, total, date: today() }, ...old.log].slice(0, 500),
    }));
    if (score > 0)
      gamificationService
        .addXp(Math.min(20, score * 2))
        .then(() => window.dispatchEvent(new Event("brse-xp")))
        .catch(() => notify(tr("Đã lưu bài trên máy. Chưa đồng bộ XP.")));
  }
  return { s, patch, complete, notify, message };
}
export function Save({ item }: { item: Entry }) {
  const tr = useTranslation();

  const { s, patch, notify } = useStudy(),
    exists = s.deck.some((x) => identity(x) === identity(item));
  return (
    <button
      className="chip"
      onClick={() => {
        patch({
          deck: exists
            ? s.deck.filter((x) => identity(x) !== identity(item))
            : [{ ...item, due: 0, interval: 0 }, ...s.deck],
        });
        notify(
          exists
            ? tr("Đã bỏ khỏi sổ tay")
            : tr("Đã lưu vào sổ tay và thẻ cá nhân"),
        );
      }}
    >
      <Bookmark size={16} fill={exists ? "currentColor" : "none"} />
      {exists ? tr("Đã lưu") : tr("Lưu")}
    </button>
  );
}
export function Listen({
  text,
  label = "Nghe",
}: {
  text: string;
  label?: string;
}) {
  const tr = useTranslation();

  const { s, notify } = useStudy();
  return (
    <button
      className="chip"
      onClick={() => {
        const synth = window.speechSynthesis;
        if (!synth)
          return notify(tr("Trình duyệt chưa hỗ trợ đọc tiếng Nhật."));
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "ja-JP";
        u.rate = s.rate;
        u.voice =
          synth.getVoices().find((v) => v.name === s.voice) ||
          synth.getVoices().find((v) => /^ja/.test(v.lang)) ||
          null;
        u.onerror = (e) => {
          if (!["canceled", "interrupted"].includes(e.error))
            notify(tr("Hãy kiểm tra giọng đọc tiếng Nhật trên thiết bị."));
        };
        synth.speak(u);
      }}
    >
      <Volume2 size={16} />
      {tr(label)}
    </button>
  );
}
export function Recorder() {
  const tr = useTranslation();

  const { notify } = useStudy(),
    rec = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    alive = useRef(true);
  const [url, setUrl] = useState(""),
    [record, setRecord] = useState(false),
    [pending, busy] = useState(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function toggle() {
    if (rec.current?.state === "recording") {
      rec.current.stop();
      return;
    }
    busy(true);
    try {
      speechSynthesis.cancel();
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        st.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = st;
      const m = new MediaRecorder(st);
      rec.current = m;
      const parts: Blob[] = [];
      m.ondataavailable = (e) => parts.push(e.data);
      m.onstop = () => {
        st.getTracks().forEach((t) => t.stop());
        if (alive.current) {
          setUrl(URL.createObjectURL(new Blob(parts, { type: m.mimeType })));
          setRecord(false);
        }
      };
      m.start();
      setUrl("");
      setRecord(true);
    } catch {
      stream.current?.getTracks().forEach((t) => t.stop());
      notify(tr("Không thể ghi âm. Hãy kiểm tra quyền micro."));
    } finally {
      busy(false);
    }
  }
  return (
    <div className="row">
      <button disabled={pending} className="cta" onClick={toggle}>
        {record ? <Square size={17} /> : <Mic size={17} />}
        {record ? tr("Dừng ghi") : tr("Ghi âm")}
      </button>
      {url && <audio controls src={url} />}
    </div>
  );
}
export function strip(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();
}
export function shuffle<T>(xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function Level() {
  const { s, patch } = useStudy();
  return (
    <div className="row">
      {["N5", "N4", "N3", "N2", "N1"].map((l) => (
        <button
          key={l}
          className={s.level === l ? "selected" : "chip"}
          onClick={() => patch({ level: l })}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
