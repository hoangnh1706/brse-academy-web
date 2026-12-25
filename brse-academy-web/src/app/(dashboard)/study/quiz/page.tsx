"use client";
import { useTranslation } from "@/i18n/locale";
import * as React from "react";
import { Button } from "@/components/ui/Button";
import { quizService, QuickQuiz } from "@/services/quizService";
import { gamificationService } from "@/services/gamificationService";
import { Trophy, CheckCircle, XCircle } from "lucide-react";
import { StudyModeTabs, QUIZ_TABS } from "@/components/shared/StudyModeTabs";

export default function QuizRoom() {
  const tr = useTranslation();

  const [quizzes, setQuizzes] = React.useState<QuickQuiz[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(
    null,
  );
  const [failed, fail] = React.useState(false);
  const [pending, submit] = React.useState(false);
  const [isFinished, setIsFinished] = React.useState(false);
  const [score, setScore] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    quizService
      .getQuickQuiz()
      .then((data) => {
        setQuizzes(data);
        setIsLoading(false);
      })
      .catch(() => {
        fail(true);
        setIsLoading(false);
      });
  }, []);

  const currentQuiz = quizzes[currentIndex];

  const handleSelectOption = (option: string) => {
    if (selectedOption) return; // Prevent changing answer
    setSelectedOption(option);

    if (option === currentQuiz.correct_answer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    if (!selectedOption || pending) return;
    if (currentIndex < quizzes.length - 1) {
      setSelectedOption(null);
      setCurrentIndex((prev) => prev + 1);
    } else {
      submit(true);
      try {
        if (score) {
          await gamificationService.addXp(score * 10);
          window.dispatchEvent(new Event("brse-xp"));
        }
      } catch {
        fail(true);
      }
      setIsFinished(true);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-100px)]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (quizzes.length === 0) {
    return (
      <>
        <StudyModeTabs items={QUIZ_TABS} />
        <div className="flex justify-center items-center min-h-[calc(100vh-180px)]">
          <h2 className="text-xl">
            {failed
              ? tr("Không tải được bài tập.")
              : tr("Chưa có câu hỏi trắc nghiệm nào trong hệ thống!")}{" "}
            <button className="text-primary" onClick={() => location.reload()}>
              {tr("Thử lại")}
            </button>
          </h2>
        </div>
      </>
    );
  }

  if (isFinished) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] text-center animate-in fade-in zoom-in duration-500">
        <div className="h-32 w-32 bg-warning/20 text-warning rounded-full flex items-center justify-center mb-6">
          <Trophy className="h-16 w-16" />
        </div>
        <h2 className="text-4xl font-bold mb-4">
          {tr("Kết quả:")} {score}/{quizzes.length}
        </h2>
        <p className="text-foreground/70 mb-8 text-lg">
          {failed
            ? tr("Chưa đồng bộ được điểm.")
            : tr("Bạn đã nhận được") + " " + score * 10 + " XP!"}
        </p>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => window.location.reload()}>
            {tr("Thi Lại")}
          </Button>
          <Button
            variant="primary"
            onClick={() => (window.location.href = "/dashboard")}
          >
            {tr("Quay về Dashboard")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] py-6 overflow-hidden">
      <StudyModeTabs items={QUIZ_TABS} />
      <div className="w-full max-w-lg mb-8 flex justify-between items-center bg-card p-4 rounded-2xl border-2 border-border">
        <span className="font-bold text-foreground/70">
          {tr("Câu")} {currentIndex + 1} / {quizzes.length}
        </span>
        <div className="h-3 flex-1 bg-secondary/20 ml-4 rounded-full overflow-hidden">
          <div
            className="h-full bg-secondary transition-all duration-500 ease-out"
            style={{ width: `${(currentIndex / quizzes.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="w-full max-w-lg bg-card p-8 rounded-3xl border-2 border-border shadow-sm mb-6">
        <h2 className="text-2xl font-bold mb-6 text-center">
          {tr(currentQuiz.question)}
        </h2>

        <div className="space-y-4">
          {currentQuiz.options.map((option, idx) => {
            const isSelected = selectedOption === option;
            const isCorrect = option === currentQuiz.correct_answer;

            let btnVariant:
              "outline" | "primary" | "danger" | "warning" | "info" | "ghost" =
              "outline";
            const borderColor = "border-border";

            if (selectedOption) {
              if (isCorrect) {
                btnVariant = "primary"; // highlight correct
              } else if (isSelected) {
                btnVariant = "danger"; // highlight wrong
              } else {
                btnVariant = "ghost"; // fade out others
              }
            } else {
              if (isSelected) btnVariant = "info";
            }

            return (
              <Button
                key={idx}
                variant={btnVariant}
                className={`w-full justify-start h-auto py-4 px-6 text-lg rounded-2xl ${borderColor}`}
                onClick={() => handleSelectOption(option)}
                disabled={selectedOption !== null}
              >
                <div className="flex items-center justify-between w-full">
                  <span>{tr(option === "Đến" ? "Đi đến" : option)}</span>
                  {selectedOption && isCorrect && (
                    <CheckCircle className="h-5 w-5" />
                  )}
                  {selectedOption && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5" />
                  )}
                </div>
              </Button>
            );
          })}
        </div>
      </div>

      <div
        className={`transition-all duration-300 w-full max-w-lg ${selectedOption ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
      >
        <Button
          variant="warning"
          className="w-full h-14 text-lg rounded-2xl"
          disabled={!selectedOption || pending}
          onClick={handleNext}
        >
          {currentIndex < quizzes.length - 1
            ? tr("Câu Tiếp Theo")
            : tr("Hoàn Thành")}
        </Button>
      </div>
    </div>
  );
}
