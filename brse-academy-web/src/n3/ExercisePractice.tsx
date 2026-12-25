"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  RotateCcw,
  Shuffle,
  Volume2,
  X,
} from "lucide-react";
import {
  ExerciseCategoryKey,
  N3QuestionsBundle,
  PracticeQuestion,
} from "./types";

export type PracticeCatKey = ExerciseCategoryKey | "mock" | "wrong";

function speakJapanese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[＿_★()（）]/g, " ");
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ja-JP";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

function renderPromptWithUnderline(prompt: string, underlined?: string) {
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

interface TaggedQuestion extends PracticeQuestion {
  uid: string;
  cat: ExerciseCategoryKey;
}

interface Props {
  activeCat: PracticeCatKey;
  questions: N3QuestionsBundle;
  solvedUids: string[];
  wrongUids: string[];
  onRecordAttempt: (uid: string, isCorrect: boolean) => void;
}

export function ExercisePractice({
  activeCat,
  questions,
  solvedUids,
  wrongUids,
  onRecordAttempt,
}: Props) {
  const isDirectMode = activeCat === "mock" || activeCat === "wrong";
  // Hierarchical 2-step view: "sets" (pick Đề 1..N) -> "quiz" (distraction-free questions)
  const [view, setView] = useState<"sets" | "quiz">(
    isDirectMode ? "quiz" : "sets"
  );
  const [mode, setMode] = useState<"instant" | "exam">(
    activeCat === "mock" ? "exam" : "instant"
  );
  const [chunkSize, setChunkSize] = useState<number>(20);
  const [chunkIndex, setChunkIndex] = useState<number>(0);
  const [mockSeed, setMockSeed] = useState<number>(() => Date.now());

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [starSlots, setStarSlots] = useState<Record<string, number[]>>({});
  const [submittedExam, setSubmittedExam] = useState(false);
  const [retryOnlyList, setRetryOnlyList] = useState<TaggedQuestion[] | null>(
    null
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(
    activeCat === "mock" ? 30 * 45 : 0
  );

  const [jumpOpen, setJumpOpen] = useState(false);
  const jumpRef = useRef<HTMLDivElement>(null);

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

  const mockQuestions = useMemo<TaggedQuestion[]>(() => {
    const plan: [ExerciseCategoryKey, number][] = [
      ["kanji", 5],
      ["vocab", 6],
      ["synonym", 4],
      ["usage", 3],
      ["grammar", 8],
      ["star", 4],
    ];
    let seed = mockSeed || 12345;
    const pickRandom = (
      arr: PracticeQuestion[],
      count: number,
      cat: ExerciseCategoryKey
    ) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        const j = seed % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, count).map((q) => ({
        ...q,
        uid: `${cat}-${q.id}`,
        cat,
      }));
    };
    return plan.flatMap(([cat, cnt]) =>
      pickRandom(questions[cat] || [], cnt, cat)
    );
  }, [questions, mockSeed]);

  const poolForCategory = useMemo<TaggedQuestion[]>(() => {
    if (activeCat === "mock") return mockQuestions;
    if (activeCat === "wrong") {
      const allCats: ExerciseCategoryKey[] = [
        "kanji",
        "vocab",
        "synonym",
        "usage",
        "grammar",
        "star",
      ];
      return allCats.flatMap((cat) =>
        (questions[cat] || [])
          .map((q) => ({ ...q, uid: `${cat}-${q.id}`, cat }))
          .filter((q) => wrongUids.includes(q.uid))
      );
    }
    return (questions[activeCat] || []).map((q) => ({
      ...q,
      uid: `${activeCat}-${q.id}`,
      cat: activeCat,
    }));
  }, [activeCat, mockQuestions, questions, wrongUids]);

  const totalChunks = isDirectMode
    ? 1
    : Math.max(1, Math.ceil(poolForCategory.length / chunkSize));
  const safeChunk = Math.min(chunkIndex, totalChunks - 1);

  const currentSet = useMemo<TaggedQuestion[]>(() => {
    if (retryOnlyList) return retryOnlyList;
    if (isDirectMode) return poolForCategory;
    const start = safeChunk * chunkSize;
    return poolForCategory.slice(start, start + chunkSize);
  }, [retryOnlyList, isDirectMode, poolForCategory, safeChunk, chunkSize]);

  useEffect(() => {
    setAnswers({});
    setStarSlots({});
    setSubmittedExam(false);
    setRetryOnlyList(null);
    if (activeCat === "mock") {
      setSecondsLeft(30 * 45);
    }
  }, [safeChunk, chunkSize, mockSeed, activeCat]);

  useEffect(() => {
    if (mode !== "exam" || submittedExam || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmittedExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, submittedExam, secondsLeft]);

  function handleSelectOption(q: TaggedQuestion, optNum: number) {
    if (mode === "exam" && submittedExam) return;
    if (mode === "instant" && answers[q.uid]) return;

    setAnswers((prev) => ({ ...prev, [q.uid]: optNum }));
    if (mode === "instant") {
      onRecordAttempt(q.uid, optNum === q.answer);
    }
  }

  function handleStarSlotToggle(q: TaggedQuestion, optNum: number) {
    if (
      (mode === "exam" && submittedExam) ||
      (mode === "instant" && answers[q.uid])
    ) {
      return;
    }
    const cur = starSlots[q.uid] || [0, 0, 0, 0];
    const existingIdx = cur.indexOf(optNum);
    let next: number[];
    if (existingIdx !== -1) {
      next = [...cur];
      next[existingIdx] = 0;
    } else {
      const emptyIdx = cur.indexOf(0);
      if (emptyIdx === -1) return;
      next = [...cur];
      next[emptyIdx] = optNum;
    }
    setStarSlots((prev) => ({ ...prev, [q.uid]: next }));
    if (mode === "exam" && next[2] > 0) {
      setAnswers((prev) => ({ ...prev, [q.uid]: next[2] }));
    }
  }

  function handleSubmitExam() {
    setSubmittedExam(true);
    for (const q of currentSet) {
      const chosen = answers[q.uid];
      onRecordAttempt(q.uid, !!chosen && chosen === q.answer);
    }
    window.scrollTo({ top: 120, behavior: "smooth" });
  }

  function handleRetryWrongInSet() {
    const wrongOnes = currentSet.filter((q) => answers[q.uid] !== q.answer);
    if (wrongOnes.length === 0) return;
    setAnswers({});
    setStarSlots({});
    setSubmittedExam(false);
    setRetryOnlyList(wrongOnes);
  }

  const stats = useMemo(() => {
    const answeredCount = currentSet.filter((q) => !!answers[q.uid]).length;
    const correctCount = currentSet.filter(
      (q) => answers[q.uid] === q.answer
    ).length;
    return {
      total: currentSet.length,
      answeredCount,
      correctCount,
      percent:
        currentSet.length > 0
          ? Math.round((correctCount / currentSet.length) * 100)
          : 0,
    };
  }, [currentSet, answers]);

  const catLabelMap: Record<ExerciseCategoryKey, string> = {
    kanji: "Kanji",
    vocab: "Từ vựng",
    synonym: "Đồng nghĩa",
    usage: "Cách dùng từ",
    grammar: "Ngữ pháp",
    star: "Hái sao ★",
  };

  // LEVEL 1: Clean Sub-Exam Grid Picker
  if (view === "sets" && !isDirectMode) {
    return (
      <div className="stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <p>
            Chọn một đề nhỏ bên dưới để bắt đầu làm bài (làm xong có chấm điểm
            và giải thích chi tiết từng câu).
          </p>
          <select
            style={{ width: "auto" }}
            value={chunkSize}
            onChange={(e) => {
              setChunkSize(Number(e.target.value));
              setChunkIndex(0);
            }}
          >
            <option value={15}>Chia 15 câu / đề</option>
            <option value={20}>Chia 20 câu / đề</option>
            <option value={30}>Chia 30 câu / đề</option>
            <option value={50}>Chia 50 câu / đề</option>
          </select>
        </div>

        <div className="n3-lesson-grid">
          {Array.from({ length: totalChunks }, (_, idx) => {
            const slice = poolForCategory.slice(
              idx * chunkSize,
              (idx + 1) * chunkSize
            );
            const doneInSlice = slice.filter((q) =>
              solvedUids.includes(q.uid)
            ).length;
            const allDone =
              slice.length > 0 && doneInSlice === slice.length;
            const sec = slice[0]?.section;

            return (
              <button
                key={idx}
                type="button"
                className={`n3-lesson-card ${allDone ? "is-done" : ""}`}
                onClick={() => {
                  setChunkIndex(idx);
                  setView("quiz");
                }}
              >
                <div className="n3-lesson-top">
                  <strong>Đề {idx + 1}</strong>
                  <span
                    className={
                      allDone
                        ? "n3-badge-ok"
                        : doneInSlice > 0
                          ? "n3-badge"
                          : "n3-badge-muted"
                    }
                  >
                    {doneInSlice}/{slice.length} câu
                  </span>
                </div>
                <small>
                  Câu {slice[0]?.id} – {slice[slice.length - 1]?.id}
                  {sec ? ` · ${sec}` : ""}
                </small>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // LEVEL 2: Focused Single-Toolbar Quiz Workspace
  return (
    <div className="stack">
      <section className="panel n3-toolbar">
        <div className="n3-toolbar-left" ref={jumpRef}>
          {!isDirectMode && (
            <button
              type="button"
              className="chip n3-nowrap-btn"
              onClick={() => {
                setRetryOnlyList(null);
                setView("sets");
              }}
            >
              <ArrowLeft size={15} /> Danh sách đề
            </button>
          )}

          {!isDirectMode && !retryOnlyList && totalChunks > 1 ? (
            <div className="n3-pop-wrap">
              <button
                type="button"
                className="selected n3-nowrap-btn"
                onClick={() => setJumpOpen((v) => !v)}
              >
                Đề {safeChunk + 1}/{totalChunks}
                <ChevronDown size={15} />
              </button>

              {jumpOpen && (
                <div className="n3-popover align-left">
                  <div className="n3-jump-list">
                    {Array.from({ length: totalChunks }, (_, idx) => {
                      const slice = poolForCategory.slice(
                        idx * chunkSize,
                        (idx + 1) * chunkSize
                      );
                      const d = slice.filter((q) =>
                        solvedUids.includes(q.uid)
                      ).length;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`n3-jump-item ${
                            safeChunk === idx ? "is-current" : ""
                          }`}
                          onClick={() => {
                            setChunkIndex(idx);
                            setJumpOpen(false);
                          }}
                        >
                          <span>Đề {idx + 1}</span>
                          <span style={{ opacity: 0.72, fontSize: "0.74rem" }}>
                            {d}/{slice.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <span className="n3-badge" style={{ padding: "0.4rem 0.85rem" }}>
              {activeCat === "mock"
                ? "Thi thử 30 câu"
                : activeCat === "wrong"
                  ? `Ôn ${currentSet.length} câu từng sai`
                  : `Ôn lại ${currentSet.length} câu`}
            </span>
          )}

          <span className="n3-badge-muted">
            {stats.answeredCount}/{stats.total} câu
          </span>

          {(mode === "instant" || submittedExam) && stats.answeredCount > 0 && (
            <span className="n3-badge-ok">
              Đúng {stats.correctCount}/
              {mode === "exam" ? stats.total : stats.answeredCount}
              {submittedExam ? ` (${stats.percent}%)` : ""}
            </span>
          )}

          {mode === "exam" && secondsLeft > 0 && !submittedExam && (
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
              setSubmittedExam(false);
              setAnswers({});
            }}
            title="Chuyển giữa chế độ chữa ngay từng câu và nộp bài mới chữa"
          >
            {mode === "instant" ? "Chế độ: Chữa ngay" : "Chế độ: Nộp mới chữa"}
          </button>

          {activeCat === "mock" && (
            <button
              type="button"
              className="chip n3-nowrap-btn"
              onClick={() => setMockSeed(Date.now())}
            >
              <Shuffle size={14} /> Đề khác
            </button>
          )}

          {mode === "exam" && !submittedExam && currentSet.length > 0 && (
            <button
              type="button"
              className="cta n3-nowrap-btn"
              onClick={handleSubmitExam}
            >
              Nộp bài & chữa
            </button>
          )}

          {((mode === "exam" && submittedExam) ||
            (mode === "instant" && stats.answeredCount > 0)) &&
            stats.correctCount < stats.total && (
              <button
                type="button"
                className="selected n3-nowrap-btn"
                onClick={handleRetryWrongInSet}
              >
                <RotateCcw size={14} /> Làm lại câu sai
              </button>
            )}

          <button
            type="button"
            className="n3-icon-btn"
            onClick={() => {
              setAnswers({});
              setStarSlots({});
              setSubmittedExam(false);
              setRetryOnlyList(null);
            }}
            title="Làm lại từ đầu đề này"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </section>

      {mode === "exam" && submittedExam && (
        <section
          className="panel row"
          style={{ justifyContent: "space-between" }}
        >
          <div>
            <h2>
              Kết quả · {stats.correctCount}/{stats.total} câu ({stats.percent}
              %)
            </h2>
            <p>Đối chiếu dịch nghĩa và lời giải chi tiết ở từng câu bên dưới.</p>
          </div>
          {stats.correctCount < stats.total && (
            <button
              type="button"
              className="cta"
              onClick={handleRetryWrongInSet}
            >
              Ôn lại {stats.total - stats.correctCount} câu sai
            </button>
          )}
        </section>
      )}

      {currentSet.length === 0 ? (
        <section className="panel stack">
          <p>Hiện bạn chưa có câu làm sai nào cần ôn lại.</p>
        </section>
      ) : (
        currentSet.map((q, idx) => {
          const chosen = answers[q.uid];
          const showCorrection =
            (mode === "instant" && !!chosen) ||
            (mode === "exam" && submittedExam);
          const isCorrect = chosen === q.answer;
          const slots = starSlots[q.uid] || [0, 0, 0, 0];

          return (
            <article key={q.uid} className="panel stack">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <div className="row">
                  <span className="n3-badge">
                    Câu {isDirectMode ? idx + 1 : q.id} · {catLabelMap[q.cat]}
                  </span>
                  {q.section && (
                    <span className="n3-badge-muted">{q.section}</span>
                  )}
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
                          <X size={12} /> {chosen ? "Cần ôn" : "Chưa chọn"}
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
                      q.cat === "usage"
                        ? q.options[q.answer - 1] || q.prompt
                        : q.prompt
                    )
                  }
                  title="Nghe câu tiếng Nhật"
                >
                  <Volume2 size={14} />
                </button>
              </div>

              {q.cat === "usage" ? (
                <div>
                  <p style={{ marginBottom: 4, fontSize: "0.86rem" }}>
                    Chọn câu dùng từ tự nhiên nhất:
                  </p>
                  <h2 lang="ja">{q.prompt}</h2>
                </div>
              ) : (
                <h2 lang="ja" style={{ fontSize: "1.15rem", fontWeight: 700 }}>
                  {renderPromptWithUnderline(q.prompt, q.underlined)}
                </h2>
              )}

              {q.cat === "star" && (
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
                          if (val > 0) handleStarSlotToggle(q, val);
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
                  q.cat === "usage" ? "n3-choices-stack" : "n3-choices-grid"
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
                      style={{ display: "flex", gap: 6, alignItems: "stretch" }}
                    >
                      <button
                        type="button"
                        disabled={showCorrection}
                        className={`answer ${stateCls}`}
                        onClick={() => handleSelectOption(q, optNum)}
                      >
                        <b style={{ marginRight: 6 }}>{optNum}.</b>
                        <span lang="ja" style={{ textAlign: "left" }}>
                          {optText}
                        </span>
                      </button>

                      {q.cat === "star" && !showCorrection && (
                        <button
                          type="button"
                          className={
                            (slots.includes(optNum) ? "selected" : "chip") +
                            " n3-nowrap-btn"
                          }
                          style={{ borderRadius: 14, padding: "0 0.7rem" }}
                          onClick={() => handleStarSlotToggle(q, optNum)}
                          title="Đặt vào ô nháp ghép câu"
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

                  {q.cat === "star" &&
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
          );
        })
      )}
    </div>
  );
}
