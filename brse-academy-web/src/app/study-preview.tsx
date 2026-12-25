"use client";
import { useTranslation } from "@/i18n/locale";
import { useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCw,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

const samples = [
  ["認証", "にんしょう", "Xác thực"],
  ["権限", "けんげん", "Quyền truy cập"],
  ["要件定義", "ようけんていぎ", "Xác định yêu cầu"],
  ["詳細設計", "しょうさいせっけい", "Thiết kế chi tiết"],
  ["実装", "じっそう", "Lập trình hiện thực chức năng"],
  ["冗長化", "じょうちょうか", "Thiết lập dự phòng hệ thống"],
];
function useSignedIn() {
  return useSyncExternalStore(
    useAuthStore.subscribe,
    () => {
      const auth = useAuthStore.getState();
      return !!(auth.isAuthenticated && auth.token);
    },
    () => false,
  );
}
export function AccountLink() {
  const tr = useTranslation();

  const signedIn = useSignedIn();
  return (
    <a
      className="rounded-full border border-black/15 px-4 py-2 text-sm font-semibold hover:bg-secondary"
      href={signedIn ? "/dashboard" : "/login"}
    >
      {signedIn ? tr("Tổng quan") : tr("Đăng nhập")}
    </a>
  );
}
export function FlashcardPreview() {
  const tr = useTranslation();

  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const signedIn = useSignedIn();
  const [word, reading, meaning] = samples[index];
  function move(delta: number) {
    setBack(false);
    setIndex((index + delta + samples.length) % samples.length);
  }
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Layers className="text-indigo-600" size={22} />
          {tr("Thẻ từ")}
        </h2>
        <span className="text-sm text-foreground/75">
          {tr("Thẻ mẫu")} {index + 1}/{samples.length}
        </span>
      </div>
      <div className="my-4 flex flex-1 items-center gap-1 rounded-xl bg-secondary text-foreground">
        <button
          aria-label={tr("Thẻ trước")}
          className="cursor-pointer p-2"
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="flex min-h-40 flex-1 cursor-pointer flex-col items-center justify-center gap-2 py-3"
          onClick={() => setBack(!back)}
          aria-pressed={back}
        >
          <strong lang="ja" className={back ? "text-xl" : "text-3xl"}>
            {back ? reading : word}
          </strong>
          {back && <span>{tr(meaning)}</span>}
          <span className="flex items-center gap-2 text-sm text-primary">
            <RotateCw size={15} />
            {tr("Lật thẻ")}
          </span>
        </button>
        <button
          aria-label={tr("Thẻ sau")}
          className="cursor-pointer p-2"
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <a
        className="flex items-center justify-center gap-2 font-semibold text-primary hover:underline"
        href="/study/flashcards"
      >
        {signedIn ? tr("Mở bộ Flashcards") : tr("Đăng nhập để ôn cả bộ")}
        <ArrowRight size={18} />
      </a>
    </section>
  );
}
