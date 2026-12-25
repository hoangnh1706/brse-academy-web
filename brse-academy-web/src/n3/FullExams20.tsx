"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenText,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Languages,
  RotateCcw,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import type { N3ExamQuestion, N3FullExam, N3MondaiKey } from "./types";

interface ExamProgress {
  answers: Record<number, number>;
  submitted: boolean;
  bestScore: number;
}

type ExamsProgressMap = Record<number, ExamProgress>;

const MONDAI_META: Array<{
  key: N3MondaiKey;
  short: string;
  label: string;
  count: number;
}> = [
  { key: "m1", short: "M1", label: "Đọc Kanji", count: 8 },
  { key: "m2", short: "M2", label: "Viết Kanji", count: 6 },
  { key: "m3", short: "M3", label: "Từ vựng", count: 11 },
  { key: "m4", short: "M4", label: "Đồng nghĩa", count: 5 },
  { key: "m5", short: "M5", label: "Cách dùng", count: 5 },
  { key: "m6", short: "M6", label: "Ngữ pháp", count: 13 },
  { key: "m7", short: "M7", label: "Hái sao ★", count: 5 },
  { key: "m8", short: "M8", label: "Đục lỗ", count: 5 },
];

const EXAM_SECONDS = 45 * 60;

function speakJapanese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[＿_★()（）\[\]]/g, " ");
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ja-JP";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

function renderUnderlined(prompt: string, underlined?: string) {
  if (!underlined) {
    return <span style={{ whiteSpace: "pre-line" }}>{prompt}</span>;
  }
  const idx = prompt.indexOf(underlined);
  if (idx === -1) {
    return (
      <span style={{ whiteSpace: "pre-line" }}>
        {prompt} <u className="n3-underline">{underlined}</u>
      </span>
    );
  }
  return (
    <span style={{ whiteSpace: "pre-line" }}>
      {prompt.slice(0, idx)}
      <u className="n3-underline">{underlined}</u>
      {prompt.slice(idx + underlined.length)}
    </span>
  );
}

function PassageCard({
  exam,
  answers,
  showCorrection,
}: {
  exam: N3FullExam;
  answers: Record<number, number>;
  showCorrection: boolean;
}) {
  const [showVi, setShowVi] = useState(false);
  if (!exam.passage) return null;

  const qMap = new Map(exam.questions.map((q) => [q.id, q]));
  const parts = exam.passage.split(/(\[(?:54|55|56|57|58)\])/g);

  return (
    <section className="n3-passage-card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="row">
          <span className="n3-badge">
            <BookOpenText size={13} /> 問題8 · Đoạn văn đục lỗ (Câu 54–58)
          </span>
        </div>
        {showCorrection && exam.passageVi && (
          <button
            type="button"
            className={showVi ? "selected n3-nowrap-btn" : "chip n3-nowrap-btn"}
            onClick={() => setShowVi((v) => !v)}
          >
            <Languages size={14} />
            {showVi ? "Ẩn bản dịch đoạn văn" : "Dịch toàn bộ đoạn văn"}
          </button>
        )}
      </div>

      <p lang="ja" className="n3-passage-text">
        {parts.map((part, i) => {
          const m = part.match(/^\[(54|55|56|57|58)\]$/);
          if (!m) return <React.Fragment key={i}>{part}</React.Fragment>;
          const qid = Number(m[1]);
          const q = qMap.get(qid);
          const chosen = answers[qid];
          const isRight = Boolean(q && chosen === q.answer);
          const stateCls =
            showCorrection && q
              ? isRight
                ? "is-right"
                : "is-wrong"
              : chosen
                ? "is-filled"
                : "";
          const displayText =
            showCorrection && q
              ? `${qid}: ${q.options[q.answer - 1]}`
              : chosen && q
                ? `${qid}: ${q.options[chosen - 1]}`
                : `${qid}`;
          return (
            <span key={i} className={`n3-passage-blank ${stateCls}`}>
              {displayText}
            </span>
          );
        })}
      </p>

      {exam.passageNotes && exam.passageNotes.length > 0 && (
        <div className="n3-passage-notes" lang="ja">
          {exam.passageNotes.map((note, idx) => (
            <div key={idx}>{note}</div>
          ))}
        </div>
      )}

      {showCorrection && showVi && exam.passageVi && (
        <div className="example stack">
          <b>Bản dịch toàn bộ đoạn văn:</b>
          <p style={{ whiteSpace: "pre-line", color: "var(--foreground)" }}>
            {exam.passageVi}
          </p>
        </div>
      )}
    </section>
  );
}

