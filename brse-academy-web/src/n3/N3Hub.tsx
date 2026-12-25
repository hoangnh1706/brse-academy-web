"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  BookText,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  Languages,
  Layers,
  MessageSquareQuote,
  NotebookPen,
  Repeat,
  RotateCcw,
  Sparkles,
  Star,
  Table2,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import {
  ExerciseCategoryKey,
  N3QuestionsBundle,
  N3StudyBundle,
} from "./types";
import { VocabTableStudy, VocabSourceKey } from "./VocabTableStudy";
import { ExercisePractice, PracticeCatKey } from "./ExercisePractice";
import { GrammarAndSynonyms } from "./GrammarAndSynonyms";
import { FullExams20 } from "./FullExams20";

interface PersistedProgress {
  masteredVocab: string[];
  starredVocab: string[];
  solvedQuestions: string[];
  wrongQuestions: string[];
  masteredGrammar: number[];
}

const LEGACY_STORAGE_KEY = "brsego.n3.luyende.v1";

const DEFAULT_PROGRESS: PersistedProgress = {
  masteredVocab: [],
  starredVocab: [],
  solvedQuestions: [],
  wrongQuestions: [],
  masteredGrammar: [],
};

type GroupKey = "vocab" | "practice" | "handbook";

export function N3Hub() {
  const userId = useAuthStore((s) => s.user?.id);
  const storageKey = userId
    ? `brsego.n3.luyende.${userId}`
    : LEGACY_STORAGE_KEY;

  const [activeGroup, setActiveGroup] = useState<GroupKey>("vocab");
  // Tray open state: when user clicks a top category pill, roll out the icon list tray (like Image 1)
  const [openTray, setOpenTray] = useState<GroupKey | null>(null);

  // Selected leaf item inside each group
  const [vocabSource, setVocabSource] = useState<VocabSourceKey>("kanji282");
  const [practiceCat, setPracticeCat] = useState<PracticeCatKey | "exams20">("exams20");
  const [handbookSub, setHandbookSub] = useState<"grammar" | "synonyms">(
    "grammar"
  );
  // Signal children to return to lesson/set list when picking from tray
  const [navVersion, setNavVersion] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "exams20") {
      setActiveGroup("practice");
      setPracticeCat("exams20");
    }
  }, []);

  const navRef = useRef<HTMLDivElement>(null);

  const [studyData, setStudyData] = useState<N3StudyBundle | null>(null);
  const [questionsData, setQuestionsData] = useState<N3QuestionsBundle | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<PersistedProgress>(DEFAULT_PROGRESS);

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(storageKey) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        setProgress({ ...DEFAULT_PROGRESS, ...JSON.parse(raw) });
      } else {
        setProgress(DEFAULT_PROGRESS);
      }
    } catch {}
  }, [storageKey]);

  // Close tray when clicking outside
  useEffect(() => {
    if (!openTray) return;
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenTray(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openTray]);

  function saveProgress(
    updater: (prev: PersistedProgress) => PersistedProgress
  ) {
    setProgress((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [sRes, qRes] = await Promise.all([
          fetch("/n3/study.json"),
          fetch("/n3/questions.json"),
        ]);
        if (!sRes.ok || !qRes.ok) {
          throw new Error("Không tải được dữ liệu tài liệu N3.");
        }
        const [sJson, qJson] = await Promise.all([sRes.json(), qRes.json()]);
        if (!active) return;
        setStudyData(sJson);
        setQuestionsData(qJson);
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Đã có lỗi khi tải dữ liệu."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const totalVocab = studyData
    ? studyData.kanji282.length + studyData.vocab540.length
    : 822;
  const totalQuestions = questionsData
    ? Object.values(questionsData).reduce((acc, arr) => acc + arr.length, 0)
    : 1125;

  const countSolvedInCat = (cat: ExerciseCategoryKey) =>
    progress.solvedQuestions.filter((u) => u.startsWith(cat + "-")).length;

  const currentBreadcrumb = () => {
    if (activeGroup === "vocab") {
      const names: Record<VocabSourceKey, string> = {
        kanji282: "282 Kanji trúng tủ",
        vocab540: "540 Từ vựng trúng tủ",
        all: "Tất cả 822 từ",
        starred: "Từ gắn sao",
      };
      return names[vocabSource];
    }
    if (activeGroup === "practice") {
      const names: Record<PracticeCatKey | "exams20", string> = {
        exams20: "20 Đề N3 (20日で合格)",
        kanji: "Đề Kanji (215 câu)",
        vocab: "Đề Từ vựng (240 câu)",
        synonym: "Đề Đồng nghĩa (150 câu)",
        usage: "Cách dùng từ (140 câu)",
        grammar: "Đề Ngữ pháp (280 câu)",
        star: "Hái sao ★ (100 câu)",
        mock: "Thi thử 30 câu",
        wrong: "Ôn câu từng sai",
      };
      return names[practiceCat];
    }
    return handbookSub === "grammar"
      ? "75 Cấu trúc ngữ pháp"
      : "100 Cặp đồng nghĩa";
  };

  function toggleCategoryTray(g: GroupKey) {
    setOpenTray((prev) => (prev === g ? null : g));
  }

  return (
    <>
      {/* Clean Single-Row Hierarchical Category Selector + Roll-Out Tile Tray */}
      <div className="n3-nav-wrap" ref={navRef}>
        <div className="n3-cat-bar">
          <div className="n3-cat-group">
            <button
              type="button"
              className={activeGroup === "vocab" ? "selected" : "chip"}
              onClick={() => toggleCategoryTray("vocab")}
            >
              <Table2 size={16} />
              Bảng từ vựng
              <span style={{ opacity: 0.75, fontSize: "0.8rem" }}>
                ({progress.masteredVocab.length}/{totalVocab})
              </span>
              <ChevronDown
                size={15}
                style={{
                  transform:
                    openTray === "vocab" ? "rotate(180deg)" : undefined,
                  transition: "transform 0.15s",
                }}
              />
            </button>

            <button
              type="button"
              className={activeGroup === "practice" ? "selected" : "chip"}
              onClick={() => toggleCategoryTray("practice")}
            >
              <FileCheck2 size={16} />
              Luyện đề có chữa
              <span style={{ opacity: 0.75, fontSize: "0.8rem" }}>
                (20 đề + {totalQuestions})
              </span>
              <ChevronDown
                size={15}
                style={{
                  transform:
                    openTray === "practice" ? "rotate(180deg)" : undefined,
                  transition: "transform 0.15s",
                }}
              />
            </button>

            <button
              type="button"
              className={activeGroup === "handbook" ? "selected" : "chip"}
              onClick={() => toggleCategoryTray("handbook")}
            >
              <BookOpen size={16} />
              Sổ tay ôn nhanh
              <span style={{ opacity: 0.75, fontSize: "0.8rem" }}>
                ({progress.masteredGrammar.length}/75)
              </span>
              <ChevronDown
                size={15}
                style={{
                  transform:
                    openTray === "handbook" ? "rotate(180deg)" : undefined,
                  transition: "transform 0.15s",
                }}
              />
            </button>
          </div>

          <span className="n3-badge" style={{ padding: "0.35rem 0.85rem", fontSize: "0.8rem" }}>
            Đang mở: {currentBreadcrumb()}
          </span>
        </div>

        {/* Roll-Out Tile Tray (Image 1 style) */}
        {openTray === "vocab" && (
          <div className="n3-tray" role="menu">
            {[
              {
                id: "kanji282" as VocabSourceKey,
                icon: Languages,
                label: "282 Kanji",
                sub: `${
                  progress.masteredVocab.filter((k) => k.startsWith("k-"))
                    .length
                }/282 thuộc`,
              },
              {
                id: "vocab540" as VocabSourceKey,
                icon: BookText,
                label: "540 Từ vựng",
                sub: `${
                  progress.masteredVocab.filter((k) => k.startsWith("v-"))
                    .length
                }/540 thuộc`,
              },
              {
                id: "all" as VocabSourceKey,
                icon: Layers,
                label: "Tất cả 822 từ",
                sub: `${progress.masteredVocab.length}/${totalVocab} thuộc`,
              },
              {
                id: "starred" as VocabSourceKey,
                icon: Star,
                label: "Từ gắn sao",
                sub: `${progress.starredVocab.length} mục`,
              },
            ].map(({ id, icon: Icon, label, sub }) => (
              <button
                key={id}
                type="button"
                className={`n3-tray-tile ${
                  activeGroup === "vocab" && vocabSource === id
                    ? "is-active"
                    : ""
                }`}
                onClick={() => {
                  setActiveGroup("vocab");
                  setVocabSource(id);
                  setNavVersion((v) => v + 1);
                  setOpenTray(null);
                }}
              >
                <Icon />
                <strong>{label}</strong>
                <span>{sub}</span>
              </button>
            ))}
          </div>
        )}

        {openTray === "practice" && (
          <div className="n3-tray" role="menu">
            {[
              {
                id: "exams20" as const,
                icon: FileCheck2,
                label: "20 Đề N3 (Mới)",
                sub: "1.160 câu · 8 Mondai",
              },
              {
                id: "kanji" as PracticeCatKey,
                icon: Languages,
                label: "Đề Kanji",
                sub: `${countSolvedInCat("kanji")}/215 câu`,
              },
              {
                id: "vocab" as PracticeCatKey,
                icon: BookText,
                label: "Đề Từ vựng",
                sub: `${countSolvedInCat("vocab")}/240 câu`,
              },
              {
                id: "synonym" as PracticeCatKey,
                icon: Repeat,
                label: "Đồng nghĩa",
                sub: `${countSolvedInCat("synonym")}/150 câu`,
              },
              {
                id: "usage" as PracticeCatKey,
                icon: MessageSquareQuote,
                label: "Cách dùng từ",
                sub: `${countSolvedInCat("usage")}/140 câu`,
              },
              {
                id: "grammar" as PracticeCatKey,
                icon: NotebookPen,
                label: "Đề Ngữ pháp",
                sub: `${countSolvedInCat("grammar")}/280 câu`,
              },
              {
                id: "star" as PracticeCatKey,
                icon: Sparkles,
                label: "Hái sao ★",
                sub: `${countSolvedInCat("star")}/100 câu`,
              },
              {
                id: "mock" as PracticeCatKey,
                icon: ClipboardCheck,
                label: "Thi thử 30 câu",
                sub: "Tổng hợp bấm giờ",
              },
              {
                id: "wrong" as PracticeCatKey,
                icon: RotateCcw,
                label: "Câu từng sai",
                sub: `${progress.wrongQuestions.length} câu cần ôn`,
              },
            ].map(({ id, icon: Icon, label, sub }) => (
              <button
                key={id}
                type="button"
                className={`n3-tray-tile ${
                  activeGroup === "practice" && practiceCat === id
                    ? "is-active"
                    : ""
                }`}
                onClick={() => {
                  setActiveGroup("practice");
                  setPracticeCat(id);
                  setNavVersion((v) => v + 1);
                  setOpenTray(null);
                }}
              >
                <Icon />
                <strong>{label}</strong>
                <span>{sub}</span>
              </button>
            ))}
          </div>
        )}

        {openTray === "handbook" && (
          <div className="n3-tray" role="menu">
            {[
              {
                id: "grammar" as const,
                icon: NotebookPen,
                label: "75 Ngữ pháp",
                sub: `${progress.masteredGrammar.length}/75 đã thuộc`,
              },
              {
                id: "synonyms" as const,
                icon: Repeat,
                label: "100 Đồng nghĩa",
                sub: "Bảng đối chiếu & gõ",
              },
            ].map(({ id, icon: Icon, label, sub }) => (
              <button
                key={id}
                type="button"
                className={`n3-tray-tile ${
                  activeGroup === "handbook" && handbookSub === id
                    ? "is-active"
                    : ""
                }`}
                onClick={() => {
                  setActiveGroup("handbook");
                  setHandbookSub(id);
                  setNavVersion((v) => v + 1);
                  setOpenTray(null);
                }}
              >
                <Icon />
                <strong>{label}</strong>
                <span>{sub}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Focused Workspace */}
      {loading ? (
        <section className="panel stack">
          <p>Đang tải bộ học liệu & bài tập JLPT N3...</p>
          <progress />
        </section>
      ) : error || !studyData || !questionsData ? (
        <section className="panel stack">
          <p>{error || "Không thể hiển thị dữ liệu."}</p>
        </section>
      ) : activeGroup === "vocab" ? (
        <VocabTableStudy
          key={`${vocabSource}-${navVersion}`}
          source={vocabSource}
          kanji282={studyData.kanji282}
          vocab540={studyData.vocab540}
          masteredKeys={progress.masteredVocab}
          starredKeys={progress.starredVocab}
          onToggleMastered={(key, mastered) =>
            saveProgress((prev) => {
              const exists = prev.masteredVocab.includes(key);
              if (mastered && !exists) {
                return {
                  ...prev,
                  masteredVocab: [...prev.masteredVocab, key],
                };
              }
              if (!mastered && exists) {
                return {
                  ...prev,
                  masteredVocab: prev.masteredVocab.filter((k) => k !== key),
                };
              }
              return prev;
            })
          }
          onToggleStar={(key) =>
            saveProgress((prev) => ({
              ...prev,
              starredVocab: prev.starredVocab.includes(key)
                ? prev.starredVocab.filter((k) => k !== key)
                : [...prev.starredVocab, key],
            }))
          }
        />
      ) : activeGroup === "practice" ? (
        practiceCat === "exams20" ? (
          <FullExams20 key={`exams20-${navVersion}`} />
        ) : (
        <ExercisePractice
          key={`${practiceCat}-${navVersion}`}
          activeCat={practiceCat}
          questions={questionsData}
          solvedUids={progress.solvedQuestions}
          wrongUids={progress.wrongQuestions}
          onRecordAttempt={(uid, isCorrect) =>
            saveProgress((prev) => {
              const solved = prev.solvedQuestions.includes(uid)
                ? prev.solvedQuestions
                : [...prev.solvedQuestions, uid];
              let wrong = prev.wrongQuestions;
              if (!isCorrect && !wrong.includes(uid)) {
                wrong = [...wrong, uid];
              } else if (isCorrect && wrong.includes(uid)) {
                wrong = wrong.filter((x) => x !== uid);
              }
              return {
                ...prev,
                solvedQuestions: solved,
                wrongQuestions: wrong,
              };
            })
          }
        />
        )
      ) : (
        <GrammarAndSynonyms
          subTab={handbookSub}
          grammar75={studyData.grammar75}
          synonyms100={studyData.synonyms100}
          masteredGrammarIds={progress.masteredGrammar}
          onToggleGrammar={(id) =>
            saveProgress((prev) => ({
              ...prev,
              masteredGrammar: prev.masteredGrammar.includes(id)
                ? prev.masteredGrammar.filter((x) => x !== id)
                : [...prev.masteredGrammar, id],
            }))
          }
        />
      )}
    </>
  );
}
