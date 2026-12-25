"use client";
import Link from "next/link";
import { useTranslation } from "@/i18n/locale";
import * as React from "react";
import { Flashcard3D } from "@/components/features/vocab/Flashcard3D";
import { Button } from "@/components/ui/Button";
import { vocabService } from "@/services/vocabService";
import { flashcardService } from "@/services/flashcardService";
import { Vocab } from "@/types/vocab";
import { Trophy } from "lucide-react";
import { StudyModeTabs, FLASHCARD_TABS } from "@/components/shared/StudyModeTabs";

export default function FlashcardStudyRoom() {
  const tr = useTranslation();

  const locked = React.useRef(false);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [vocabs, setVocabs] = React.useState<Vocab[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [isFinished, setIsFinished] = React.useState(false);

  React.useEffect(() => {
    vocabService
      .getVocabularies()
      .then((data) => setVocabs(data.filter((v) => v.is_it_term)))
      .catch(() => setError("Không tải được bài tập."))
      .finally(() => setLoading(false));
  }, []);

  const currentVocab = vocabs[currentIndex];

  const handleEvaluate = React.useCallback(
    async (quality: number) => {
      if (!currentVocab || !isFlipped || locked.current) return;
      locked.current = true;
      setError("");
      // Quality: 1=Hard, 2=Good, 3=Easy -> map to SM-2 scale 0-5
      let sm2Quality = 3;
      if (quality === 1) sm2Quality = 1; // Hard
      if (quality === 2) sm2Quality = 3; // Good
      if (quality === 3) sm2Quality = 5; // Easy

      // Call real API
      try {
        await flashcardService.reviewFlashcard(currentVocab.id, sm2Quality);
      } catch {
        locked.current = false;
        setError("Chưa lưu được kết quả. Hãy chấm lại thẻ.");
        return;
      }

      setIsFlipped(false);
      setTimeout(() => {
        locked.current = false;
        if (currentIndex < vocabs.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          setIsFinished(true);
        }
      }, 200); // Delay để user thấy animation lật bài đóng lại
    },
    [currentVocab, currentIndex, vocabs.length, isFlipped],
  );

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isFinished || !currentVocab || e.repeat || locked.current) return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
      if (isFlipped) {
        if (e.key === "1") handleEvaluate(1);
        if (e.key === "2") handleEvaluate(2);
        if (e.key === "3") handleEvaluate(3);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFlipped, currentVocab, handleEvaluate, isFinished]);

  if (isFinished) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] text-center animate-in fade-in zoom-in duration-500">
        <div className="h-32 w-32 bg-secondary/20 text-secondary rounded-full flex items-center justify-center mb-6">
          <Trophy className="h-16 w-16" />
        </div>
        <h2 className="text-4xl font-bold mb-4">
          {tr("Hoàn thành xuất sắc! 🎉")}
        </h2>
        <p className="text-foreground/70 mb-8 text-lg">
          {tr("Bạn đã ôn tập xong")} {vocabs.length}{" "}
          {tr("từ vựng hôm nay. Lửa Streak đã cháy!")}
        </p>
        <Button
          variant="primary"
          onClick={() => (window.location.href = "/dashboard")}
        >
          {tr("Quay về Dashboard")}
        </Button>
      </div>
    );
  }

  if (!loading && !currentVocab)
    return (
      <>
        <StudyModeTabs items={FLASHCARD_TABS} />
        <div className="academy panel stack">
          <h2>{tr(error || "Chưa có thẻ IT")}</h2>
          <Link href="/vocab">{tr("Chọn từ IT để thêm vào sổ tay →")}</Link>
          <Link href="/learn/cards">{tr("Mở thẻ cá nhân →")}</Link>
        </div>
      </>
    );
  if (!currentVocab)
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-100px)]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] py-6 overflow-hidden">
      <StudyModeTabs items={FLASHCARD_TABS} />
      <div className="w-full max-w-sm mb-8 flex justify-between items-center bg-card p-4 rounded-2xl border-2 border-border">
        <span className="font-bold text-foreground/70">
          {tr("Thẻ")} {currentIndex + 1} / {vocabs.length}
        </span>
        <div className="h-3 flex-1 bg-secondary/20 ml-4 rounded-full overflow-hidden">
          <div
            className="h-full bg-secondary transition-all duration-500 ease-out"
            style={{ width: `${(currentIndex / vocabs.length) * 100}%` }}
          />
        </div>
      </div>

      {error && <p role="alert">{tr(error)}</p>}
      <Flashcard3D
        vocab={currentVocab}
        isFlipped={isFlipped}
        onFlip={() => {
          if (!locked.current) setIsFlipped(!isFlipped);
        }}
      />

      <div
        className={`mt-10 grid grid-cols-3 gap-4 w-full max-w-sm transition-all duration-300 transform ${isFlipped ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
      >
        <Button
          variant="danger"
          disabled={!isFlipped}
          onClick={() => handleEvaluate(1)}
        >
          {tr("Khó (1)")}
        </Button>
        <Button
          variant="primary"
          disabled={!isFlipped}
          onClick={() => handleEvaluate(2)}
        >
          {tr("Nhớ (2)")}
        </Button>
        <Button
          variant="info"
          disabled={!isFlipped}
          onClick={() => handleEvaluate(3)}
        >
          {tr("Dễ (3)")}
        </Button>
      </div>
    </div>
  );
}
