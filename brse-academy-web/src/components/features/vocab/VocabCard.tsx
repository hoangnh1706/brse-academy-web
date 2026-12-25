"use client";
import { useTranslation } from "@/i18n/locale";
import { identity, useStudy } from "@/academy/state";
import * as React from "react";
import { Vocab } from "@/types/vocab";
import { Volume2, Star } from "lucide-react";

export function VocabCard({ vocab }: { vocab: Vocab }) {
  const tr = useTranslation();

  const { s, patch, notify } = useStudy();
  const item = {
    jp: vocab.word,
    vi: vocab.meaning_vi,
    read: vocab.pronunciation || "",
    level: vocab.level || (vocab.is_it_term ? "IT" : "Đời sống"),
    tag: vocab.is_it_term ? "IT" : "Đời sống",
    example: vocab.example,
    due: 0,
    interval: 0,
  };
  const isStarred = s.deck.some((x) => identity(x) === identity(item));
  function toggle() {
    patch({
      deck: isStarred
        ? s.deck.filter((x) => identity(x) !== identity(item))
        : [item, ...s.deck],
    });
    notify(
      isStarred
        ? tr("Đã bỏ khỏi sổ tay")
        : tr("Đã lưu vào sổ tay và thẻ cá nhân"),
    );
  }

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(vocab.word);
      utterance.lang = "ja-JP";
      utterance.rate = s.rate;
      utterance.voice =
        window.speechSynthesis.getVoices().find((v) => v.name === s.voice) ||
        null;
      utterance.onerror = (e) => {
        if (!["interrupted", "canceled"].includes(e.error))
          notify(tr("Hãy kiểm tra giọng đọc tiếng Nhật trên thiết bị."));
      };
      window.speechSynthesis.speak(utterance);
    } else {
      notify(tr("Trình duyệt của bạn không hỗ trợ phát âm thanh."));
    }
  };

  return (
    <div className="bg-card rounded-[24px] p-6 border border-border shadow-sm hover:border-primary/50 transition-colors relative flex flex-col justify-between">
      {/* Top Action Buttons */}
      <div className="absolute top-6 right-6 flex gap-2">
        <button
          onClick={playAudio}
          className="h-10 w-10 rounded-full bg-secondary/20 flex items-center justify-center text-foreground/70 hover:bg-primary/20 hover:text-primary transition-colors"
          title={tr("Nghe phát âm")}
        >
          <Volume2 className="h-4 w-4" />
        </button>
        <button
          aria-label={tr("Lưu vào sổ tay")}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors ${isStarred ? "bg-amber-500/20 text-amber-500" : "bg-secondary/20 text-foreground/70 hover:bg-secondary/40"}`}
          aria-pressed={isStarred}
          title={tr(isStarred ? "Đã lưu" : "Lưu Flashcard")}
        >
          <Star className={`h-4 w-4 ${isStarred ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="mb-6 pr-20 break-words">
        <h3 className="text-[32px] leading-tight font-black font-japanese mb-1 tracking-wide">
          {vocab.word}
        </h3>
        <p className="text-[15px] text-foreground/70 font-japanese font-medium">
          {vocab.pronunciation}
        </p>
      </div>

      <div>
        <p className="font-bold text-lg text-primary dark:text-foreground mb-1">
          {tr(vocab.meaning_vi)}
        </p>

        <div className="flex items-center gap-2">
          {vocab.level && (
            <span className="bg-teal-500/10 text-teal-500 border border-teal-500/20 text-xs font-bold px-3 py-1 rounded-lg">
              {vocab.level}
            </span>
          )}
          {vocab.category ? (
            <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs font-bold px-3 py-1 rounded-lg">
              {tr(vocab.category)}
            </span>
          ) : (
            <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs font-bold px-3 py-1 rounded-lg">
              {tr("Thuật ngữ IT")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
