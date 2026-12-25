"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { useStudy } from "@/academy/state";
import type { Jpd316Question, Jpd316QuestionType } from "./types";
import { speakJa } from "./tts";

const TYPE_LABEL: Record<Jpd316QuestionType, string> = {
  kanji: "Kanji",
  vocab: "Từ vựng",
  grammar: "Ngữ pháp",
  usage: "Giao tiếp",
};

function renderPrompt(prompt: string, underlined?: string) {
  if (!underlined) return prompt;
  const idx = prompt.indexOf(underlined);
  if (idx === -1) return prompt;
  return (
    <>
      {prompt.slice(0, idx)}
      <u className="n3-underline">{underlined}</u>
      {prompt.slice(idx + underlined.length)}
    </>
  );
}

export function LessonQuizSection({
  day,
  questions,
  savedAnswers,
  onAnswer,
  onResetLessonQuiz,
}: {
  day: number;
  questions: Jpd316Question[];
  savedAnswers: Record<string, number>;
  onAnswer: (key: string, optNum: number, isCorrect: boolean) => void;
  onResetLessonQuiz: (keys: string[]) => void;
}) {
  const { s, complete } = useStudy();
  const [mode, setMode] = useState<"instant" | "exam">("instant");
  const [typeFilter, setTypeFilter] = useState<"all" | Jpd316QuestionType>("all");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const qKey = (q: Jpd316Question) => `${day}-${q.id}`;

  useEffect(() => {
    setSubmitted(false);
    setOnlyWrong(false);
    setTypeFilter("all");
    setSecondsLeft(15 * 60);
  }, [day]);

  useEffect(() => {
    if (mode !== "exam" || submitted || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, submitted, secondsLeft]);

  const answeredCount = questions.filter((q) => Boolean(savedAnswers[qKey(q)])).length;
  const correctCount = questions.filter((q) => savedAnswers[qKey(q)] === q.answer).length;
  const percent = questions.length
    ? Math.round((correctCount / questions.length) * 100)
    : 0;
  const scoreTone =
    percent >= 70 ? "is-pass" : percent >= 50 ? "is-partial" : "is-fail";

  function handleSubmit() {
    setSubmitted(true);
    const doneTag = `jpd316 · Bài ${day}`;
    if (!s.done.includes(doneTag)) {
      complete(doneTag, correctCount, questions.length);
    }
    window.scrollTo({ top: 140, behavior: "smooth" });
  }

  const visible = questions.filter((q) => {
    if (typeFilter !== "all" && q.type !== typeFilter) return false;
    if (onlyWrong) {
      const done = mode === "exam" ? submitted : Boolean(savedAnswers[qKey(q)]);
      if (!done || savedAnswers[qKey(q)] === q.answer) return false;
    }
    return true;
  });

  return (
    <div className="stack">
      <section className="panel n3-toolbar">
        <div className="n3-toolbar-left">
          <span className="n3-badge">
            {answeredCount}/{questions.length} câu
          </span>
          {(mode === "instant" || submitted) && answeredCount > 0 && (
            <span
              className={
                percent >= 70
                  ? "n3-badge-ok"
                  : percent >= 50
                    ? "n3-badge"
                    : "n3-badge-err"
              }
            >
              Đúng {correctCount}/{mode === "exam" ? questions.length : answeredCount}
            </span>
          )}
          {mode === "exam" && !submitted && (
            <span className="n3-badge">
              <Clock size={13} />
              {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <div className="n3-toolbar-right">
          <button
            type="button"
            className="chip n3-nowrap-btn"
            onClick={() => {
              setMode((m) => (m === "instant" ? "exam" : "instant"));
              setSubmitted(false);
            }}
          >
            {mode === "instant" ? "Chế độ: Chữa ngay" : "Chế độ: Thi 15p"}
          </button>
          {mode === "exam" && !submitted && (
            <button type="button" className="cta n3-nowrap-btn" onClick={handleSubmit}>
              Nộp bài & chữa
            </button>
          )}
          {correctCount < answeredCount && (
            <button
              type="button"
              className={onlyWrong ? "selected n3-nowrap-btn" : "chip n3-nowrap-btn"}
              onClick={() => setOnlyWrong((v) => !v)}
            >
              Chỉ câu sai
            </button>
          )}
          <button
            type="button"
            className="n3-icon-btn"
            onClick={() => {
              onResetLessonQuiz(questions.map(qKey));
              setSubmitted(false);
              setOnlyWrong(false);
              setSecondsLeft(15 * 60);
            }}
            title="Làm lại bài kiểm tra"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </section>

      <div className="row">
        <button
          type="button"
          className={typeFilter === "all" ? "selected" : "chip"}
          onClick={() => setTypeFilter("all")}
        >
          Tất cả ({questions.length})
        </button>
        {(["kanji", "vocab", "grammar", "usage"] as Jpd316QuestionType[]).map((tp) => {
          const cnt = questions.filter((q) => q.type === tp).length;
          return (
            <button
              key={tp}
              type="button"
              className={typeFilter === tp ? "selected" : "chip"}
              onClick={() => setTypeFilter(tp)}
            >
              {TYPE_LABEL[tp]} ({cnt})
            </button>
          );
        })}
      </div>

      {submitted && (
        <section className={`jpd-score ${scoreTone}`}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div className="row">
              {scoreTone === "is-pass" ? (
                <CheckCircle2 size={22} />
              ) : scoreTone === "is-partial" ? (
                <AlertTriangle size={22} />
              ) : (
                <XCircle size={22} />
              )}
              <div>
                <h2 style={{ margin: 0 }}>
                  Kết quả Bài {day}: {correctCount}/{questions.length} ({percent}%)
                </h2>
                <small>Đối chiếu giải thích chi tiết từng câu ngay bên dưới.</small>
              </div>
            </div>
          </div>
        </section>
      )}

      {visible.length === 0 ? (
        <section className="panel">
          <p style={{ margin: 0 }}>Không có câu hỏi khớp bộ lọc hiện tại.</p>
        </section>
      ) : (
        visible.map((q) => {
          const chosen = savedAnswers[qKey(q)];
          const show = (mode === "instant" && Boolean(chosen)) || submitted;
          const ok = chosen === q.answer;
          return (
            <article key={q.id} className="panel stack">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <div className="row">
                  <span className="n3-badge">
                    Câu {q.id} · {TYPE_LABEL[q.type]}
                  </span>
                  {show && (
                    <span className={ok ? "n3-badge-ok" : "n3-badge-err"}>
                      {ok ? (
                        <>
                          <Check size={12} /> Chính xác
                        </>
                      ) : (
                        <>
                          <X size={12} /> {chosen ? "Sai" : "Chưa chọn"}
                        </>
                      )}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="n3-icon-btn"
                  onClick={() => speakJa(q.prompt, { rate: s.rate, voiceName: s.voice })}
                  title="Nghe câu hỏi"
                >
                  <Volume2 size={14} />
                </button>
              </div>

              <h2 lang="ja" style={{ fontSize: "1.12rem", fontWeight: 700, margin: 0 }}>
                {renderPrompt(q.prompt, q.underlined)}
              </h2>

              <div className="n3-choices-grid">
                {q.options.map((opt, idx) => {
                  const num = idx + 1;
                  const picked = chosen === num;
                  const isKey = q.answer === num;
                  let cls = "";
                  if (show) {
                    if (isKey) cls = "right";
                    else if (picked) cls = "wrong";
                  } else if (picked) {
                    cls = "selected";
                  }
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={show}
                      className={`answer ${cls}`}
                      onClick={() => {
                        onAnswer(qKey(q), num, num === q.answer);
                        if (mode === "instant" && answeredCount + 1 === questions.length) {
                          const doneTag = `jpd316 · Bài ${day}`;
                          if (!s.done.includes(doneTag)) {
                            complete(
                              doneTag,
                              correctCount + (num === q.answer ? 1 : 0),
                              questions.length,
                            );
                          }
                        }
                      }}
                    >
                      <b style={{ marginRight: 6 }}>{num}.</b>
                      <span lang="ja" style={{ textAlign: "left" }}>
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {show && (
                <div className="example stack">
                  <b>
                    Đáp án: {q.answer}. {q.options[q.answer - 1]}
                  </b>
                  {q.vi && (
                    <p style={{ margin: 0, color: "var(--foreground)" }}>
                      <b>Dịch:</b> {q.vi}
                    </p>
                  )}
                  <p style={{ margin: 0, whiteSpace: "pre-line" }}>
                    <b>Giải thích:</b> {q.explain}
                  </p>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}
