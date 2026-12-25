"use client";

import React, { useMemo, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Languages,
  MessageCircle,
  Volume2,
} from "lucide-react";
import { identity, useStudy } from "@/academy/state";
import type { Jpd316Dialogue, Jpd316Vocab } from "./types";
import { speakJa } from "./tts";

export function VocabDialogueSection({
  day,
  canDo,
  vocab,
  dialogues,
}: {
  day: number;
  canDo: string[];
  vocab: Jpd316Vocab[];
  dialogues: Jpd316Dialogue[];
}) {
  const { s, patch, notify } = useStudy();
  const [search, setSearch] = useState("");
  const [showVi, setShowVi] = useState(true);
  const deckIds = useMemo(() => new Set(s.deck.map(identity)), [s.deck]);

  const toCard = (v: Jpd316Vocab) => ({
    jp: v.word,
    read: v.read,
    vi: v.meaning,
    tag: `JPD316 · Bài ${day}`,
    level: "N3",
    due: 0,
    interval: 0,
    example: v.exampleJp,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vocab;
    return vocab.filter(
      (v) =>
        v.word.includes(q) ||
        v.read.includes(q) ||
        (v.hanViet || "").toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q),
    );
  }, [vocab, search]);

  function toggleSave(v: Jpd316Vocab) {
    const c = toCard(v);
    const id = identity(c);
    const exists = deckIds.has(id);
    patch({
      deck: exists ? s.deck.filter((x) => identity(x) !== id) : [c, ...s.deck],
    });
    notify(exists ? "Đã bỏ khỏi Flashcard." : "Đã lưu vào Flashcard.");
  }

  function saveAll() {
    const fresh = vocab.map(toCard).filter((c) => !deckIds.has(identity(c)));
    if (!fresh.length) {
      notify("Tất cả từ đã có trong Flashcard.");
      return;
    }
    patch({ deck: [...fresh, ...s.deck] });
    notify(`Đã lưu ${fresh.length} từ vào Flashcard.`);
  }

  return (
    <div className="stack">
      {/* Can-do goals */}
      {canDo.length > 0 && (
        <section className="panel stack" style={{ gap: "0.55rem" }}>
          <small className="jpd-eyebrow">
            <CheckCircle2 size={14} /> Mục tiêu giao tiếp Bài {day} (できること)
          </small>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "grid", gap: "0.3rem", fontSize: "0.92rem" }}>
            {canDo.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Vocab Table */}
      <section className="panel stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm từ vựng, cách đọc, nghĩa..."
            style={{ maxWidth: 300 }}
          />
          <button type="button" className="cta n3-nowrap-btn" onClick={saveAll}>
            <Bookmark size={15} /> Lưu tất cả ({vocab.length})
          </button>
        </div>

        <div className="n3-table-wrap">
          <table className="n3-table">
            <thead>
              <tr>
                <th>Từ vựng</th>
                <th>Cách đọc</th>
                <th>Nghĩa & Ví dụ</th>
                <th style={{ width: 92, textAlign: "center" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v, i) => {
                const saved = deckIds.has(identity(toCard(v)));
                return (
                  <tr key={v.word + i}>
                    <td>
                      <div lang="ja" style={{ fontWeight: 750, fontSize: "1.02rem" }}>
                        {v.word}
                      </div>
                      {v.hanViet && (
                        <small style={{ color: "var(--accent)", fontWeight: 700, fontSize: "0.7rem" }}>
                          {v.hanViet}
                        </small>
                      )}
                    </td>
                    <td lang="ja">{v.read}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.meaning}</div>
                      {v.exampleJp && (
                        <small lang="ja" style={{ display: "block", opacity: 0.78, marginTop: 2 }}>
                          {v.exampleJp}
                        </small>
                      )}
                      {v.exampleVi && (
                        <small style={{ display: "block", opacity: 0.65 }}>
                          {v.exampleVi}
                        </small>
                      )}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <div className="row" style={{ justifyContent: "center", gap: 4 }}>
                        <button
                          type="button"
                          className="n3-icon-btn"
                          onClick={() => speakJa(v.word, { rate: s.rate, voiceName: s.voice })}
                          title="Nghe từ"
                        >
                          <Volume2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="n3-icon-btn"
                          onClick={() => toggleSave(v)}
                          title={saved ? "Bỏ lưu" : "Lưu Flashcard"}
                          style={saved ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                        >
                          <Bookmark size={14} fill={saved ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Situational Dialogues */}
      {dialogues.length > 0 && (
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ fontSize: "1.18rem", display: "inline-flex", alignItems: "center", gap: 8 }}>
              <MessageCircle size={18} /> Hội thoại tình huống (こんなときどうする？)
            </h2>
            <button
              type="button"
              className={showVi ? "selected" : "chip"}
              onClick={() => setShowVi((v) => !v)}
            >
              <Languages size={15} /> {showVi ? "Ẩn bản dịch" : "Hiện bản dịch"}
            </button>
          </div>
          {dialogues.map((dl, di) => (
            <section key={di} className="jpd-dialogue-card">
              <div>
                <h3 style={{ margin: 0, fontSize: "1.02rem" }}>{dl.title}</h3>
                <small style={{ color: "color-mix(in srgb, var(--foreground) 65%, transparent)" }}>
                  {dl.context}
                </small>
              </div>
              <div className="stack" style={{ gap: "0.45rem" }}>
                {dl.lines.map((ln, li) => (
                  <div key={li} className="jpd-bubble">
                    <div style={{ display: "flex", gap: "0.65rem", minWidth: 0 }}>
                      <span
                        className={`jpd-speaker ${
                          ln.speaker.toUpperCase() === "B" ? "is-b" : ""
                        }`}
                      >
                        {ln.speaker}
                      </span>
                      <div>
                        <div lang="ja" style={{ fontWeight: 600 }}>
                          {ln.jp}
                        </div>
                        {showVi && (
                          <small style={{ color: "color-mix(in srgb, var(--foreground) 68%, transparent)" }}>
                            {ln.vi}
                          </small>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="n3-icon-btn"
                      onClick={() => speakJa(ln.jp, { rate: s.rate, voiceName: s.voice })}
                      title="Nghe câu thoại"
                    >
                      <Volume2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
