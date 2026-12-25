"use client";
import { useTranslation } from "@/i18n/locale";
import * as React from "react";
import { quizService, HarnessQuiz } from "@/services/quizService";
import { Button } from "@/components/ui/Button";
import { CheckCircle2, XCircle, Brain, PartyPopper } from "lucide-react";
import Link from "next/link";
import { StudyModeTabs, QUIZ_TABS } from "@/components/shared/StudyModeTabs";

export default function QuizPage() {
  const tr = useTranslation();

  const [quizzes, setQuizzes] = React.useState<HarnessQuiz[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(
    null,
  );
  const [results, setResults] = React.useState<
    { progress_id: string; isCorrect: boolean }[]
  >([]);
  const [error, setError] = React.useState("");
  const [isFinished, setIsFinished] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    quizService
      .getHarnessReviewQuizzes(10)
      .then((data) => {
        setQuizzes(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Không tải được bài tập.");
        setLoading(false);
      });
  }, []);

  const handleSelect = (option: string) => {
    if (selectedOption) return; // Prevent multiple clicks

    setSelectedOption(option);
    const currentQuiz = quizzes[currentIndex];
    const isCorrect = option === currentQuiz.correct_answer;

    setResults((prev) => [
      ...prev,
      { progress_id: currentQuiz.progress_id, isCorrect },
    ]);

    setTimeout(() => {
      if (currentIndex < quizzes.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setSelectedOption(null);
      } else {
        finishQuiz();
      }
    }, 1200);
  };

  const finishQuiz = () => {
    setIsFinished(true);
    setIsSubmitting(true);
  };

  React.useEffect(() => {
    if (isFinished && results.length === quizzes.length) {
      quizService
        .submitHarnessQuiz(results)
        .catch(() => setError("Chưa lưu được kết quả."))
        .finally(() => {
          setIsSubmitting(false);
        });
    }
  }, [isFinished, results, quizzes.length]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
        <p className="text-foreground/70">
          {tr("Đang chuẩn bị bộ bài ôn tập từ thuật toán SM-2...")}
        </p>
      </div>
    );
  }

  if (error && !isFinished)
    return (
      <div role="alert">
        {tr(error)}{" "}
        <button onClick={() => location.reload()}>{tr("Thử lại")}</button>
      </div>
    );
  if (quizzes.length === 0) {
    return (
      <>
        <StudyModeTabs items={QUIZ_TABS} />
        <div className="flex flex-col items-center justify-center min-h-[55vh] text-center max-w-md mx-auto">
          <div className="h-20 w-20 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="text-3xl font-bold mb-3">
            {tr("Bạn đã hoàn thành mục tiêu!")}
          </h2>
          <p className="text-foreground/60 mb-8">
            {tr(
              "Không có từ vựng nào cần ôn tập hôm nay. Hãy học thêm từ mới hoặc quay lại vào ngày mai nhé.",
            )}
          </p>
          <Link href="/vocab">
            <Button variant="primary" className="rounded-full px-8">
              {tr("Học thêm từ mới")}
            </Button>
          </Link>
        </div>
      </>
    );
  }

  if (isFinished) {
    const correctCount = results.filter((r) => r.isCorrect).length;
    const accuracy = Math.round((correctCount / quizzes.length) * 100);

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-lg mx-auto">
        <div className="h-24 w-24 bg-primary/20 text-primary rounded-full flex items-center justify-center mb-6 animate-bounce">
          <PartyPopper className="h-12 w-12" />
        </div>
        <h2 className="text-4xl font-black mb-2">{tr("Hoàn thành Ôn tập!")}</h2>
        <p className="text-foreground/60 text-lg mb-8">
          {error
            ? tr(error)
            : isSubmitting
              ? null
              : tr("Trí nhớ của bạn vừa được củng cố bằng thuật toán SM-2.")}
        </p>

        <div className="grid grid-cols-2 gap-4 w-full mb-10">
          <div className="bg-card border border-border p-6 rounded-3xl">
            <div className="text-4xl font-black text-emerald-500 mb-1">
              {correctCount}/{quizzes.length}
            </div>
            <div className="text-sm font-bold text-foreground/50 uppercase tracking-wider">
              {tr("Từ chính xác")}
            </div>
          </div>
          <div className="bg-card border border-border p-6 rounded-3xl">
            <div className="text-4xl font-black text-cyan-500 mb-1">
              {accuracy}%
            </div>
            <div className="text-sm font-bold text-foreground/50 uppercase tracking-wider">
              {tr("Độ chính xác")}
            </div>
          </div>
        </div>

        {isSubmitting ? (
          <p className="text-foreground/50 animate-pulse">
            {tr("Đang đồng bộ dữ liệu não bộ...")}
          </p>
        ) : (
          <Link href="/dashboard">
            <Button
              variant="primary"
              size="lg"
              className="rounded-full px-10 text-lg font-bold shadow-lg"
            >
              {tr("Quay lại Dashboard")}
            </Button>
          </Link>
        )}
      </div>
    );
  }

  const currentQuiz = quizzes[currentIndex];

  return (
    <div className="max-w-3xl mx-auto py-6">
      <StudyModeTabs items={QUIZ_TABS} />
      {/* Progress Bar */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2 text-foreground/60 font-bold">
          <Brain className="h-5 w-5 text-primary" />
          {tr("Quiz đến hạn")} · SM-2
        </div>
        <div className="text-sm font-bold bg-secondary/50 px-4 py-1.5 rounded-full">
          {currentIndex + 1} / {quizzes.length}
        </div>
      </div>
      <div className="w-full bg-border h-2 rounded-full mb-12 overflow-hidden">
        <div
          className="bg-primary h-full transition-all duration-500 ease-out"
          style={{ width: `${((currentIndex + 1) / quizzes.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-card border border-border rounded-[32px] p-10 md:p-14 text-center shadow-xl mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-cyan-500"></div>
        <h2 className="text-3xl md:text-5xl font-black leading-tight mb-4">
          {tr("Chọn nghĩa đúng")} ·{" "}
          {currentQuiz.question.match(/"([^"]+)"/)?.[1] || currentQuiz.question}
        </h2>
      </div>

      {/* Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {currentQuiz.options.map((option, idx) => {
          let stateClass =
            "bg-card border-border hover:border-primary/50 hover:bg-primary/5 text-foreground";

          if (selectedOption) {
            if (option === currentQuiz.correct_answer) {
              stateClass =
                "bg-emerald-500/20 border-emerald-500 text-emerald-500 ring-2 ring-emerald-500/30"; // Highlight correct
            } else if (option === selectedOption) {
              stateClass = "bg-danger/10 border-danger text-danger"; // Highlight wrong if selected
            } else {
              stateClass =
                "bg-card/50 border-border/30 text-foreground/30 opacity-50"; // Dim others
            }
          }

          return (
            <button
              key={idx}
              onClick={() => handleSelect(option)}
              disabled={!!selectedOption}
              className={`p-6 rounded-2xl border-2 text-lg font-bold transition-all text-left flex items-center justify-between ${stateClass}`}
            >
              <span>{tr(option === "Đến" ? "Đi đến" : option)}</span>
              {selectedOption && option === currentQuiz.correct_answer && (
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              )}
              {selectedOption === option &&
                option !== currentQuiz.correct_answer && (
                  <XCircle className="h-6 w-6 text-danger" />
                )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
