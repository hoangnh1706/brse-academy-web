"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  Image as ImageIcon,
  Languages,
  Minus,
  Play,
  Plus,
  Sparkles,
  Volume2,
  WholeWord,
  X,
} from "lucide-react";
import { identity, useStudy } from "../state";
import { Pages } from "./Media";
import {
  clock,
  stripReading,
  useText,
  type Clip,
  type ListeningVocab,
  type TrackTranscript,
} from "./model";

const FONT_STEPS = [90, 100, 115, 130];

type Seg = {
  prefix?: string;
  base: string;
  rt?: string;
};

function parseRubySegments(text: string): Seg[] {
  const parts = text.split(/(\[[^\]]+\])/);
  const segs: Seg[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const piece = parts[i] || "";
    const bracket = parts[i + 1];
    if (!bracket) {
      if (piece) segs.push({ base: piece });
      continue;
    }
    const rt = bracket.slice(1, -1);
    const word =
      piece.match(
        /\d+(?:日間|時間|分|回|年|か月|ヶ月|月|日|時|人|冊|個|枚|本|円|歳)?$|[一-鿿々〆][ぁ-ん一-鿿々〆]*$/,
      )?.[0] || piece;
    const prefix = piece.slice(0, piece.length - word.length);
    segs.push({ prefix, base: word, rt });
  }
  return segs;
}

function renderWithVocab(
  text: string,
  vocab: ListeningVocab[],
  onPick?: (v: ListeningVocab, context: string) => void,
  fullContext = "",
  keyPrefix = "",
): React.ReactNode {
  if (!onPick || !vocab.length || !text) return text;
  const sorted = [...vocab].sort((a, b) => b.jp.length - a.jp.length);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    let matched: ListeningVocab | null = null;
    for (const v of sorted) {
      if (v.jp && text.startsWith(v.jp, cursor)) {
        matched = v;
        break;
      }
    }
    if (matched) {
      const m = matched;
      nodes.push(
        <button
          key={`${keyPrefix}-v-${cursor}`}
          type="button"
          className="ls-vocab-hit"
          onClick={(e) => {
            e.stopPropagation();
            onPick(m, fullContext);
          }}
        >
          {m.jp}
        </button>,
      );
      cursor += m.jp.length;
    } else {
      const start = cursor;
      cursor += 1;
      while (
        cursor < text.length &&
        !sorted.some((v) => v.jp && text.startsWith(v.jp, cursor))
      ) {
        cursor += 1;
      }
      nodes.push(text.slice(start, cursor));
    }
  }
  return nodes;
}

