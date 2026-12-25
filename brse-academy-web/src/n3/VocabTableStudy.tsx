"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Volume2,
  X,
} from "lucide-react";
import { VocabTableItem } from "./types";
import {
  checkHanViet,
  checkHiragana,
  checkMeaning,
  FieldCheckStatus,
  liveRomajiToHiragana,
} from "./grading";

export type VocabSourceKey = "kanji282" | "vocab540" | "all" | "starred";

interface RowInputState {
  hira: string;
  hanViet: string;
  meaning: string;
  checked: boolean;
  revealed: boolean;
  hiraStatus: FieldCheckStatus;
  hvStatus: FieldCheckStatus;
  meaningStatus: FieldCheckStatus;
}

const EMPTY_ROW: RowInputState = {
  hira: "",
  hanViet: "",
  meaning: "",
  checked: false,
  revealed: false,
  hiraStatus: "idle",
  hvStatus: "idle",
  meaningStatus: "idle",
};

function speakJapanese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.split("/")[0].trim();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ja-JP";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

interface Props {
  source: VocabSourceKey;
  kanji282: VocabTableItem[];
  vocab540: VocabTableItem[];
  masteredKeys: string[];
  starredKeys: string[];
  onToggleMastered: (key: string, mastered: boolean) => void;
  onToggleStar: (key: string) => void;
}

