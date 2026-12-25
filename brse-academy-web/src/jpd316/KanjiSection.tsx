"use client";

import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Eye,
  RotateCcw,
  Volume2,
  Zap,
} from "lucide-react";
import { identity, useStudy } from "@/academy/state";
import type { Jpd316Kanji } from "./types";
import { speakJa } from "./tts";

export function KanjiSection({
  day,
  kanji,
  masteredKeys,
  onToggleMastered,
}: {
  day: number;
  kanji: Jpd316Kanji[];
  masteredKeys: string[];
  onToggleMastered: (key: string, forceValue?: boolean) => void;
}) {
  const { s, patch, notify } = useStudy();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "todo" | "done">("all");
  const [mode, setMode] = useState<"grid" | "sprint">("grid");
  const [sprintIdx, setSprintIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const deckIds = useMemo(() => new Set(s.deck.map(identity)), [s.deck]);
  const keyOf = (k: Jpd316Kanji) => `${day}-${k.kanji}`;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kanji.filter((k) => {
      const done = masteredKeys.includes(keyOf(k));
      if (filter === "todo" && done) return false;
      if (filter === "done" && !done) return false;
      if (!q) return true;
      return (
        k.kanji.includes(q) ||
        k.hanViet.toLowerCase().includes(q) ||
        k.on.toLowerCase().includes(q) ||
        k.kun.toLowerCase().includes(q) ||
        k.words.some(
          (w) =>
            w.word.includes(q) ||
            w.read.includes(q) ||
            w.meaning.toLowerCase().includes(q),
        )
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kanji, search, filter, masteredKeys, day]);

  const toCard = (k: Jpd316Kanji) => ({
    jp: k.kanji,
    read: [k.hanViet, k.on ? `音:${k.on}` : "", k.kun ? `訓:${k.kun}` : ""]
      .filter(Boolean)
      .join(" · "),
    vi: k.words
      .slice(0, 3)
      .map((w) => `${w.word} (${w.meaning})`)
      .join("; "),
    tag: `JPD316 · Bài ${day}`,
    level: "N3",
    due: 0,
    interval: 0,
  });

  function toggleSave(k: Jpd316Kanji) {
    const card = toCard(k);
    const id = identity(card);
    const exists = deckIds.has(id);
    patch({
      deck: exists ? s.deck.filter((x) => identity(x) !== id) : [card, ...s.deck],
    });
    notify(exists ? "Đã bỏ khỏi Flashcard." : "Đã lưu Kanji vào Flashcard.");
  }

  function startSprint() {
    setMode("sprint");
    setSprintIdx(0);
    setRevealed(false);
  }

  if (mode === "sprint") {
    const pool = kanji.filter((k) => !masteredKeys.includes(keyOf(k)));
    const activePool = pool.length > 0 ? pool : kanji;
    const cur = activePool[sprintIdx % activePool.length];
    const doneCount = kanji.filter((k) => masteredKeys.includes(keyOf(k))).length;

    return (
      <div className="stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button type="button" className="chip" onClick={() => setMode("grid")}>
            ← Quay lại lưới {kanji.length} Kanji
          </button>
          <span className="n3-badge">
            Đã thuộc: {doneCount}/{kanji.length} · Thẻ {(sprintIdx % activePool.length) + 1}/{activePool.length}
          </span>
        </div>

        <div className="jpd-sprint-card">
          <small className="jpd-eyebrow">
            Active Recall · Bài {day}
          </small>
          <div className="jpd-sprint-glyph" lang="ja">
            {cur.kanji}
          </div>

          {!revealed ? (
            <>
              <p style={{ margin: 0 }}>
                Hãy tự nhẩm <b>Âm Hán Việt</b>, <b>Âm On/Kun</b> và 1 từ ghép trước khi lật thẻ.
              </p>
              <button
                type="button"
                className="cta"
                onClick={() => {
                  setRevealed(true);
                  if (cur.words[0]) speakJa(cur.words[0].word, { rate: s.rate, voiceName: s.voice });
                }}
              >
                <Eye size={16} /> Xem đáp án
              </button>
            </>
          ) : (
            <>
              <span className="jpd-hanviet" style={{ fontSize: "0.9rem" }}>
                {cur.hanViet || "—"}
              </span>
              <div className="row" style={{ justifyContent: "center" }}>
                {cur.on && <span className="n3-badge-muted">音: {cur.on}</span>}
                {cur.kun && <span className="n3-badge-muted">訓: {cur.kun}</span>}
              </div>
              <div className="jpd-word-list" style={{ width: "100%" }}>
                {cur.words.slice(0, 4).map((w, i) => (
                  <button
                    key={i}
                    type="button"
                    className="jpd-word-btn"
                    onClick={() => speakJa(w.word, { rate: s.rate, voiceName: s.voice })}
                  >
                    <span lang="ja">
                      <b>{w.word}</b> {w.read && `（${w.read}）`}
                    </span>
                    <small>{w.meaning}</small>
                  </button>
                ))}
              </div>
              <div className="row" style={{ justifyContent: "center", gap: 10 }}>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    onToggleMastered(keyOf(cur), false);
                    setRevealed(false);
                    setSprintIdx((i) => i + 1);
                  }}
                >
                  <RotateCcw size={15} /> Cần ôn lại
                </button>
                <button
                  type="button"
                  className="cta"
                  onClick={() => {
                    onToggleMastered(keyOf(cur), true);
                    setRevealed(false);
                    setSprintIdx((i) => i + 1);
                  }}
                >
                  <Check size={16} /> Đã nhớ! Tiếp theo
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="panel n3-toolbar">
        <div className="n3-toolbar-left">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm Kanji, Hán Việt, âm đọc, từ ghép..."
            style={{ maxWidth: 280 }}
          />
          <button
            type="button"
            className={filter === "all" ? "selected" : "chip"}
            onClick={() => setFilter("all")}
          >
            Tất cả ({kanji.length})
          </button>
          <button
            type="button"
            className={filter === "todo" ? "selected" : "chip"}
            onClick={() => setFilter("todo")}
          >
            Chưa thuộc ({kanji.filter((k) => !masteredKeys.includes(keyOf(k))).length})
          </button>
        </div>
        <button type="button" className="cta n3-nowrap-btn" onClick={startSprint}>
          <Zap size={15} /> Kanji Sprint
        </button>
      </div>

      <div className="jpd-kanji-grid">
        {filtered.map((k) => {
          const mastered = masteredKeys.includes(keyOf(k));
          const saved = deckIds.has(identity(toCard(k)));
          return (
            <article
              key={k.id}
              className={`jpd-kanji-card ${mastered ? "is-mastered" : ""}`}
            >
              <div className="jpd-kanji-top">
                <div className="jpd-glyph" lang="ja">
                  {k.kanji}
                </div>
                <div className="jpd-kanji-meta">
                  <span className="jpd-hanviet">{k.hanViet || "KANJI"}</span>
                  <div className="jpd-readings">
                    {k.on && <span>音: {k.on}</span>}
                    {k.kun && <span>訓: {k.kun}</span>}
                  </div>
                </div>
              </div>

              <div className="jpd-word-list">
                {k.words.slice(0, 5).map((w, i) => (
                  <button
                    key={i}
                    type="button"
                    className="jpd-word-btn"
                    onClick={() => speakJa(w.word, { rate: s.rate, voiceName: s.voice })}
                    title="Bấm để nghe phát âm"
                  >
                    <span lang="ja">
                      <b>{w.word}</b>
                      {w.read ? ` (${w.read})` : ""}
                    </span>
                    <small>{w.meaning}</small>
                  </button>
                ))}
              </div>

              <div className="jpd-kanji-foot">
                <button
                  type="button"
                  className="n3-icon-btn"
                  onClick={() =>
                    speakJa(k.words[0]?.word || k.kanji, {
                      rate: s.rate,
                      voiceName: s.voice,
                    })
                  }
                  title="Nghe từ mẫu"
                >
                  <Volume2 size={14} />
                </button>
                <button
                  type="button"
                  className="n3-icon-btn"
                  onClick={() => toggleSave(k)}
                  title={saved ? "Bỏ lưu Flashcard" : "Lưu vào Flashcard"}
                  style={saved ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                >
                  <Bookmark size={14} fill={saved ? "currentColor" : "none"} />
                </button>
                <button
                  type="button"
                  className={`jpd-ok-btn ${mastered ? "is-on" : ""}`}
                  onClick={() => onToggleMastered(keyOf(k))}
                >
                  <Check size={13} />
                  {mastered ? "Đã thuộc" : "Đánh dấu thuộc"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
