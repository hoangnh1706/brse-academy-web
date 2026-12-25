"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Shuffle,
  Target,
  X,
  XCircle,
} from "lucide-react";
import { useStudy } from "@/academy/state";
import type { Jpd316Lesson, Jpd316Question } from "./types";

interface MockItem {
  key: string;
  day: number;
  q: Jpd316Question;
}

const MOCK_SECONDS = 25 * 60;

export function FeMockSection({
  lessons,
  wrongKeys,
  onClearWrongKey,
  onJumpToLesson,
}: {
  lessons: Jpd316Lesson[];
  wrongKeys: string[];
  onClearWrongKey: (key: string) => void;
  onJumpToLesson: (day: number) => void;
}) {
  const { complete } = useStudy();
  const [view, setView] = useState<"hub" | "mock" | "wrong">("hub");
  const [seed, setSeed] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MOCK_SECONDS);

  const mockItems = useMemo<MockItem[]>(() => {
    let rng = seed || 42;
    const pick = (arr: Jpd316Question[], n: number) => {
      const c = [...arr];
      for (let i = c.length - 1; i > 0; i--) {
        rng = (rng * 1664525 + 1013904223) % 4294967296;
        const j = rng % (i + 1);
        [c[i], c[j]] = [c[j], c[i]];
      }
      return c.slice(0, n);
    };
    return lessons.flatMap((l) =>
      pick(l.quiz, 6).map((q) => ({ key: `${l.day}-${q.id}`, day: l.day, q })),
    );
  }, [lessons, seed]);

  const wrongItems = useMemo<MockItem[]>(() => {
    const out: MockItem[] = [];
    for (const l of lessons) {
      for (const q of l.quiz) {
        const k = `${l.day}-${q.id}`;
        if (wrongKeys.includes(k)) {
          out.push({ key: k, day: l.day, q });
        }
      }
    }
    return out;
  }, [lessons, wrongKeys]);

  useEffect(() => {
    if (view !== "mock" || submitted || secondsLeft <= 0) return;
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
  }, [view, submitted, secondsLeft]);

  function startMock() {
    setSeed(Date.now());
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(MOCK_SECONDS);
    setView("mock");
  }

  function startWrong() {
    setAnswers({});
    setSubmitted(false);
    setView("wrong");
  }

  function finishMock() {
    setSubmitted(true);
    const ok = mockItems.filter((m) => answers[m.key] === m.q.answer).length;
    complete("JPD316 FE Mock", ok, mockItems.length);
    window.scrollTo({ top: 120, behavior: "smooth" });
  }

  if (view === "hub") {
    return (
      <div className="tiles">
        <section className="panel stack">
          <span className="jpd-eyebrow">
            <Target size={15} /> Thi thử chuẩn FE JPD316
          </span>
          <h2>Đề tổng hợp 30 câu · 25 phút</h2>
          <p>
            Trộn đều 6 câu từ mỗi Bài 1–5 (Kanji, Từ vựng, Ngữ pháp & Giao tiếp).
            Nộp bài xong sẽ có <b>chẩn đoán bài yếu nhất</b> để bạn quay lại ôn đúng chỗ.
          </p>
          <button type="button" className="cta" onClick={startMock}>
            Bắt đầu thi thử <ArrowRight size={16} />
          </button>
        </section>

        <section className="panel stack">
          <span className="jpd-eyebrow">
            <RotateCcw size={15} /> Sổ câu sai tổng hợp
          </span>
          <h2>Ôn lại {wrongItems.length} câu làm sai</h2>
          <p>
            Tự động gom mọi câu bạn đã trả lời sai ở cả 5 bài vào 1 nơi để diệt gọn trước ngày thi FE.
          </p>
          <button
            type="button"
            className="selected"
            disabled={wrongItems.length === 0}
            onClick={startWrong}
          >
            {wrongItems.length === 0 ? "Chưa có câu sai" : `Ôn ngay ${wrongItems.length} câu sai`}
          </button>
        </section>
      </div>
    );
  }

  const items = view === "mock" ? mockItems : wrongItems;
  const answered = items.filter((m) => Boolean(answers[m.key])).length;
  const correct = items.filter((m) => answers[m.key] === m.q.answer).length;
  const pct = items.length ? Math.round((correct / items.length) * 100) : 0;
  const tone = pct >= 70 ? "is-pass" : pct >= 50 ? "is-partial" : "is-fail";

  const diag = lessons.map((l) => {
    const sub = mockItems.filter((m) => m.day === l.day);
    const ok = sub.filter((m) => answers[m.key] === m.q.answer).length;
    return { day: l.day, ok, total: sub.length };
  });
  const weakest = [...diag].sort((a, b) => a.ok - b.ok)[0];

  return (
    <div className="stack">
      <section className="panel n3-toolbar">
        <div className="n3-toolbar-left">
          <button type="button" className="chip" onClick={() => setView("hub")}>
            ← Quay lại Thi thử FE
          </button>
          <span className="n3-badge">
            {answered}/{items.length} câu
          </span>
          {view === "mock" && !submitted && (
            <span className="n3-badge">
              <Clock size={13} />
              {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <div className="n3-toolbar-right">
          {view === "mock" && (
            <button type="button" className="chip" onClick={startMock}>
              <Shuffle size={14} /> Đề khác
            </button>
          )}
          {view === "mock" && !submitted && (
            <button type="button" className="cta" onClick={finishMock}>
              Nộp bài & chẩn đoán
            </button>
          )}
        </div>
      </section>

      {view === "mock" && submitted && (
        <section className={`jpd-score ${tone}`}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div className="row">
              {tone === "is-pass" ? (
                <CheckCircle2 size={22} />
              ) : tone === "is-partial" ? (
                <AlertTriangle size={22} />
              ) : (
                <XCircle size={22} />
              )}
              <div>
                <h2 style={{ margin: 0 }}>
                  Kết quả FE Mock: {correct}/{items.length} ({pct}%)
                </h2>
                <small>
                  {weakest && weakest.ok < weakest.total
                    ? `Bài cần ưu tiên ôn lại nhất: Bài ${weakest.day} (${weakest.ok}/${weakest.total})`
                    : "Xuất sắc! Bạn nắm chắc toàn bộ 5 bài JPD316."}
                </small>
              </div>
            </div>
            {weakest && weakest.ok < weakest.total && (
              <button
                type="button"
                className="cta"
                onClick={() => onJumpToLesson(weakest.day)}
              >
                Ôn ngay Bài {weakest.day} <ArrowRight size={15} />
              </button>
            )}
          </div>
          <div className="jpd-diag-grid">
            {diag.map((d) => (
              <button
                key={d.day}
                type="button"
                className="jpd-diag-card"
                onClick={() => onJumpToLesson(d.day)}
              >
                <small>Bài {d.day}</small>
                <strong>
                  {d.ok}/{d.total}
                </strong>
              </button>
            ))}
          </div>
        </section>
      )}

      {items.map((m, idx) => {
        const chosen = answers[m.key];
        const show = view === "wrong" ? Boolean(chosen) : submitted;
        const ok = chosen === m.q.answer;
        return (
          <article key={m.key} className="panel stack">
            <div className="row">
              <span className="n3-badge">
                Câu {idx + 1} · Bài {m.day}
              </span>
              {show && (
                <span className={ok ? "n3-badge-ok" : "n3-badge-err"}>
                  {ok ? (
                    <>
                      <Check size={12} /> Chính xác
                    </>
                  ) : (
                    <>
                      <X size={12} /> Sai
                    </>
                  )}
                </span>
              )}
            </div>
            <h2 lang="ja" style={{ fontSize: "1.1rem", margin: 0 }}>
              {m.q.prompt}
            </h2>
            <div className="n3-choices-grid">
              {m.q.options.map((opt, oi) => {
                const num = oi + 1;
                let cls = "";
                if (show) {
                  if (num === m.q.answer) cls = "right";
                  else if (num === chosen) cls = "wrong";
                } else if (num === chosen) cls = "selected";
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={show}
                    className={`answer ${cls}`}
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [m.key]: num }));
                      if (view === "wrong" && num === m.q.answer) {
                        onClearWrongKey(m.key);
                      }
                    }}
                  >
                    <b style={{ marginRight: 6 }}>{num}.</b>
                    <span lang="ja">{opt}</span>
                  </button>
                );
              })}
            </div>
            {show && (
              <div className="example stack">
                <b>
                  Đáp án: {m.q.answer}. {m.q.options[m.q.answer - 1]}
                </b>
                {m.q.vi && <p style={{ margin: 0 }}><b>Dịch:</b> {m.q.vi}</p>}
                <p style={{ margin: 0 }}><b>Giải thích:</b> {m.q.explain}</p>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
