"use client";

import React, { useMemo, useState } from "react";
import { Check, Eye, EyeOff, Volume2 } from "lucide-react";
import { GrammarPatternItem, SynonymPairItem } from "./types";
import { checkMeaning } from "./grading";

function speakJapanese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

interface Props {
  subTab: "grammar" | "synonyms";
  grammar75: GrammarPatternItem[];
  synonyms100: SynonymPairItem[];
  masteredGrammarIds: number[];
  onToggleGrammar: (id: number) => void;
}

export function GrammarAndSynonyms({
  subTab,
  grammar75,
  synonyms100,
  masteredGrammarIds,
  onToggleGrammar,
}: Props) {
  const [search, setSearch] = useState("");
  const [hideMeaning, setHideMeaning] = useState(false);
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);

  const [synDrillMode, setSynDrillMode] = useState(false);
  const [synInputs, setSynInputs] = useState<
    Record<number, { syn: string; meaning: string; checked: boolean }>
  >({});

  const filteredGrammar = useMemo(() => {
    let list = grammar75;
    if (onlyUnlearned) {
      list = list.filter((g) => !masteredGrammarIds.includes(g.id));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (g) =>
          g.pattern.toLowerCase().includes(q) ||
          g.meaning.toLowerCase().includes(q) ||
          g.examples.some(
            (ex) =>
              ex.jp.toLowerCase().includes(q) || ex.vi.toLowerCase().includes(q)
          )
      );
    }
    return list;
  }, [grammar75, masteredGrammarIds, onlyUnlearned, search]);

  const filteredSynonyms = useMemo(() => {
    if (!search.trim()) return synonyms100;
    const q = search.trim().toLowerCase();
    return synonyms100.filter(
      (s) =>
        s.word1.toLowerCase().includes(q) ||
        s.word2.toLowerCase().includes(q) ||
        s.hanViet1.toLowerCase().includes(q) ||
        s.hanViet2.toLowerCase().includes(q) ||
        s.meaning.toLowerCase().includes(q)
    );
  }, [synonyms100, search]);

  return (
    <div className="stack">
      {/* Single Slim Toolbar */}
      <section className="panel n3-toolbar">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            subTab === "grammar"
              ? "Tìm cấu trúc ngữ pháp, ý nghĩa, câu mẫu..."
              : "Tìm cặp từ đồng nghĩa, Hán Việt, nghĩa..."
          }
          style={{ maxWidth: 360 }}
        />

        <div className="n3-toolbar-right">
          {subTab === "grammar" ? (
            <>
              <button
                type="button"
                className={(hideMeaning ? "selected" : "chip") + " n3-nowrap-btn"}
                onClick={() => setHideMeaning((v) => !v)}
              >
                {hideMeaning ? <Eye size={15} /> : <EyeOff size={15} />}
                {hideMeaning ? "Hiện nghĩa" : "Che nghĩa"}
              </button>
              <button
                type="button"
                className={
                  (onlyUnlearned ? "selected" : "chip") + " n3-nowrap-btn"
                }
                onClick={() => setOnlyUnlearned((v) => !v)}
              >
                Chưa thuộc ({75 - masteredGrammarIds.length})
              </button>
            </>
          ) : (
            <button
              type="button"
              className={(synDrillMode ? "selected" : "chip") + " n3-nowrap-btn"}
              onClick={() => setSynDrillMode((v) => !v)}
            >
              {synDrillMode ? <Eye size={15} /> : <EyeOff size={15} />}
              {synDrillMode ? "Xem bảng đầy đủ" : "Che & tự gõ"}
            </button>
          )}
        </div>
      </section>

      {subTab === "grammar" ? (
        <div className="n3-grammar-grid">
          {filteredGrammar.map((g) => {
            const done = masteredGrammarIds.includes(g.id);
            return (
              <article key={g.id} className="panel stack">
                <div
                  className="row"
                  style={{ justifyContent: "space-between" }}
                >
                  <div className="row">
                    <span className="n3-badge">#{g.id}</span>
                    <h2 lang="ja" style={{ fontSize: "1.15rem" }}>
                      {g.pattern}
                    </h2>
                  </div>
                  <button
                    type="button"
                    className={(done ? "selected" : "chip") + " n3-nowrap-btn"}
                    style={{
                      minHeight: 32,
                      padding: "0.25rem 0.75rem",
                      fontSize: "0.78rem",
                    }}
                    onClick={() => onToggleGrammar(g.id)}
                  >
                    {done && <Check size={13} />}
                    {done ? "Đã thuộc" : "Thuộc"}
                  </button>
                </div>

                {!hideMeaning && (
                  <b style={{ color: "var(--accent)" }}>{g.meaning}</b>
                )}

                <div className="stack">
                  {g.examples.map((ex, idx) => (
                    <div key={idx} className="example stack">
                      <div
                        className="row"
                        style={{
                          justifyContent: "space-between",
                          flexWrap: "nowrap",
                        }}
                      >
                        <span lang="ja" style={{ fontWeight: 650 }}>
                          {ex.jp}
                        </span>
                        <button
                          type="button"
                          className="n3-icon-btn"
                          onClick={() => speakJapanese(ex.jp)}
                          title="Nghe câu mẫu"
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>
                      {!hideMeaning && ex.vi && <p>→ {ex.vi}</p>}
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="panel" style={{ padding: 0 }}>
          <div className="n3-table-wrap">
            <table className="n3-table">
              <thead>
                <tr>
                  <th style={{ width: 54, textAlign: "center" }}>#</th>
                  <th>Từ gốc</th>
                  <th>Từ đồng nghĩa</th>
                  <th>Nghĩa tiếng Việt</th>
                  <th style={{ width: 64, textAlign: "center" }}>Nghe</th>
                </tr>
              </thead>
              <tbody>
                {filteredSynonyms.map((item) => {
                  const st = synInputs[item.id] || {
                    syn: "",
                    meaning: "",
                    checked: false,
                  };
                  const synOk =
                    st.checked &&
                    st.syn.trim().replace(/\s+/g, "") ===
                      item.word2.trim().replace(/\s+/g, "");
                  const meanOk =
                    st.checked &&
                    checkMeaning(st.meaning, item.meaning) !== "wrong";

                  return (
                    <tr key={item.id}>
                      <td style={{ textAlign: "center", opacity: 0.6 }}>
                        {item.id}
                      </td>
                      <td>
                        <div
                          lang="ja"
                          style={{ fontWeight: 750, fontSize: "1.06rem" }}
                        >
                          {item.word1}
                        </div>
                        {item.hanViet1 && (
                          <div style={{ fontSize: "0.73rem", opacity: 0.65 }}>
                            {item.hanViet1}
                          </div>
                        )}
                      </td>
                      <td>
                        {!synDrillMode ? (
                          <div>
                            <div
                              lang="ja"
                              style={{
                                fontWeight: 750,
                                fontSize: "1.06rem",
                                color: "var(--accent)",
                              }}
                            >
                              ＝ {item.word2}
                            </div>
                            {item.hanViet2 && (
                              <div
                                style={{ fontSize: "0.73rem", opacity: 0.65 }}
                              >
                                {item.hanViet2}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <input
                              type="text"
                              lang="ja"
                              value={st.syn}
                              onChange={(e) =>
                                setSynInputs((p) => ({
                                  ...p,
                                  [item.id]: {
                                    ...st,
                                    syn: e.target.value,
                                    checked: false,
                                  },
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  setSynInputs((p) => ({
                                    ...p,
                                    [item.id]: { ...st, checked: true },
                                  }));
                                }
                              }}
                              placeholder="Gõ từ đồng nghĩa..."
                              className={`n3-cell-input ${
                                !st.checked
                                  ? ""
                                  : synOk
                                    ? "is-ok"
                                    : "is-wrong"
                              }`}
                            />
                            {st.checked && (
                              <div style={{ marginTop: 5 }}>
                                <span
                                  className={
                                    synOk ? "n3-badge-ok" : "n3-badge-err"
                                  }
                                >
                                  <b lang="ja">{item.word2}</b>
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {!synDrillMode ? (
                          <b>{item.meaning}</b>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              gap: 6,
                              alignItems: "flex-start",
                            }}
                          >
                            <div style={{ flex: 1 }}>
                              <input
                                type="text"
                                value={st.meaning}
                                onChange={(e) =>
                                  setSynInputs((p) => ({
                                    ...p,
                                    [item.id]: {
                                      ...st,
                                      meaning: e.target.value,
                                      checked: false,
                                    },
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    setSynInputs((p) => ({
                                      ...p,
                                      [item.id]: { ...st, checked: true },
                                    }));
                                  }
                                }}
                                placeholder="Gõ nghĩa..."
                                className={`n3-cell-input ${
                                  !st.checked
                                    ? ""
                                    : meanOk
                                      ? "is-ok"
                                      : "is-wrong"
                                }`}
                              />
                              {st.checked && (
                                <div style={{ marginTop: 5 }}>
                                  <span
                                    className={
                                      meanOk ? "n3-badge-ok" : "n3-badge-err"
                                    }
                                  >
                                    {item.meaning}
                                  </span>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className="chip n3-nowrap-btn"
                              style={{
                                minHeight: 34,
                                padding: "0.3rem 0.7rem",
                              }}
                              onClick={() =>
                                setSynInputs((p) => ({
                                  ...p,
                                  [item.id]: { ...st, checked: true },
                                }))
                              }
                            >
                              Chấm
                            </button>
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="n3-icon-btn"
                          onClick={() =>
                            speakJapanese(`${item.word1}。${item.word2}`)
                          }
                          title="Nghe 2 từ"
                        >
                          <Volume2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
