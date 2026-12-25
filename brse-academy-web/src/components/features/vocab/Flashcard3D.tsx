"use client";
import { useState } from "react";
import { useTranslation } from "@/i18n/locale";
import * as React from "react";
import { Vocab } from "@/types/vocab";
import { clsx } from "clsx";
import { Volume2 } from "lucide-react";

interface Flashcard3DProps {
  vocab: Vocab;
  isFlipped: boolean;
  onFlip: () => void;
}

export function Flashcard3D({ vocab, isFlipped, onFlip }: Flashcard3DProps) {
  const tr = useTranslation();
  const [failed, setFailed] = useState(false);
  function play() {
    setFailed(false);
    if (!window.speechSynthesis) return setFailed(true);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(vocab.word);
    u.lang = "ja-JP";
    u.onerror = (e) => {
      if (!["interrupted", "canceled"].includes(e.error)) setFailed(true);
    };
    window.speechSynthesis.speak(u);
  }

  return (
    <div
      className="relative w-full max-w-sm aspect-[3/4] mx-auto cursor-pointer perspective-1000"
      onClick={() => {
        setFailed(false);
        onFlip();
      }}
    >
      <div
        className={clsx(
          "w-full h-full transition-transform duration-500 transform-style-3d relative shadow-lg rounded-3xl",
          isFlipped ? "rotate-y-180" : "gamified-shadow",
        )}
      >
        {/* Front Face (Kanji) */}
        <div className="absolute w-full h-full backface-hidden bg-card rounded-3xl border-2 border-border flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-4xl sm:text-5xl font-bold break-all dark:text-foreground font-japanese mb-6 text-primary">
            {vocab.word}
          </h2>
          <p className="text-foreground/75 text-sm font-bold uppercase tracking-widest bg-foreground/5 px-4 py-2 rounded-full">
            <span className="sm:hidden">{tr("Chạm để lật thẻ")}</span>
            <span className="hidden sm:inline">
              {tr("Nhấn Space để lật thẻ")}
            </span>
          </p>
        </div>

        {/* Back Face (Meaning & Example) */}
        <div className="absolute w-full h-full backface-hidden rotate-y-180 bg-card rounded-3xl border-2 border-primary flex flex-col items-center justify-center p-6 text-center">
          <button
            disabled={!isFlipped}
            aria-label={tr("Nghe phát âm")}
            onClick={(e) => {
              e.stopPropagation();
              play();
            }}
            className="absolute top-6 right-6 text-primary bg-primary/10 p-2 rounded-full hover:bg-primary/20 transition-colors"
          >
            <Volume2 className="h-6 w-6" />
          </button>

          <p className="text-xl text-primary font-bold mb-2">
            {vocab.pronunciation}
          </p>
          <h3 className="text-2xl font-bold mb-4">{tr(vocab.meaning_vi)}</h3>
          {failed && (
            <p role="alert" className="text-sm">
              {tr("Hãy kiểm tra giọng đọc tiếng Nhật trên thiết bị.")}
            </p>
          )}

          {vocab.example && (
            <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl w-full text-left shadow-inner">
              <p className="font-japanese text-lg mb-2">{vocab.example}</p>
              <p className="text-sm text-foreground/80">
                {vocab.example_translation}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