export function FullExams20() {
  const userId = useAuthStore((s) => s.user?.id);
  const storageKey = `brsego.n3.exams20.${userId || "anon"}`;

  const [exams, setExams] = useState<N3FullExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progressMap, setProgressMap] = useState<ExamsProgressMap>({});

  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [mode, setMode] = useState<"instant" | "exam">("instant");
  const [mondaiFilter, setMondaiFilter] = useState<"all" | N3MondaiKey>("all");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_SECONDS);
  const [starSlots, setStarSlots] = useState<Record<number, number[]>>({});
  const [jumpOpen, setJumpOpen] = useState(false);
  const jumpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setProgressMap(JSON.parse(raw));
      else setProgressMap({});
    } catch {}
  }, [storageKey]);

  function saveMap(updater: (prev: ExamsProgressMap) => ExamsProgressMap) {
    setProgressMap((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  useEffect(() => {
    let alive = true;
    fetch("/n3/exams20.json")
      .then((res) => {
        if (!res.ok) throw new Error("Không tải được bộ 20 đề N3.");
        return res.json();
      })
      .then((data: N3FullExam[]) => {
        if (alive) setExams(data);
      })
      .catch((e) => {
        if (alive) {
          setError(e instanceof Error ? e.message : "Đã có lỗi khi tải dữ liệu.");
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!jumpOpen) return;
    const onDown = (e: MouseEvent) => {
      if (jumpRef.current && !jumpRef.current.contains(e.target as Node)) {
        setJumpOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [jumpOpen]);

  const activeExam = useMemo(
    () => (activeDay ? exams.find((e) => e.day === activeDay) ?? null : null),
    [exams, activeDay],
  );

  const curProg: ExamProgress = useMemo(
    () =>
      activeDay && progressMap[activeDay]
        ? progressMap[activeDay]
        : { answers: {}, submitted: false, bestScore: 0 },
    [activeDay, progressMap],
  );

  // Exam countdown timer
  useEffect(() => {
    if (!activeExam || mode !== "exam" || curProg.submitted || secondsLeft <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const score = activeExam.questions.filter(
            (q) => curProg.answers[q.id] === q.answer,
          ).length;
          saveMap((m) => ({
            ...m,
            [activeExam.day]: {
              answers: m[activeExam.day]?.answers || {},
              submitted: true,
              bestScore: Math.max(m[activeExam.day]?.bestScore || 0, score),
            },
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam?.day, mode, curProg.submitted, secondsLeft]);

  function openExam(day: number) {
    setActiveDay(day);
    setMondaiFilter("all");
    setOnlyWrong(false);
    setStarSlots({});
    setSecondsLeft(EXAM_SECONDS);
    setJumpOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelect(q: N3ExamQuestion, optNum: number) {
    if (!activeExam) return;
    if (mode === "exam" && curProg.submitted) return;
    if (mode === "instant" && curProg.answers[q.id]) return;

    saveMap((prev) => {
      const existing = prev[activeExam.day] || {
        answers: {},
        submitted: false,
        bestScore: 0,
      };
      const nextAns = { ...existing.answers, [q.id]: optNum };
      const score = activeExam.questions.filter(
        (item) => nextAns[item.id] === item.answer,
      ).length;
      return {
        ...prev,
        [activeExam.day]: {
          ...existing,
          answers: nextAns,
          bestScore: Math.max(existing.bestScore, score),
        },
      };
    });
  }

  function handleStarToggle(q: N3ExamQuestion, optNum: number) {
    if (!activeExam) return;
    if (mode === "exam" && curProg.submitted) return;
    if (mode === "instant" && curProg.answers[q.id]) return;
    const cur = starSlots[q.id] || [0, 0, 0, 0];
    const idx = cur.indexOf(optNum);
    let next: number[];
    if (idx !== -1) {
      next = [...cur];
      next[idx] = 0;
    } else {
      const empty = cur.indexOf(0);
      if (empty === -1) return;
      next = [...cur];
      next[empty] = optNum;
    }
    setStarSlots((p) => ({ ...p, [q.id]: next }));
    if (mode === "exam" && next[2] > 0) {
      handleSelect(q, next[2]);
    }
  }

  function handleSubmitExam() {
    if (!activeExam) return;
    const score = activeExam.questions.filter(
      (q) => curProg.answers[q.id] === q.answer,
    ).length;
    saveMap((prev) => ({
      ...prev,
      [activeExam.day]: {
        answers: curProg.answers,
        submitted: true,
        bestScore: Math.max(prev[activeExam.day]?.bestScore || 0, score),
      },
    }));
    setMondaiFilter("all");
    window.scrollTo({ top: 100, behavior: "smooth" });
  }

  function handleResetExam() {
    if (!activeExam) return;
    saveMap((prev) => ({
      ...prev,
      [activeExam.day]: {
        answers: {},
        submitted: false,
        bestScore: prev[activeExam.day]?.bestScore || 0,
      },
    }));
    setStarSlots({});
    setOnlyWrong(false);
    setSecondsLeft(EXAM_SECONDS);
  }

  function handleRetryWrong() {
    if (!activeExam) return;
    const kept: Record<number, number> = {};
    for (const q of activeExam.questions) {
      if (curProg.answers[q.id] === q.answer) {
        kept[q.id] = q.answer;
      }
    }
    saveMap((prev) => ({
      ...prev,
      [activeExam.day]: {
        answers: kept,
        submitted: false,
        bestScore: prev[activeExam.day]?.bestScore || 0,
      },
    }));
    setMode("instant");
    setOnlyWrong(false);
    setStarSlots({});
  }

  if (loading) {
    return (
      <section className="panel stack">
        <p>Đang tải bộ 20 đề luyện thi JLPT N3 (20日で合格)...</p>
        <progress />
      </section>
    );
  }

  if (error || exams.length === 0) {
    return (
      <section className="panel stack">
        <p>{error || "Chưa có dữ liệu 20 đề N3."}</p>
      </section>
    );
  }

  // ===== LEVEL 1: 20-EXAM GRID PICKER =====
  if (!activeExam) {
    const completedCount = exams.filter((e) => progressMap[e.day]?.submitted).length;
    const totalAnswered = exams.reduce(
      (sum, e) => sum + Object.keys(progressMap[e.day]?.answers || {}).length,
      0,
    );
    const totalQ = exams.reduce((sum, e) => sum + e.questions.length, 0);
    const submittedScores = exams
      .filter((e) => progressMap[e.day]?.submitted)
      .map((e) => progressMap[e.day]?.bestScore || 0);
    const avgPct =
      submittedScores.length > 0
        ? Math.round(
            (submittedScores.reduce((a, b) => a + b, 0) /
              (submittedScores.length * 58)) *
              100,
          )
        : 0;

    return (
      <div className="stack">
        <section className="panel row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2>Bộ 20 đề luyện thi JLPT N3 (20日で合格)</h2>
            <p>
              Trọn bộ <b>20 đề × 58 câu = {totalQ.toLocaleString("vi-VN")} câu</b>{" "}
              đủ 8 Mondai (Từ vựng – Kanji – Ngữ pháp – Hái sao ★ – Đục lỗ), có
              chấm điểm, dịch câu và giải thích chi tiết từng câu.
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="n3-badge">
              Hoàn thành: {completedCount}/20 đề
            </span>
            <span className="n3-badge-muted">
              Đã làm: {totalAnswered}/{totalQ} câu
            </span>
            {submittedScores.length > 0 && (
              <span className="n3-badge-ok">TB: {avgPct}%</span>
            )}
          </div>
        </section>

        <div className="n3-lesson-grid">
          {exams.map((exam) => {
            const p = progressMap[exam.day];
            const ansCount = Object.keys(p?.answers || {}).length;
            const correctCount = exam.questions.filter(
              (q) => p?.answers?.[q.id] === q.answer,
            ).length;
            const pct = Math.round((correctCount / exam.questions.length) * 100);
            const isSub = Boolean(p?.submitted);
            const badgeCls = isSub
              ? pct >= 70
                ? "n3-badge-ok"
                : pct >= 50
                  ? "n3-badge"
                  : "n3-badge-err"
              : ansCount > 0
                ? "n3-badge"
                : "n3-badge-muted";

            return (
              <button
                key={exam.day}
                type="button"
                className={`n3-lesson-card ${isSub && pct >= 70 ? "is-done" : ""}`}
                onClick={() => openExam(exam.day)}
              >
                <div className="n3-lesson-top">
                  <strong>{exam.title}</strong>
                  <span className={badgeCls}>
                    {isSub
                      ? `${correctCount}/58 (${pct}%)`
                      : ansCount > 0
                        ? `${ansCount}/58 câu`
                        : "Chưa làm"}
                  </span>
                </div>
                <small lang="ja" style={{ opacity: 0.78 }}>
                  {exam.tongueTwister || "58 câu · 8 Mondai · 45 phút"}
                </small>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ===== LEVEL 2: FOCUSED FULL EXAM WORKSPACE =====
  const totalQ = activeExam.questions.length;
  const answeredCount = activeExam.questions.filter(
    (q) => Boolean(curProg.answers[q.id]),
  ).length;
  const correctCount = activeExam.questions.filter(
    (q) => curProg.answers[q.id] === q.answer,
  ).length;
  const percent = Math.round((correctCount / totalQ) * 100);
  const scoreTone =
    percent >= 70 ? "is-pass" : percent >= 50 ? "is-partial" : "is-fail";

  const filteredQuestions = activeExam.questions.filter((q) => {
    if (mondaiFilter !== "all" && q.mondai !== mondaiFilter) return false;
    if (onlyWrong) {
      const done =
        mode === "exam" ? curProg.submitted : Boolean(curProg.answers[q.id]);
      if (!done || curProg.answers[q.id] === q.answer) return false;
    }
    return true;
  });

  const showPassageBlock =
    (mondaiFilter === "all" || mondaiFilter === "m8") &&
    filteredQuestions.some((q) => q.mondai === "m8");
  const passageInsertedRef = { done: false };

  return (
    <div className="stack">
      {/* Top Toolbar */}
      <section className="panel n3-toolbar">
        <div className="n3-toolbar-left" ref={jumpRef}>
          <button
            type="button"
            className="chip n3-nowrap-btn"
            onClick={() => setActiveDay(null)}
          >
            <ArrowLeft size={15} /> 20 Đề N3
          </button>

          <div className="n3-pop-wrap">
            <button
              type="button"
              className="selected n3-nowrap-btn"
              onClick={() => setJumpOpen((v) => !v)}
            >
              {activeExam.title}
              <ChevronDown size={15} />
            </button>
            {jumpOpen && (
              <div className="n3-popover align-left">
                <div className="n3-jump-list">
                  {exams.map((ex) => {
                    const ep = progressMap[ex.day];
                    const ec = ex.questions.filter(
                      (q) => ep?.answers?.[q.id] === q.answer,
                    ).length;
                    return (
                      <button
                        key={ex.day}
                        type="button"
                        className={`n3-jump-item ${
                          ex.day === activeExam.day ? "is-current" : ""
                        }`}
                        onClick={() => openExam(ex.day)}
                      >
                        <span>Đề {ex.day}</span>
                        <span style={{ opacity: 0.7, fontSize: "0.74rem" }}>
                          {ep?.submitted
                            ? `${ec}/58`
                            : `${Object.keys(ep?.answers || {}).length}/58`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <span className="n3-badge-muted">
            {answeredCount}/{totalQ} câu
          </span>

          {(mode === "instant" || curProg.submitted) && answeredCount > 0 && (
            <span
              className={
                percent >= 70
                  ? "n3-badge-ok"
                  : percent >= 50
                    ? "n3-badge"
                    : "n3-badge-err"
              }
            >
              Đúng {correctCount}/
              {mode === "exam" ? totalQ : answeredCount}
              {curProg.submitted ? ` (${percent}%)` : ""}
            </span>
          )}

          {mode === "exam" && !curProg.submitted && secondsLeft > 0 && (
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
              setOnlyWrong(false);
            }}
          >
            {mode === "instant" ? "Chữa ngay từng câu" : "Thi thật (45p)"}
          </button>

          {mode === "exam" && !curProg.submitted && (
            <button
              type="button"
              className="cta n3-nowrap-btn"
              onClick={handleSubmitExam}
            >
              Nộp bài & chữa
            </button>
          )}

          {(curProg.submitted || (mode === "instant" && answeredCount > 0)) &&
            correctCount < answeredCount && (
              <button
                type="button"
                className={onlyWrong ? "selected n3-nowrap-btn" : "chip n3-nowrap-btn"}
                onClick={() => setOnlyWrong((v) => !v)}
              >
                Chỉ câu sai
              </button>
            )}

          {curProg.submitted && correctCount < totalQ && (
            <button
              type="button"
              className="selected n3-nowrap-btn"
              onClick={handleRetryWrong}
            >
              <RotateCcw size={14} /> Làm lại câu sai
            </button>
          )}

          <button
            type="button"
            className="n3-icon-btn"
            onClick={handleResetExam}
            title="Làm lại từ đầu đề này"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </section>

      {/* Post-submission Score Summary + 8-Mondai Breakdown */}
      {curProg.submitted && (
        <section className={`n3-score-banner ${scoreTone} stack`}>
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
                  Kết quả {activeExam.title}: {correctCount}/{totalQ} câu (
                  {percent}%)
                </h2>
                <small>
                  {percent >= 70
                    ? "Đạt yêu cầu rất tốt! Xem lại các câu sai để đạt điểm tối đa."
                    : percent >= 50
                      ? "Khá ổn! Hãy ôn kỹ các Mondai bị yếu bên dưới."
                      : "Cần ôn thêm từ vựng & ngữ pháp ở từng lời giải chi tiết bên dưới."}
                </small>
              </div>
            </div>
            {correctCount < totalQ && (
              <button type="button" className="cta" onClick={handleRetryWrong}>
                <RotateCcw size={15} /> Ôn lại {totalQ - correctCount} câu sai
              </button>
            )}
          </div>

          <div className="n3-mondai-summary">
            {MONDAI_META.map((m) => {
              const qs = activeExam.questions.filter((q) => q.mondai === m.key);
              const ok = qs.filter(
                (q) => curProg.answers[q.id] === q.answer,
              ).length;
              return (
                <button
                  key={m.key}
                  type="button"
                  className={`n3-mondai-stat ${
                    mondaiFilter === m.key ? "is-active" : ""
                  }`}
                  onClick={() =>
                    setMondaiFilter((cur) => (cur === m.key ? "all" : m.key))
                  }
                >
                  <small>{m.short} · {m.label}</small>
                  <strong>
                    {ok}/{qs.length}
                  </strong>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Mondai Filter Bar */}
      <div className="n3-mondai-bar">
        <button
          type="button"
          className={mondaiFilter === "all" ? "selected" : "chip"}
          onClick={() => setMondaiFilter("all")}
        >
          Tất cả ({totalQ})
        </button>
        {MONDAI_META.map((m) => {
          const qs = activeExam.questions.filter((q) => q.mondai === m.key);
          const done = qs.filter((q) => Boolean(curProg.answers[q.id])).length;
          return (
            <button
              key={m.key}
              type="button"
              className={mondaiFilter === m.key ? "selected" : "chip"}
              onClick={() => setMondaiFilter(m.key)}
            >
              {m.short}: {m.label}{" "}
              <span style={{ opacity: 0.72, fontSize: "0.76rem" }}>
                ({done}/{qs.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Question List */}
      {filteredQuestions.length === 0 ? (
        <section className="panel stack">
          <p>Không có câu hỏi nào khớp bộ lọc hiện tại.</p>
        </section>
      ) : (
        filteredQuestions.map((q) => {
          const chosen = curProg.answers[q.id];
          const showCorrection =
            (mode === "instant" && Boolean(chosen)) || curProg.submitted;
          const isCorrect = chosen === q.answer;
          const meta = MONDAI_META.find((m) => m.key === q.mondai);
          const slots = starSlots[q.id] || [0, 0, 0, 0];

          const renderPassageHere =
            showPassageBlock &&
            q.mondai === "m8" &&
            !passageInsertedRef.done;
          if (renderPassageHere) passageInsertedRef.done = true;

          return (
            <React.Fragment key={q.id}>
              {renderPassageHere && (
                <PassageCard
                  exam={activeExam}
                  answers={curProg.answers}
                  showCorrection={
                    curProg.submitted ||
                    (mode === "instant" &&
                      activeExam.questions
                        .filter((x) => x.mondai === "m8")
                        .every((x) => Boolean(curProg.answers[x.id])))
                  }
                />
              )}

              <article className="panel stack">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div className="row">
                    <span className="n3-badge">
                      Câu {q.id} · {meta?.short} {meta?.label}
                    </span>
                    {showCorrection && (
                      <span
                        className={isCorrect ? "n3-badge-ok" : "n3-badge-err"}
                      >
                        {isCorrect ? (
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
                    onClick={() =>
                      speakJapanese(
                        q.mondai === "m5"
                          ? q.options[q.answer - 1] || q.prompt
                          : q.prompt,
                      )
                    }
                    title="Nghe câu tiếng Nhật"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>

                {q.mondai === "m5" ? (
                  <div>
                    <p style={{ marginBottom: 4, fontSize: "0.86rem" }}>
                      Chọn câu dùng từ tự nhiên nhất:
                    </p>
                    <h2 lang="ja">{q.prompt}</h2>
                  </div>
                ) : (
                  <h2
                    lang="ja"
                    style={{ fontSize: "1.12rem", fontWeight: 700 }}
                  >
                    {renderUnderlined(q.prompt, q.underlined)}
                  </h2>
                )}

                {q.mondai === "m7" && (
                  <div className="n3-star-slots">
                    {[0, 1, 2, 3].map((slotIdx) => {
                      const val = slots[slotIdx];
                      const isStar = slotIdx === 2;
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          className={isStar ? "selected" : "chip"}
                          style={{
                            borderRadius: 12,
                            flexDirection: "column",
                            padding: "0.45rem",
                            height: "auto",
                          }}
                          onClick={() => {
                            if (val > 0) handleStarToggle(q, val);
                          }}
                        >
                          <span style={{ fontSize: "0.68rem", opacity: 0.75 }}>
                            {isStar ? "★ Ô Sao" : `Ô ${slotIdx + 1}`}
                          </span>
                          <span lang="ja" style={{ fontSize: "0.86rem" }}>
                            {val > 0
                              ? `${val}. ${q.options[val - 1]}`
                              : "＿＿＿"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  className={
                    q.mondai === "m5" ? "n3-choices-stack" : "n3-choices-grid"
                  }
                >
                  {q.options.map((optText, optIdx) => {
                    const optNum = optIdx + 1;
                    const isPicked = chosen === optNum;
                    const isRightAnswer = q.answer === optNum;
                    let stateCls = "";
                    if (showCorrection) {
                      if (isRightAnswer) stateCls = "right";
                      else if (isPicked) stateCls = "wrong";
                    } else if (isPicked) {
                      stateCls = "selected";
                    }
                    return (
                      <div
                        key={optNum}
                        style={{
                          display: "flex",
                          gap: 6,
                          alignItems: "stretch",
                        }}
                      >
                        <button
                          type="button"
                          disabled={showCorrection}
                          className={`answer ${stateCls}`}
                          onClick={() => handleSelect(q, optNum)}
                        >
                          <b style={{ marginRight: 6 }}>{optNum}.</b>
                          <span lang="ja" style={{ textAlign: "left" }}>
                            {optText}
                          </span>
                        </button>
                        {q.mondai === "m7" && !showCorrection && (
                          <button
                            type="button"
                            className={
                              (slots.includes(optNum) ? "selected" : "chip") +
                              " n3-nowrap-btn"
                            }
                            style={{ borderRadius: 14, padding: "0 0.7rem" }}
                            onClick={() => handleStarToggle(q, optNum)}
                          >
                            {slots.includes(optNum)
                              ? `#${slots.indexOf(optNum) + 1}`
                              : "+Ghép"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {showCorrection && (
                  <div className="example stack">
                    <b>
                      Đáp án: {q.answer}. {q.options[q.answer - 1]}
                    </b>

                    {q.mondai === "m7" &&
                      q.starOrder &&
                      q.starOrder.length === 4 && (
                        <div className="row" lang="ja">
                          {q.starOrder.map((num, sIdx) => (
                            <React.Fragment key={sIdx}>
                              <span
                                className={
                                  sIdx === 2 ? "n3-badge" : "n3-badge-muted"
                                }
                              >
                                {sIdx === 2 ? "★ " : ""}
                                {num}. {q.options[num - 1]}
                              </span>
                              {sIdx < 3 && <span>→</span>}
                            </React.Fragment>
                          ))}
                        </div>
                      )}

                    {q.vi && (
                      <p style={{ color: "var(--foreground)" }}>
                        <b>Dịch câu:</b> {q.vi}
                      </p>
                    )}

                    {q.explain && (
                      <p
                        style={{
                          whiteSpace: "pre-line",
                          color:
                            "color-mix(in srgb, var(--foreground) 88%, transparent)",
                        }}
                      >
                        <b>Giải thích:</b> {q.explain}
                      </p>
                    )}
                  </div>
                )}
              </article>
            </React.Fragment>
          );
        })
      )}
    </div>
  );
}