export function VocabTableStudy({
  source,
  kanji282,
  vocab540,
  masteredKeys,
  starredKeys,
  onToggleMastered,
  onToggleStar,
}: Props) {
  // Hierarchical 2-step view: "lessons" (pick Bài 1..N) -> "table" (distraction-free typing table)
  const [view, setView] = useState<"lessons" | "table">(
    source === "starred" ? "table" : "lessons"
  );
  const [pageSize, setPageSize] = useState<number>(20);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [freqFilter, setFreqFilter] = useState<number>(0);
  const [hideMastered, setHideMastered] = useState(false);
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [wrongFilterKeys, setWrongFilterKeys] = useState<string[]>([]);
  const [autoRomaji, setAutoRomaji] = useState(true);
  const [studyPreviewAll, setStudyPreviewAll] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [rows, setRows] = useState<Record<string, RowInputState>>({});

  // Popovers inside focused table view
  const [openPop, setOpenPop] = useState<"jump" | "settings" | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPop) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpenPop(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openPop]);

  const allItems = useMemo(() => {
    const kList = kanji282.map((x) => ({ ...x, key: `k-${x.id}` }));
    const vList = vocab540.map((x) => ({ ...x, key: `v-${x.id}` }));
    if (source === "kanji282") return kList;
    if (source === "vocab540") return vList;
    if (source === "starred") {
      return [...kList, ...vList].filter((x) => starredKeys.includes(x.key));
    }
    return [...kList, ...vList];
  }, [kanji282, vocab540, source, starredKeys]);

  const filteredItems = useMemo(() => {
    let list = allItems;
    if (onlyWrongMode && wrongFilterKeys.length > 0) {
      return list.filter((x) => wrongFilterKeys.includes(x.key));
    }
    if (freqFilter > 0) {
      list = list.filter((x) => x.freq >= freqFilter);
    }
    if (hideMastered) {
      list = list.filter((x) => !masteredKeys.includes(x.key));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (x) =>
          x.kanji.toLowerCase().includes(q) ||
          x.hira.toLowerCase().includes(q) ||
          x.hanViet.toLowerCase().includes(q) ||
          x.meaning.toLowerCase().includes(q)
      );
    }
    if (shuffleSeed > 0) {
      const arr = [...list];
      let seed = shuffleSeed;
      for (let i = arr.length - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        const j = seed % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    return list;
  }, [
    allItems,
    freqFilter,
    hideMastered,
    masteredKeys,
    search,
    shuffleSeed,
    onlyWrongMode,
    wrongFilterKeys,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(pageIndex, totalPages - 1);

  const currentItems = useMemo(() => {
    if (onlyWrongMode) return filteredItems;
    const start = safePage * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize, onlyWrongMode]);

  function getRow(key: string): RowInputState {
    return rows[key] || EMPTY_ROW;
  }

  function updateField(
    item: VocabTableItem & { key: string },
    field: "hira" | "hanViet" | "meaning",
    rawVal: string
  ) {
    const prev = getRow(item.key);
    const val =
      field === "hira" && autoRomaji
        ? liveRomajiToHiragana(rawVal, false)
        : rawVal;
    setRows((r) => ({
      ...r,
      [item.key]: {
        ...prev,
        [field]: val,
        checked: false,
      },
    }));
  }

  function gradeSingleItem(
    item: VocabTableItem & { key: string },
    cur: RowInputState
  ): RowInputState {
    const finalHira = autoRomaji
      ? liveRomajiToHiragana(cur.hira, true)
      : cur.hira;
    const hiraStatus = checkHiragana(finalHira, item.hira);
    const hvStatus = checkHanViet(cur.hanViet, item.hanViet);
    const meaningStatus = checkMeaning(cur.meaning, item.meaning);

    const allRight =
      hiraStatus === "correct" &&
      (hvStatus === "correct" || hvStatus === "almost") &&
      (meaningStatus === "correct" || meaningStatus === "almost");

    if (allRight) {
      onToggleMastered(item.key, true);
    }

    return {
      ...cur,
      hira: finalHira,
      checked: true,
      hiraStatus,
      hvStatus,
      meaningStatus,
    };
  }

  function handleCheckRow(item: VocabTableItem & { key: string }) {
    const cur = getRow(item.key);
    const graded = gradeSingleItem(item, cur);
    setRows((r) => ({ ...r, [item.key]: graded }));
  }

  function handleCheckAllVisible() {
    setStudyPreviewAll(false);
    setRows((prev) => {
      const next = { ...prev };
      for (const item of currentItems) {
        next[item.key] = gradeSingleItem(item, prev[item.key] || EMPTY_ROW);
      }
      return next;
    });
  }

  function handleResetVisible() {
    setOnlyWrongMode(false);
    setRows((prev) => {
      const next = { ...prev };
      for (const item of currentItems) {
        delete next[item.key];
      }
      return next;
    });
  }

  function handleRetryWrong() {
    const wrongKeys: string[] = [];
    for (const item of currentItems) {
      const st = rows[item.key];
      const ok =
        st?.checked &&
        st.hiraStatus === "correct" &&
        (st.hvStatus === "correct" || st.hvStatus === "almost") &&
        (st.meaningStatus === "correct" || st.meaningStatus === "almost");
      if (!ok) {
        wrongKeys.push(item.key);
      }
    }
    if (wrongKeys.length === 0) return;
    setWrongFilterKeys(wrongKeys);
    setOnlyWrongMode(true);
    setStudyPreviewAll(false);
    setRows((prev) => {
      const next = { ...prev };
      for (const k of wrongKeys) {
        delete next[k];
      }
      return next;
    });
  }

  const pageStats = useMemo(() => {
    let checked = 0;
    let perfect = 0;
    for (const item of currentItems) {
      const st = rows[item.key];
      if (st?.checked) {
        checked++;
        if (
          st.hiraStatus === "correct" &&
          (st.hvStatus === "correct" || st.hvStatus === "almost") &&
          (st.meaningStatus === "correct" || st.meaningStatus === "almost")
        ) {
          perfect++;
        }
      }
    }
    return { checked, perfect, total: currentItems.length };
  }, [currentItems, rows]);

  const inputStateClass = (
    status: FieldCheckStatus,
    checked: boolean,
    extra = ""
  ) => {
    const base = `n3-cell-input ${extra}`.trim();
    if (!checked || status === "idle") return base;
    if (status === "correct") return `${base} is-ok`;
    if (status === "almost") return `${base} is-almost`;
    return `${base} is-wrong`;
  };

  // LEVEL 1: Clean Lesson Picker Grid (unless user typed a search query)
  if (view === "lessons" && !search.trim()) {
    return (
      <div className="stack">
        <div
          className="row"
          style={{ justifyContent: "space-between", gap: "0.75rem" }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nhanh Kanji, Hira, Âm Hán hoặc nghĩa..."
            style={{ maxWidth: 380 }}
          />
          <div className="row">
            <select
              style={{ width: "auto" }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPageIndex(0);
              }}
            >
              <option value={15}>Chia 15 từ / bài</option>
              <option value={20}>Chia 20 từ / bài</option>
              <option value={30}>Chia 30 từ / bài</option>
              <option value={50}>Chia 50 từ / bài</option>
            </select>
          </div>
        </div>

        <div className="n3-lesson-grid">
          {Array.from({ length: totalPages }, (_, idx) => {
            const slice = filteredItems.slice(
              idx * pageSize,
              (idx + 1) * pageSize
            );
            const from = idx * pageSize + 1;
            const to = idx * pageSize + slice.length;
            const masteredInSlice = slice.filter((x) =>
              masteredKeys.includes(x.key)
            ).length;
            const previewWords = slice
              .slice(0, 4)
              .map((x) => x.kanji)
              .join(" · ");
            const allDone =
              slice.length > 0 && masteredInSlice === slice.length;

            return (
              <button
                key={idx}
                type="button"
                className={`n3-lesson-card ${allDone ? "is-done" : ""}`}
                onClick={() => {
                  setPageIndex(idx);
                  setOnlyWrongMode(false);
                  setView("table");
                }}
              >
                <div className="n3-lesson-top">
                  <strong>Bài {idx + 1}</strong>
                  <span
                    className={
                      allDone
                        ? "n3-badge-ok"
                        : masteredInSlice > 0
                          ? "n3-badge"
                          : "n3-badge-muted"
                    }
                  >
                    {masteredInSlice}/{slice.length} thuộc
                  </span>
                </div>
                <small>
                  Từ {from} – {to}
                </small>
                <div
                  lang="ja"
                  style={{
                    fontSize: "0.86rem",
                    opacity: 0.82,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    width: "100%",
                  }}
                >
                  {previewWords}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // LEVEL 2: Distraction-Free Focused Table Workspace (1 Slim Toolbar + Table!)
  return (
    <div className="stack" ref={popRef}>
      <section className="panel n3-toolbar">
        <div className="n3-toolbar-left">
          {source !== "starred" && (
            <button
              type="button"
              className="chip n3-nowrap-btn"
              onClick={() => {
                setSearch("");
                setOnlyWrongMode(false);
                setView("lessons");
              }}
            >
              <ArrowLeft size={15} /> Chọn bài
            </button>
          )}

          {/* Clickable Lesson Title -> Roll-out Jump List */}
          {!onlyWrongMode && !search.trim() && totalPages > 1 ? (
            <div className="n3-pop-wrap">
              <button
                type="button"
                className="selected n3-nowrap-btn"
                onClick={() =>
                  setOpenPop((p) => (p === "jump" ? null : "jump"))
                }
              >
                Bài {safePage + 1}/{totalPages}
                <ChevronDown size={15} />
              </button>

              {openPop === "jump" && (
                <div className="n3-popover align-left">
                  <div className="n3-jump-list">
                    {Array.from({ length: totalPages }, (_, idx) => {
                      const slice = filteredItems.slice(
                        idx * pageSize,
                        (idx + 1) * pageSize
                      );
                      const m = slice.filter((x) =>
                        masteredKeys.includes(x.key)
                      ).length;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`n3-jump-item ${
                            safePage === idx ? "is-current" : ""
                          }`}
                          onClick={() => {
                            setPageIndex(idx);
                            setOpenPop(null);
                          }}
                        >
                          <span>Bài {idx + 1}</span>
                          <span style={{ opacity: 0.72, fontSize: "0.74rem" }}>
                            {m}/{slice.length}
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
              {onlyWrongMode
                ? `Ôn ${currentItems.length} từ sai`
                : `${currentItems.length} từ`}
            </span>
          )}

          {pageStats.checked > 0 && (
            <span className="n3-badge-ok">
              Đúng {pageStats.perfect}/{pageStats.total}
            </span>
          )}
        </div>

        <div className="n3-toolbar-right">
          <button
            type="button"
            className={
              (studyPreviewAll ? "selected" : "chip") + " n3-nowrap-btn"
            }
            onClick={() => setStudyPreviewAll((v) => !v)}
          >
            {studyPreviewAll ? <EyeOff size={15} /> : <Eye size={15} />}
            {studyPreviewAll ? "Ẩn để tự gõ" : "Xem đáp án"}
          </button>

          {/* Secondary Settings tucked cleanly into 1 Popover */}
          <div className="n3-pop-wrap">
            <button
              type="button"
              className="chip n3-nowrap-btn"
              onClick={() =>
                setOpenPop((p) => (p === "settings" ? null : "settings"))
              }
            >
              <SlidersHorizontal size={15} /> Tùy chọn
            </button>

            {openPop === "settings" && (
              <div className="n3-popover stack">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Lọc từ trong danh sách..."
                />
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.86rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={autoRomaji}
                    onChange={(e) => setAutoRomaji(e.target.checked)}
                  />
                  Tự đổi Romaji → Hiragana
                </label>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.86rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={shuffleSeed > 0}
                    onChange={() =>
                      setShuffleSeed((s) =>
                        s === 0 ? Date.now() % 100000 : 0
                      )
                    }
                  />
                  Xáo trộn vị trí từ
                </label>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.86rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={hideMastered}
                    onChange={(e) => setHideMastered(e.target.checked)}
                  />
                  Ẩn từ đã thuộc ({masteredKeys.length})
                </label>
                <select
                  value={freqFilter}
                  onChange={(e) => setFreqFilter(Number(e.target.value))}
                >
                  <option value={0}>Mọi tần suất thi (XH)</option>
                  <option value={4}>XH ≥ 4 lần</option>
                  <option value={3}>XH ≥ 3 lần</option>
                  <option value={2}>XH ≥ 2 lần</option>
                </select>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    handleResetVisible();
                    setOpenPop(null);
                  }}
                >
                  <RotateCcw size={14} /> Xóa làm lại bài này
                </button>
              </div>
            )}
          </div>

          {pageStats.checked > 0 && pageStats.perfect < pageStats.total && (
            <button
              type="button"
              className="selected n3-nowrap-btn"
              onClick={handleRetryWrong}
            >
              <RotateCcw size={15} /> Gõ lại{" "}
              {pageStats.total - pageStats.perfect} từ sai
            </button>
          )}

          <button
            type="button"
            className="cta n3-nowrap-btn"
            onClick={handleCheckAllVisible}
          >
            <Check size={16} /> Chấm bảng
          </button>
        </div>
      </section>

      {/* Main Recall Table */}
      <section className="panel" style={{ padding: 0 }}>
        <div className="n3-table-wrap">
          <table className="n3-table">
            <thead>
              <tr>
                <th style={{ width: 54, textAlign: "center" }}>#</th>
                <th style={{ width: 175 }}>Kanji / Từ vựng</th>
                <th>1. Hiragana</th>
                <th>2. Âm Hán</th>
                <th>3. Nghĩa</th>
                <th style={{ width: 112, textAlign: "center" }}>Kiểm tra</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: "center", padding: "2.8rem 1rem" }}
                  >
                    <p>Không có từ vựng nào trong mục này.</p>
                  </td>
                </tr>
              ) : (
                currentItems.map((item, idx) => {
                  const st = getRow(item.key);
                  const showAns = studyPreviewAll || st.revealed || st.checked;
                  const isStarred = starredKeys.includes(item.key);
                  const pureKana = !item.hanViet.trim();
                  const rowDone =
                    st.checked &&
                    st.hiraStatus === "correct" &&
                    (st.hvStatus === "correct" || st.hvStatus === "almost") &&
                    (st.meaningStatus === "correct" ||
                      st.meaningStatus === "almost");

                  return (
                    <tr
                      key={item.key}
                      className={rowDone ? "n3-row-done" : undefined}
                    >
                      <td style={{ textAlign: "center" }}>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <span style={{ fontSize: "0.76rem", opacity: 0.6 }}>
                            {onlyWrongMode || search.trim()
                              ? idx + 1
                              : safePage * pageSize + idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleStar(item.key)}
                            style={{
                              color: isStarred
                                ? "#d97706"
                                : "color-mix(in srgb, var(--foreground) 26%, transparent)",
                              cursor: "pointer",
                            }}
                            title="Gắn sao để ôn riêng"
                          >
                            <Star
                              size={14}
                              fill={isStarred ? "currentColor" : "none"}
                            />
                          </button>
                        </div>
                      </td>

                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 6,
                          }}
                        >
                          <div>
                            <div
                              lang="ja"
                              style={{
                                fontSize: "1.28rem",
                                fontWeight: 760,
                                lineHeight: 1.3,
                              }}
                            >
                              {item.kanji}
                            </div>
                            {item.freq > 1 && (
                              <span
                                style={{
                                  fontSize: "0.7rem",
                                  opacity: 0.55,
                                  fontWeight: 600,
                                }}
                              >
                                Thi {item.freq} lần
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => speakJapanese(item.kanji)}
                            title="Nghe phát âm"
                          >
                            <Volume2 size={14} />
                          </button>
                        </div>
                      </td>

                      {/* Column 1: Hiragana */}
                      <td>
                        {studyPreviewAll ? (
                          <div
                            lang="ja"
                            style={{
                              padding: "0.5rem 0.75rem",
                              borderRadius: 11,
                              background: "var(--wash)",
                              fontWeight: 700,
                            }}
                          >
                            {item.hira}
                          </div>
                        ) : (
                          <div>
                            <input
                              type="text"
                              lang="ja"
                              value={st.hira}
                              onChange={(e) =>
                                updateField(item, "hira", e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCheckRow(item);
                              }}
                              placeholder={
                                autoRomaji ? "Gõ romaji / hira..." : "Hiragana..."
                              }
                              className={inputStateClass(
                                st.hiraStatus,
                                st.checked
                              )}
                            />
                            {showAns && (
                              <div style={{ marginTop: 5 }}>
                                {st.checked && st.hiraStatus === "correct" ? (
                                  <span className="n3-badge-ok">
                                    <Check size={12} /> {item.hira}
                                  </span>
                                ) : (
                                  <span className="n3-badge-err">
                                    {st.checked && <X size={12} />}
                                    <b lang="ja">{item.hira}</b>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Column 2: Hán Việt */}
                      <td>
                        {pureKana ? (
                          <div
                            style={{
                              padding: "0.54rem 0.75rem",
                              borderRadius: 11,
                              border: "1px dashed var(--border)",
                              fontSize: "0.78rem",
                              opacity: 0.5,
                            }}
                          >
                            — Thuần Nhật —
                          </div>
                        ) : studyPreviewAll ? (
                          <div
                            style={{
                              padding: "0.5rem 0.75rem",
                              borderRadius: 11,
                              background: "var(--background)",
                              fontWeight: 700,
                              fontSize: "0.86rem",
                            }}
                          >
                            {item.hanViet}
                          </div>
                        ) : (
                          <div>
                            <input
                              type="text"
                              value={st.hanViet}
                              onChange={(e) =>
                                updateField(item, "hanViet", e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCheckRow(item);
                              }}
                              placeholder="Âm Hán Việt..."
                              className={inputStateClass(
                                st.hvStatus,
                                st.checked,
                                "n3-hv-input"
                              )}
                            />
                            {showAns && (
                              <div style={{ marginTop: 5 }}>
                                {st.checked && st.hvStatus === "correct" ? (
                                  <span className="n3-badge-ok">
                                    <Check size={12} /> {item.hanViet}
                                  </span>
                                ) : st.checked && st.hvStatus === "almost" ? (
                                  <span className="n3-badge-muted">
                                    <AlertCircle size={12} />{" "}
                                    <b>{item.hanViet}</b>
                                  </span>
                                ) : (
                                  <span className="n3-badge-err">
                                    {st.checked && <X size={12} />}
                                    <b>{item.hanViet}</b>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Column 3: Nghĩa */}
                      <td>
                        {studyPreviewAll ? (
                          <div
                            style={{
                              padding: "0.5rem 0.75rem",
                              borderRadius: 11,
                              background: "var(--background)",
                              fontWeight: 650,
                              fontSize: "0.88rem",
                            }}
                          >
                            {item.meaning}
                          </div>
                        ) : (
                          <div>
                            <input
                              type="text"
                              value={st.meaning}
                              onChange={(e) =>
                                updateField(item, "meaning", e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCheckRow(item);
                              }}
                              placeholder="Nghĩa tiếng Việt..."
                              className={inputStateClass(
                                st.meaningStatus,
                                st.checked
                              )}
                            />
                            {showAns && (
                              <div style={{ marginTop: 5 }}>
                                {st.checked &&
                                st.meaningStatus === "correct" ? (
                                  <span className="n3-badge-ok">
                                    <Check size={12} /> {item.meaning}
                                  </span>
                                ) : st.checked &&
                                  st.meaningStatus === "almost" ? (
                                  <span className="n3-badge-muted">
                                    <AlertCircle size={12} />{" "}
                                    <b>{item.meaning}</b>
                                  </span>
                                ) : (
                                  <span className="n3-badge-err">
                                    {st.checked && <X size={12} />}
                                    <b>{item.meaning}</b>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Row Action (nowrap!) */}
                      <td style={{ textAlign: "center" }}>
                        {!studyPreviewAll && (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 5,
                            }}
                          >
                            <button
                              type="button"
                              className="chip n3-nowrap-btn"
                              style={{
                                minHeight: 32,
                                padding: "0.28rem 0.7rem",
                                fontSize: "0.8rem",
                              }}
                              onClick={() => handleCheckRow(item)}
                            >
                              Chấm
                            </button>
                            <button
                              type="button"
                              className="n3-icon-btn"
                              onClick={() =>
                                setRows((r) => ({
                                  ...r,
                                  [item.key]: {
                                    ...st,
                                    revealed: !st.revealed,
                                  },
                                }))
                              }
                              title={
                                st.revealed ? "Ẩn đáp án" : "Xem đáp án dòng này"
                              }
                            >
                              {st.revealed ? (
                                <EyeOff size={14} />
                              ) : (
                                <Eye size={14} />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
