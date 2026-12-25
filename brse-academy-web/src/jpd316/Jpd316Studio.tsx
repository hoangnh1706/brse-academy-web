"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  FileCheck2,
  GraduationCap,
  Languages,
  NotebookPen,
  Target,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import type { Jpd316Course, Jpd316Progress, Jpd316Tab } from "./types";
import { KanjiSection } from "./KanjiSection";
import { GrammarSection } from "./GrammarSection";
import { VocabDialogueSection } from "./VocabDialogueSection";
import { LessonQuizSection } from "./LessonQuizSection";
import { FeMockSection } from "./FeMockSection";

const DEFAULT_PROGRESS: Jpd316Progress = {
  masteredKanji: [],
  masteredGrammar: [],
  quizAnswers: {},
  wrongQuestions: [],
  lastLesson: 1,
  lastTab: "kanji",
};

const TAB_NAMES: Record<Jpd316Tab, string> = {
  kanji: "Kanji",
  grammar: "Ngữ pháp",
  vocab: "Từ vựng",
  quiz: "Luyện đề",
};

export function Jpd316Studio() {
  const userId = useAuthStore((s) => s.user?.id);
  const storageKey = `brsego.jpd316.v1.${userId || "anon"}`;

  const [course, setCourse] = useState<Jpd316Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<Jpd316Progress>(DEFAULT_PROGRESS);

  const [activeView, setActiveView] = useState<number | "mock">(1);
  const [tab, setTab] = useState<Jpd316Tab>("kanji");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
        setProgress(parsed);
        setActiveView(parsed.lastLesson || 1);
        setTab(parsed.lastTab || "kanji");
      } else {
        setProgress(DEFAULT_PROGRESS);
      }
    } catch {}
  }, [storageKey]);

  function updateProgress(updater: (prev: Jpd316Progress) => Jpd316Progress) {
    setProgress((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  useEffect(() => {
    let alive = true;
    fetch("/jpd316/course.json")
      .then((res) => {
        if (!res.ok) throw new Error("Không tải được giáo trình JPD316.");
        return res.json();
      })
      .then((json: Jpd316Course) => {
        if (alive) setCourse(json);
      })
      .catch((e) => {
        if (alive) {
          setError(e instanceof Error ? e.message : "Đã có lỗi xảy ra.");
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    if (!course) {
      return {
        totalK: 80,
        totalG: 0,
        totalQ: 100,
        doneK: 0,
        doneG: 0,
        doneQ: 0,
        okQ: 0,
        pct: 0,
      };
    }
    const totalK = course.lessons.reduce((a, l) => a + l.kanji.length, 0);
    const totalG = course.lessons.reduce((a, l) => a + l.grammar.length, 0);
    const totalQ = course.lessons.reduce((a, l) => a + l.quiz.length, 0);
    const doneK = progress.masteredKanji.length;
    const doneG = progress.masteredGrammar.length;
    let doneQ = 0;
    let okQ = 0;
    for (const l of course.lessons) {
      for (const q of l.quiz) {
        const a = progress.quizAnswers[`${l.day}-${q.id}`];
        if (a) {
          doneQ++;
          if (a === q.answer) okQ++;
        }
      }
    }
    const totalUnits = Math.max(1, totalK + totalG + totalQ);
    const pct = Math.min(100, Math.round(((doneK + doneG + okQ) / totalUnits) * 100));
    return { totalK, totalG, totalQ, doneK, doneG, doneQ, okQ, pct };
  }, [course, progress]);

  function selectLesson(day: number, nextTab?: Jpd316Tab) {
    setActiveView(day);
    const targetTab = nextTab || tab;
    if (nextTab) setTab(nextTab);
    updateProgress((p) => ({ ...p, lastLesson: day, lastTab: targetTab }));
  }

  function selectTab(nextTab: Jpd316Tab) {
    setTab(nextTab);
    if (typeof activeView === "number") {
      updateProgress((p) => ({ ...p, lastLesson: activeView, lastTab: nextTab }));
    }
  }

  if (loading) {
    return (
      <div className="panel stack">
        <p style={{ margin: 0 }}>Đang tải học liệu JPD316 (Bài 1 – Bài 5)...</p>
        <progress />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="panel stack">
        <p style={{ margin: 0 }}>{error || "Không có dữ liệu JPD316."}</p>
      </div>
    );
  }

  const activeLesson =
    typeof activeView === "number"
      ? course.lessons.find((l) => l.day === activeView) || course.lessons[0]
      : null;

  const lessonPct = (lDay: number) => {
    const l = course.lessons.find((x) => x.day === lDay);
    if (!l) return 0;
    const dk = l.kanji.filter((k) =>
      progress.masteredKanji.includes(`${l.day}-${k.kanji}`),
    ).length;
    const dg = l.grammar.filter((g) =>
      progress.masteredGrammar.includes(g.id),
    ).length;
    const dq = l.quiz.filter(
      (q) => progress.quizAnswers[`${l.day}-${q.id}`] === q.answer,
    ).length;
    const tot = Math.max(1, l.kanji.length + l.grammar.length + l.quiz.length);
    return Math.round(((dk + dg + dq) / tot) * 100);
  };

  return (
    <div className="jpd-wrap">
      {/* Mastery Hero */}
      <section className="jpd-hero">
        <div className="jpd-hero-left">
          <span className="jpd-eyebrow">
            <GraduationCap size={15} /> {course.course} · {course.subtitle}
          </span>
          <h1>Phòng học JPD316</h1>
          <p>
            Học theo đúng lộ trình 5 bài: nắm chắc <b>{stats.totalK} Kanji</b>,{" "}
            <b>{stats.totalG} mẫu ngữ pháp kèm bẫy ○ vs ×</b>, từ vựng – hội thoại
            thực tế và luyện đề chuẩn <b>FE</b>.
          </p>
          <div className="row" style={{ marginTop: "0.35rem" }}>
            <button
              type="button"
              className="cta"
              onClick={() => selectLesson(progress.lastLesson || 1, progress.lastTab || "kanji")}
            >
              Tiếp tục Bài {progress.lastLesson || 1} · {TAB_NAMES[progress.lastTab || "kanji"]}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => setActiveView("mock")}
            >
              <Target size={15} /> Thi thử FE (30 câu)
            </button>
          </div>
        </div>

        <div className="jpd-hero-right">
          <div className="jpd-hero-stats">
            <div className="jpd-kpi">
              <small>Kanji</small>
              <strong>
                {stats.doneK}/{stats.totalK}
              </strong>
            </div>
            <div className="jpd-kpi">
              <small>Ngữ pháp</small>
              <strong>
                {stats.doneG}/{stats.totalG}
              </strong>
            </div>
            <div className="jpd-kpi">
              <small>Quiz đúng</small>
              <strong>
                {stats.okQ}/{stats.totalQ}
              </strong>
            </div>
          </div>
          <div className="jpd-progress-line">
            <div className="jpd-track">
              <div className="jpd-fill" style={{ width: `${stats.pct}%` }} />
            </div>
            <span>{stats.pct}%</span>
          </div>
        </div>
      </section>

      {/* 6-Item Lesson Stepper Rail */}
      <nav className="jpd-stepper" aria-label="Lộ trình 5 bài JPD316">
        {course.lessons.map((l) => {
          const pct = lessonPct(l.day);
          const isAct = activeView === l.day;
          return (
            <button
              key={l.day}
              type="button"
              className={`jpd-step ${isAct ? "is-active" : ""}`}
              onClick={() => selectLesson(l.day)}
            >
              <div className="jpd-step-top">
                <span className="jpd-step-num">BÀI {l.day}</span>
                <span className="jpd-step-pct">{pct}%</span>
              </div>
              <span className="jpd-step-title">{l.titleVi}</span>
              <div className="jpd-step-bar">
                <span style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}

        <button
          type="button"
          className={`jpd-step is-mock ${activeView === "mock" ? "is-active" : ""}`}
          onClick={() => setActiveView("mock")}
        >
          <div className="jpd-step-top">
            <span className="jpd-step-num">
              <Target size={13} style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
              THI FE
            </span>
            <span className="jpd-step-pct">30 câu</span>
          </div>
          <span className="jpd-step-title">Tổng hợp Bài 1–5</span>
          <div className="jpd-step-bar">
            <span
              style={{
                width: `${stats.totalQ ? Math.round((stats.doneQ / stats.totalQ) * 100) : 0}%`,
              }}
            />
          </div>
        </button>
      </nav>

      {/* Active Workspace */}
      {activeView === "mock" ? (
        <FeMockSection
          lessons={course.lessons}
          wrongKeys={progress.wrongQuestions}
          onClearWrongKey={(k) =>
            updateProgress((p) => ({
              ...p,
              wrongQuestions: p.wrongQuestions.filter((x) => x !== k),
            }))
          }
          onJumpToLesson={(day) => selectLesson(day, "grammar")}
        />
      ) : activeLesson ? (
        <section className="stack">
          <div className="jpd-lesson-head">
            <div>
              <small className="jpd-eyebrow">
                Bài {activeLesson.day} · {activeLesson.titleJp}
              </small>
              <h2>{activeLesson.titleVi}</h2>
              {activeLesson.theme && (
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  {activeLesson.theme}
                </p>
              )}
            </div>
          </div>

          <div className="jpd-tabs" role="tablist">
            {[
              {
                id: "kanji" as const,
                icon: Languages,
                label: "Kanji",
                count: activeLesson.kanji.length,
              },
              {
                id: "grammar" as const,
                icon: NotebookPen,
                label: "Ngữ pháp",
                count: activeLesson.grammar.length,
              },
              {
                id: "vocab" as const,
                icon: BookOpen,
                label: "Từ vựng & Hội thoại",
                count: activeLesson.vocab.length,
              },
              {
                id: "quiz" as const,
                icon: FileCheck2,
                label: `Luyện đề Bài ${activeLesson.day}`,
                count: activeLesson.quiz.length,
              },
            ].map(({ id, icon: Icon, label, count }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`jpd-tab ${tab === id ? "is-active" : ""}`}
                onClick={() => selectTab(id)}
              >
                <Icon size={15} />
                <span>{label}</span>
                <span className="jpd-tab-count">{count}</span>
              </button>
            ))}
          </div>

          {tab === "kanji" && (
            <KanjiSection
              day={activeLesson.day}
              kanji={activeLesson.kanji}
              masteredKeys={progress.masteredKanji}
              onToggleMastered={(key, forceValue) =>
                updateProgress((p) => {
                  const has = p.masteredKanji.includes(key);
                  const want = forceValue !== undefined ? forceValue : !has;
                  if (want && !has) {
                    return { ...p, masteredKanji: [...p.masteredKanji, key] };
                  }
                  if (!want && has) {
                    return {
                      ...p,
                      masteredKanji: p.masteredKanji.filter((x) => x !== key),
                    };
                  }
                  return p;
                })
              }
            />
          )}

          {tab === "grammar" && (
            <GrammarSection
              grammar={activeLesson.grammar}
              masteredKeys={progress.masteredGrammar}
              onToggleMastered={(id, forceValue) =>
                updateProgress((p) => {
                  const has = p.masteredGrammar.includes(id);
                  const want = forceValue !== undefined ? forceValue : !has;
                  if (want && !has) {
                    return {
                      ...p,
                      masteredGrammar: [...p.masteredGrammar, id],
                    };
                  }
                  if (!want && has) {
                    return {
                      ...p,
                      masteredGrammar: p.masteredGrammar.filter((x) => x !== id),
                    };
                  }
                  return p;
                })
              }
            />
          )}

          {tab === "vocab" && (
            <VocabDialogueSection
              day={activeLesson.day}
              canDo={activeLesson.canDo}
              vocab={activeLesson.vocab}
              dialogues={activeLesson.dialogues}
            />
          )}

          {tab === "quiz" && (
            <LessonQuizSection
              day={activeLesson.day}
              questions={activeLesson.quiz}
              savedAnswers={progress.quizAnswers}
              onAnswer={(key, optNum, isCorrect) =>
                updateProgress((p) => {
                  const wrong = !isCorrect
                    ? p.wrongQuestions.includes(key)
                      ? p.wrongQuestions
                      : [...p.wrongQuestions, key]
                    : p.wrongQuestions.filter((x) => x !== key);
                  return {
                    ...p,
                    quizAnswers: { ...p.quizAnswers, [key]: optNum },
                    wrongQuestions: wrong,
                  };
                })
              }
              onResetLessonQuiz={(keys) =>
                updateProgress((p) => {
                  const nextAns = { ...p.quizAnswers };
                  for (const k of keys) delete nextAns[k];
                  return { ...p, quizAnswers: nextAns };
                })
              }
            />
          )}
        </section>
      ) : null}
    </div>
  );
}
