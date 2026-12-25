"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Languages,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { useStudy } from "@/academy/state";
import type { Jpd316Grammar } from "./types";
import { speakJa } from "./tts";

export function GrammarSection({
  grammar,
  masteredKeys,
  onToggleMastered,
}: {
  grammar: Jpd316Grammar[];
  masteredKeys: string[];
  onToggleMastered: (id: string, forceValue?: boolean) => void;
}) {
  const { s } = useStudy();
  const [selectedId, setSelectedId] = useState(grammar[0]?.id || "");
  const [showVi, setShowVi] = useState(true);
  const [slow, setSlow] = useState(false);
  const [quickPick, setQuickPick] = useState<number | null>(null);

  useEffect(() => {
    setSelectedId(grammar[0]?.id || "");
    setQuickPick(null);
  }, [grammar]);

  const activeIdx = Math.max(
    0,
    grammar.findIndex((g) => g.id === selectedId),
  );
  const current = grammar[activeIdx];
  if (!current) return <p>Chưa có mẫu ngữ pháp.</p>;

  const isMastered = masteredKeys.includes(current.id);
  const next = grammar[activeIdx + 1];
  const qc = current.quickCheck;
  const playRate = slow ? 0.8 : s.rate || 1;

  return (
    <div className="jpd-grammar-split">
      {/* Compact Left Pattern Index */}
      <nav className="jpd-grammar-rail" aria-label="Danh sách mẫu ngữ pháp">
        {grammar.map((g, i) => {
          const done = masteredKeys.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              className={`jpd-g-item ${g.id === current.id ? "is-active" : ""}`}
              onClick={() => {
                setSelectedId(g.id);
                setQuickPick(null);
              }}
            >
              <div style={{ minWidth: 0 }}>
                <strong lang="ja">
                  {i + 1}. {g.pattern}
                </strong>
                <small>{g.slot || g.meaningVi.slice(0, 32)}</small>
              </div>
              {done && <Check size={15} style={{ color: "#128351", flexShrink: 0 }} />}
            </button>
          );
        })}
      </nav>

      {/* Focused Right Study Canvas */}
      <article className="jpd-g-canvas">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row">
            {current.slot && <span className="n3-badge">{current.slot}</span>}
            <span className="n3-badge-muted">
              Mẫu {activeIdx + 1}/{grammar.length}
            </span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className={slow ? "selected" : "chip"}
              style={{ minHeight: 32, padding: "0.25rem 0.65rem", fontSize: "0.8rem" }}
              onClick={() => setSlow((v) => !v)}
            >
              {slow ? "0.8×" : "1.0×"}
            </button>
            <button
              type="button"
              className={showVi ? "selected" : "chip"}
              style={{ minHeight: 32, padding: "0.25rem 0.65rem", fontSize: "0.8rem" }}
              onClick={() => setShowVi((v) => !v)}
            >
              <Languages size={14} /> Dịch Việt
            </button>
          </div>
        </div>

        <div>
          <h2 lang="ja" style={{ fontSize: "1.55rem", margin: "0 0 0.35rem" }}>
            {current.pattern}
          </h2>
          <p style={{ margin: 0, fontSize: "1.02rem", fontWeight: 600, color: "var(--foreground)" }}>
            {current.meaningVi}
          </p>
        </div>

        <div className="jpd-formula" lang="ja">
          接続：{current.connection}
        </div>

        {current.nuance && (
          <p style={{ margin: 0, fontSize: "0.9rem" }}>
            <b>Sắc thái & lưu ý:</b> {current.nuance}
          </p>
        )}

        {/* Real Slide Examples */}
        <div className="stack" style={{ gap: "0.55rem" }}>
          <small className="jpd-eyebrow">Ví dụ thực tế từ Slide</small>
          <div className="jpd-ex-list">
            {current.examples.map((ex, i) => (
              <div key={i} className="jpd-ex-card">
                <div style={{ minWidth: 0 }}>
                  <p className="jpd-ex-jp" lang="ja">
                    {ex.jp}
                  </p>
                  {showVi && ex.vi && <p className="jpd-ex-vi">{ex.vi}</p>}
                </div>
                <button
                  type="button"
                  className="n3-icon-btn"
                  onClick={() => speakJa(ex.jp, { rate: playRate, voiceName: s.voice })}
                  title="Nghe câu ví dụ"
                >
                  <Volume2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* ○ vs × Trap Comparison */}
        {current.pitfall?.wrong && current.pitfall?.right && (
          <div className="jpd-pitfall">
            <div className="jpd-pitfall-title">
              <AlertTriangle size={15} /> Bẫy hay sai (○ vs ×)
            </div>
            <div className="jpd-pitfall-grid">
              <div className="jpd-pit-box is-bad">
                <small>
                  <X size={11} style={{ display: "inline", verticalAlign: "-1px" }} /> KHÔNG TỰ NHIÊN / SAI
                </small>
                <span lang="ja">{current.pitfall.wrong}</span>
              </div>
              <div className="jpd-pit-box is-good">
                <small>
                  <Check size={11} style={{ display: "inline", verticalAlign: "-1px" }} /> DÙNG ĐÚNG / TỰ NHIÊN
                </small>
                <span lang="ja">{current.pitfall.right}</span>
              </div>
            </div>
            {current.pitfall.note && (
              <p style={{ margin: 0, fontSize: "0.86rem" }}>
                {current.pitfall.note}
              </p>
            )}
          </div>
        )}

        {/* Inline Quick Check */}
        {qc && qc.options?.length === 4 && (
          <div className="jpd-quick">
            <div className="jpd-eyebrow">
              <Sparkles size={14} /> Kiểm tra nhanh 1 câu
            </div>
            <p lang="ja" style={{ margin: 0, fontWeight: 700, fontSize: "1rem" }}>
              {qc.prompt}
            </p>
            <div className="n3-choices-grid">
              {qc.options.map((opt, idx) => {
                const num = idx + 1;
                const picked = quickPick !== null;
                let cls = "";
                if (picked) {
                  if (num === qc.answer) cls = "right";
                  else if (num === quickPick) cls = "wrong";
                }
                return (
                  <button
                    key={num}
                    type="button"
                    className={`answer ${cls}`}
                    disabled={picked}
                    onClick={() => setQuickPick(num)}
                  >
                    <b style={{ marginRight: 6 }}>{num}.</b>
                    <span lang="ja">{opt}</span>
                  </button>
                );
              })}
            </div>
            {quickPick !== null && (
              <p style={{ margin: 0, fontSize: "0.88rem" }}>
                <b>
                  {quickPick === qc.answer ? "✓ Chính xác!" : `✕ Đáp án đúng là ${qc.answer}.`}
                </b>{" "}
                {qc.explain}
              </p>
            )}
          </div>
        )}

        {/* Footer Mastery + Next CTA */}
        <div className="row" style={{ justifyContent: "space-between", paddingTop: "0.35rem" }}>
          <button
            type="button"
            className={`jpd-ok-btn ${isMastered ? "is-on" : ""}`}
            style={{ padding: "0.52rem 1rem", fontSize: "0.88rem" }}
            onClick={() => onToggleMastered(current.id)}
          >
            <Check size={15} />
            {isMastered ? "Đã nắm mẫu này" : "Đánh dấu đã nắm"}
          </button>

          {next && (
            <button
              type="button"
              className="cta"
              onClick={() => {
                onToggleMastered(current.id, true);
                setSelectedId(next.id);
                setQuickPick(null);
              }}
            >
              Mẫu tiếp theo <ArrowRight size={15} />
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