export function RubyText({
  text,
  ruby,
  vocab = [],
  onPickWord,
}: {
  text: string;
  ruby: boolean;
  vocab?: ListeningVocab[];
  onPickWord?: (v: ListeningVocab, context: string) => void;
}) {
  const plain = useMemo(() => stripReading(text), [text]);
  if (!ruby) {
    return <>{renderWithVocab(plain, vocab, onPickWord, plain, "plain")}</>;
  }
  const segs = parseRubySegments(text);
  return (
    <>
      {segs.map((seg, i) => {
        const directMatch =
          onPickWord &&
          vocab.find(
            (v) =>
              v.jp &&
              (seg.base === v.jp ||
                (v.jp.length >= 2 && seg.base.startsWith(v.jp)) ||
                (v.jp.length >= 2 && v.jp.startsWith(seg.base) && seg.rt)),
          );
        const core = seg.rt ? (
          <ruby>
            {seg.base}
            <rt>{seg.rt}</rt>
          </ruby>
        ) : (
          renderWithVocab(seg.base, vocab, onPickWord, plain, `s${i}`)
        );
        return (
          <React.Fragment key={i}>
            {seg.prefix
              ? renderWithVocab(seg.prefix, vocab, onPickWord, plain, `p${i}`)
              : null}
            {seg.rt && directMatch && onPickWord ? (
              <button
                type="button"
                className="ls-vocab-hit"
                onClick={(e) => {
                  e.stopPropagation();
                  onPickWord(directMatch, plain);
                }}
              >
                {core}
              </button>
            ) : (
              core
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}

export function TranscriptView({
  mode,
  transcript,
  clips,
  submitted,
  currentTime,
  onSeek,
}: {
  mode: "book" | "script";
  transcript: TrackTranscript;
  clips: Clip[];
  submitted: boolean;
  currentTime: number;
  onSeek: (seconds: number, play?: boolean) => void;
}) {
  const t = useText();
  const { s, patch, notify } = useStudy();
  const [showScan, setShowScan] = useState(false);
  const [showVi, setShowVi] = useState(mode === "script");
  const [picked, setPicked] = useState<{
    word: ListeningVocab;
    example: string;
  } | null>(null);
  const [fontIdx, setFontIdx] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    try {
      const saved = Number(localStorage.getItem("brse.listen.fontIdx"));
      return saved >= 0 && saved < FONT_STEPS.length ? saved : 1;
    } catch {
      return 1;
    }
  });

  function updateFont(delta: number) {
    const next = Math.max(0, Math.min(FONT_STEPS.length - 1, fontIdx + delta));
    setFontIdx(next);
    try {
      localStorage.setItem("brse.listen.fontIdx", String(next));
    } catch {}
  }

  function speak(word: string) {
    const synth = window.speechSynthesis;
    if (!synth) {
      notify(t("Trình duyệt chưa hỗ trợ đọc.", "音声未対応。", "Speech unavailable."));
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = "ja-JP";
    u.rate = s.rate;
    u.voice =
      synth.getVoices().find((v) => v.name === s.voice) ||
      synth.getVoices().find((v) => /^ja/i.test(v.lang)) ||
      null;
    synth.speak(u);
  }

  function toggleSaveWord(word: ListeningVocab, example: string) {
    const entry = {
      jp: word.jp,
      read: word.read,
      vi: word.vi,
      tag: "N3 · 聴解",
      level: "N3",
      due: 0,
      interval: 0,
      example,
    };
    const exists = s.deck.some((x) => identity(x) === identity(entry));
    patch({
      deck: exists
        ? s.deck.filter((x) => identity(x) !== identity(entry))
        : [entry, ...s.deck],
    });
    notify(
      exists
        ? t("Đã bỏ khỏi Flashcard.", "カードから削除しました。", "Removed from deck.")
        : t("Đã lưu vào Flashcard.", "単語カードに保存しました。", "Saved to flashcards."),
    );
  }

  const canTranslate = mode === "script" || submitted;
  const hasBookText = Boolean(
    transcript.intro || transcript.question || transcript.choices.length,
  );
  const scalePct = FONT_STEPS[fontIdx];

  const activeIdx =
    mode === "script"
      ? transcript.lines.findIndex(
          (ln) =>
            typeof ln.start === "number" &&
            typeof ln.end === "number" &&
            currentTime >= ln.start &&
            currentTime < ln.end,
        )
      : -1;

  useEffect(() => {
    if (activeIdx >= 0) {
      document
        .getElementById("ls-line-" + activeIdx)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIdx]);

  if (showScan) {
    return (
      <>
        <div className="ls-tr-bar">
          <button
            type="button"
            className="ls-tr-btn is-on"
            onClick={() => setShowScan(false)}
          >
            <WholeWord size={15} />
            {t("Chuyển về văn bản", "テキストに戻す", "Structured text")}
          </button>
        </div>
        <Pages clips={clips} />
      </>
    );
  }

  const pickedEntry = picked
    ? {
        jp: picked.word.jp,
        read: picked.word.read,
        vi: picked.word.vi,
        tag: "N3 · 聴解",
        level: "N3",
      }
    : null;
  const isPickedSaved = pickedEntry
    ? s.deck.some((x) => identity(x) === identity(pickedEntry))
    : false;

  return (
    <div className="ls-transcript-wrap">
      <div className="ls-tr-bar">
        <div className="ls-tr-group">
          <button
            type="button"
            className={"ls-tr-btn " + (s.furigana ? "is-on" : "")}
            aria-pressed={s.furigana}
            onClick={() => patch({ furigana: !s.furigana })}
          >
            <WholeWord size={15} />
            Furigana
          </button>
          {canTranslate && (
            <button
              type="button"
              className={"ls-tr-btn " + (showVi ? "is-on" : "")}
              aria-pressed={showVi}
              onClick={() => setShowVi((v) => !v)}
            >
              <Languages size={15} />
              {t("Dịch Việt", "ベトナム語訳", "Vietnamese")}
            </button>
          )}
          <div className="ls-font-ctrl" aria-label={t("Cỡ chữ", "文字サイズ", "Font size")}>
            <button
              type="button"
              className="ls-tr-btn"
              onClick={() => updateFont(-1)}
              disabled={fontIdx === 0}
              aria-label={t("Giảm cỡ chữ", "小さく", "Smaller text")}
            >
              <Minus size={14} />A
            </button>
            <span>{scalePct}%</span>
            <button
              type="button"
              className="ls-tr-btn"
              onClick={() => updateFont(1)}
              disabled={fontIdx === FONT_STEPS.length - 1}
              aria-label={t("Tăng cỡ chữ", "大きく", "Larger text")}
            >
              <Plus size={14} />A
            </button>
          </div>
        </div>
        <button
          type="button"
          className="ls-tr-btn"
          onClick={() => setShowScan(true)}
        >
          <ImageIcon size={15} />
          {t("Ảnh gốc", "原本画像", "Original scan")}
        </button>
      </div>

      {picked && (
        <div className="ls-popover" role="dialog" aria-label={picked.word.jp}>
          <div className="ls-popover-main">
            <div>
              <strong lang="ja">{picked.word.jp}</strong>
              {picked.word.read && (
                <span lang="ja" className="ls-popover-read">
                  {picked.word.read}
                </span>
              )}
              <p>{picked.word.vi}</p>
            </div>
            <button
              type="button"
              className="ls-icon-close"
              onClick={() => setPicked(null)}
              aria-label={t("Đóng", "閉じる", "Close")}
            >
              <X size={15} />
            </button>
          </div>
          <div className="ls-popover-actions">
            <button
              type="button"
              className="ls-tr-btn"
              onClick={() => speak(picked.word.jp)}
            >
              <Volume2 size={14} />
              {t("Nghe", "再生", "Listen")}
            </button>
            <button
              type="button"
              className={"ls-tr-btn " + (isPickedSaved ? "is-on" : "")}
              onClick={() => toggleSaveWord(picked.word, picked.example)}
            >
              <Bookmark
                size={14}
                fill={isPickedSaved ? "currentColor" : "none"}
              />
              {isPickedSaved
                ? t("Đã lưu thẻ", "保存済み", "Saved")
                : t("Lưu Flashcard", "カードに保存", "Save flashcard")}
            </button>
          </div>
        </div>
      )}

      <div
        className="ls-transcript-body"
        style={{ fontSize: `${scalePct}%` }}
      >
        {mode === "book" && transcript.hasIllustration && (
          <div className="ls-illus-block">
            <Pages clips={clips} />
          </div>
        )}

        {mode === "book" && !hasBookText && !transcript.hasIllustration && (
          <Pages clips={clips} />
        )}

        {transcript.intro && (
          <div className="ls-intro-box">
            <p lang="ja" className="ls-jp">
              <RubyText
                text={transcript.intro.jp}
                ruby={s.furigana}
                vocab={transcript.vocab}
                onPickWord={(w, ex) => setPicked({ word: w, example: ex })}
              />
            </p>
            {canTranslate && showVi && transcript.intro.vi && (
              <p className="ls-line-vi">{transcript.intro.vi}</p>
            )}
          </div>
        )}

        {mode === "script" && (
          <div className="ls-lines">
            {transcript.lines.map((line, i) => {
              const hasTime =
                typeof line.start === "number" && typeof line.end === "number";
              const isPlaying =
                hasTime &&
                currentTime >= line.start! &&
                currentTime < line.end!;
              const isEv = submitted && Boolean(line.isEvidence);
              return (
                <div
                  key={i}
                  id={"ls-line-" + i}
                  className={
                    "ls-line" +
                    (isPlaying ? " is-playing" : "") +
                    (isEv ? " is-evidence" : "")
                  }
                  onClick={() => {
                    if (typeof line.start === "number") {
                      onSeek(line.start, true);
                    }
                  }}
                  role={hasTime ? "button" : undefined}
                  tabIndex={hasTime ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (
                      (e.key === "Enter" || e.key === " ") &&
                      typeof line.start === "number"
                    ) {
                      e.preventDefault();
                      onSeek(line.start, true);
                    }
                  }}
                >
                  <div className="ls-line-head">
                    {line.speaker && (
                      <span className="ls-speaker">{line.speaker}</span>
                    )}
                    {hasTime && (
                      <span className="ls-time-chip">
                        <Play size={10} />
                        {clock(line.start!)}
                      </span>
                    )}
                    {isEv && (
                      <span className="ls-evidence-badge">
                        <Sparkles size={11} />
                        {t("Chứa đáp án", "根拠", "Key clue")}
                      </span>
                    )}
                  </div>
                  <p lang="ja" className="ls-jp">
                    <RubyText
                      text={line.jp}
                      ruby={s.furigana}
                      vocab={transcript.vocab}
                      onPickWord={(w, ex) =>
                        setPicked({ word: w, example: ex })
                      }
                    />
                  </p>
                  {showVi && line.vi && (
                    <p className="ls-line-vi">{line.vi}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {(transcript.question || transcript.choices.length > 0) &&
          (mode === "script" || !transcript.hasIllustration || hasBookText) && (
            <div className="ls-q-block">
              {transcript.question && (
                <div className="ls-q-title">
                  <p lang="ja" className="ls-jp">
                    <RubyText
                      text={transcript.question.jp}
                      ruby={s.furigana}
                      vocab={transcript.vocab}
                      onPickWord={(w, ex) =>
                        setPicked({ word: w, example: ex })
                      }
                    />
                  </p>
                  {canTranslate && showVi && transcript.question.vi && (
                    <p className="ls-line-vi">{transcript.question.vi}</p>
                  )}
                </div>
              )}
              {transcript.choices.length > 0 && (
                <ol className="ls-choice-list">
                  {transcript.choices.map((ch) => {
                    const markKey = submitted && ch.isCorrect;
                    return (
                      <li
                        key={ch.label}
                        className={markKey ? "is-correct" : ""}
                      >
                        <span className="ls-choice-num">{ch.label}</span>
                        <div className="ls-choice-body">
                          <div lang="ja" className="ls-jp">
                            <RubyText
                              text={ch.jp}
                              ruby={s.furigana}
                              vocab={transcript.vocab}
                              onPickWord={(w, ex) =>
                                setPicked({ word: w, example: ex })
                              }
                            />
                          </div>
                          {canTranslate && showVi && ch.vi && (
                            <p className="ls-line-vi">{ch.vi}</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}

        {mode === "script" && transcript.vocab.length > 0 && (
          <p className="ls-tr-hint">
            {t(
              "Mẹo: Bấm vào từng câu để nhảy đúng đoạn audio · Bấm vào từ gạch chân để tra nghĩa & lưu Flashcard.",
              "ヒント：文をクリックすると音声が移動します。下線の語をクリックして単語カードに保存できます。",
              "Tip: Click any sentence to jump audio · Click underlined words to look up & save flashcards.",
            )}
          </p>
        )}
      </div>
    </div>
  );
}
