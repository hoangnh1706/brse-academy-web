"use client";

import explanations from "./explanations";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpenText,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  NotebookPen,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { identity, useStudy } from "../state";
import {
  clock,
  groupKey,
  isRight,
  stripReading,
  trackFields,
  units,
  useText,
  type ListeningVocab,
  type Recordings,
  type TrackTranscript,
} from "./model";

type Props = {
  l: Recordings[number];
  list: Recordings;
  change: (id: string) => void;
  resetPanel: () => void;
  transcript: TrackTranscript | null;
  onJumpToAudio: (sec: number) => void;
  onOpenTranscript: () => void;
  activeTab: string;
};

export function Worksheet({
  l,
  list,
  change,
  resetPanel,
  transcript,
  onJumpToAudio,
  onOpenTranscript,
  activeTab,
}: Props) {
  const t = useText(),
    { s, patch, complete, notify } = useStudy();
  const account = useAuthStore((a) => a.user?.id);
  const [confirm, setConfirm] = useState("");
  const [quickPeek, setQuickPeek] = useState(false);
  const [panelTab, setPanelTab] = useState<"vocab" | "notes">("vocab");

  const noteKey = `brse.listen.note.${account || "anon"}.${l.id}`;
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    setQuickPeek(false);
    try {
      setNoteText(localStorage.getItem(noteKey) || "");
    } catch {
      setNoteText("");
    }
  }, [noteKey]);

  function saveNote(val: string) {
    setNoteText(val);
    try {
      if (val.trim()) localStorage.setItem(noteKey, val);
      else localStorage.removeItem(noteKey);
    } catch {}
  }

  const key = groupKey(l),
    exam = l.cd === 2,
    session = s.listening[key] || { responses: {}, submitted: false };
  const { responses, submitted } = session;
  const whole = exam ? list.flatMap(trackFields) : trackFields(l);
  const rows = trackFields(l);
  const answered = whole.filter((x) => responses[x.id]?.trim()).length;
  const score = whole.filter((x) => isRight(responses[x.id], x.answer)).length;
  const next = list[list.indexOf(l) + 1];

  function update(values: Record<string, string>, done = false) {
    patch({
      listening: {
        ...s.listening,
        [key]: { responses: values, submitted: done },
      },
    });
    setConfirm("");
  }

  function submit() {
    if (answered < whole.length && confirm !== key) {
      setConfirm(key);
      return;
    }
    update(responses, true);
    const name =
      "listen · " + units[l.unit - 1][1] + (exam ? "" : " · " + l.track);
    if (!s.done.includes(name)) complete(name, score, whole.length);
  }

  function speak(word: string) {
    const synth = window.speechSynthesis;
    if (!synth) return;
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

  const vocabList: ListeningVocab[] = transcript?.vocab || [];
  const deckIds = new Set(s.deck.map(identity));
  const toEntry = (v: ListeningVocab) => ({
    jp: v.jp,
    read: v.read,
    vi: v.vi,
    tag: "N3 · 聴解",
    level: "N3",
    due: 0,
    interval: 0,
    example: transcript?.lines
      .map((ln) => stripReading(ln.jp))
      .find((txt) => txt.includes(v.jp)),
  });

  function toggleVocab(v: ListeningVocab) {
    const entry = toEntry(v);
    const exists = deckIds.has(identity(entry));
    patch({
      deck: exists
        ? s.deck.filter((x) => identity(x) !== identity(entry))
        : [entry, ...s.deck],
    });
    notify(
      exists
        ? t("Đã bỏ khỏi Flashcard.", "カードから削除しました。", "Removed from deck.")
        : t("Đã lưu vào Flashcard.", "カードに保存しました。", "Saved to flashcards."),
    );
  }

  function saveAllVocab() {
    const fresh = vocabList.map(toEntry).filter((e) => !deckIds.has(identity(e)));
    if (!fresh.length) {
      notify(t("Tất cả từ đã có trong Flashcard.", "すべて保存済みです。", "All words already saved."));
      return;
    }
    patch({ deck: [...fresh, ...s.deck] });
    notify(
      t(
        `Đã lưu ${fresh.length} từ vào Flashcard.`,
        `${fresh.length}語を保存しました。`,
        `Saved ${fresh.length} words to flashcards.`,
      ),
    );
  }

  const fallbackNote = exam && submitted ? explanations[l.track] : null;
  const explain = submitted ? transcript?.explanation : null;
  const hasExplain = Boolean(
    submitted && (explain?.summary || explain?.cue || fallbackNote),
  );
  const evidenceLine = transcript?.lines.find(
    (ln) => ln.isEvidence && typeof ln.start === "number",
  );
  const singleChoiceSelected =
    rows.length === 1 && rows[0].options ? responses[rows[0].id] || "" : "";

  const scoreTone =
    whole.length > 0 && score === whole.length
      ? "is-pass"
      : score > 0
        ? "is-partial"
        : "is-fail";

  const task = l.task;
  const hint = !task
    ? t(
        "Nghe bản thu rồi chuyển sang bài tiếp theo.",
        "音声を聞いて次に進みましょう。",
        "Listen and move on to the next track.",
      )
    : l.id === "1-26"
      ? t(
          "Ghi dạng bạn nghe được, sau đó ghi dạng đầy đủ. Ngăn cách hai phần bằng dấu 、",
          "聞こえた形と元の形を「、」で区切って書いてください。",
          "Write the spoken form, then the full form, separated by 、.",
        )
      : task.size
        ? t(
            "Đánh dấu ○ hoặc × cho từng lời đáp trong mỗi tình huống.",
            "各応答に○か×を付けてください。",
            "Mark each response with ○ or ×.",
          )
        : task.dictation
          ? t(
              "Điền cụm từ và chọn động từ tương ứng.",
              "表現を書き、動詞を選んでください。",
              "Write the expression and choose the matching verb.",
            )
          : !task.options
            ? t(
                "Điền từ bằng kana hoặc kanji. Nếu có hai phần, ngăn cách bằng dấu 、.",
                "空欄の語を書いてください。二つある場合は「、」で区切ります。",
                "Type the missing Japanese words. Separate two parts with 、.",
              )
            : t(
                "Nghe và chọn đáp án phù hợp.",
                "音声を聞いて、答えを選んでください。",
                "Listen and select your answer.",
              );

  return (
    <aside className="ls-side">
      {/* Answer Sheet */}
      <section className="rd-paper ls-form">
        <div className="rd-head">
          <h2>
            <ClipboardCheck size={21} />
            {t("Phiếu trả lời", "解答用紙", "Answer sheet")}
          </h2>
          {whole.length > 0 && (
            <b
              className={
                submitted
                  ? scoreTone === "is-pass"
                    ? "ls-ok"
                    : scoreTone === "is-fail"
                      ? "ls-err-text"
                      : "ls-warn-text"
                  : ""
              }
            >
              {submitted ? score : answered}/{whole.length}
            </b>
          )}
        </div>

        {submitted ? (
          <div className={"ls-score " + scoreTone} role="status">
            {scoreTone === "is-pass" ? (
              <CheckCircle2 size={17} />
            ) : scoreTone === "is-partial" ? (
              <AlertTriangle size={17} />
            ) : (
              <XCircle size={17} />
            )}
            <span>
              {t("Kết quả", "結果", "Score")} · {score}/{whole.length}{" "}
              {t("đúng", "正解", "correct")}
            </span>
          </div>
        ) : (
          <p>{hint}</p>
        )}

        {rows.map(({ answer, id, label, options }) => {
          const current = responses[id] || "",
            right = isRight(current, answer);
          return (
            <div
              key={id}
              className={
                "ls-row " + (submitted ? (right ? "is-right" : "is-wrong") : "")
              }
              role="group"
              aria-label={t("Câu ", "問題 ", "Question ") + (l.q || label)}
            >
              <b>{l.q || label}</b>
              <div className="ls-fields">
                {options ? (
                  options.split("").map((v) => (
                    <button
                      key={v}
                      className={
                        "ls-option " +
                        (submitted && v === answer ? "is-key" : "")
                      }
                      aria-pressed={current === v}
                      disabled={submitted}
                      onClick={() => update({ ...responses, [id]: v })}
                    >
                      {v}
                    </button>
                  ))
                ) : (
                  <input
                    aria-label={
                      t("Điền từ ", "書き取り ", "Dictation ") + label
                    }
                    lang="ja"
                    placeholder="…"
                    value={current}
                    disabled={submitted}
                    onChange={(e) =>
                      update({ ...responses, [id]: e.target.value })
                    }
                  />
                )}
                {submitted && (
                  <span className="ls-feedback">
                    {right
                      ? "✓ " + t("Chính xác", "正解", "Correct")
                      : "✕ " + t("Đáp án", "正解", "Answer") + " · " + answer}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Quick actions for transcript / jump to evidence */}
        {(!exam || submitted) && l.script.length > 0 && (
          <div className="ls-quick-actions">
            {activeTab !== "script" && (
              <button
                type="button"
                className="ls-quick-btn"
                onClick={onOpenTranscript}
              >
                <FileText size={14} />
                {t("Xem lời thoại", "スクリプト", "Open transcript")}
              </button>
            )}
            {transcript && transcript.lines.length > 0 && (
              <button
                type="button"
                className={"ls-quick-btn " + (quickPeek ? "is-on" : "")}
                onClick={() => setQuickPeek((v) => !v)}
              >
                <BookOpenText size={14} />
                {quickPeek
                  ? t("Ẩn tóm tắt thoại", "閉じる", "Hide snippet")
                  : t("Lời thoại nhanh", "クイック表示", "Quick peek")}
              </button>
            )}
            {submitted && evidenceLine && (
              <button
                type="button"
                className="ls-quick-btn is-accent"
                onClick={() => {
                  onOpenTranscript();
                  onJumpToAudio(evidenceLine.start!);
                }}
              >
                <Play size={13} />
                {t("Nghe câu đáp án", "根拠を再生", "Play clue")} (
                {clock(evidenceLine.start!)})
              </button>
            )}
          </div>
        )}

        {quickPeek && transcript && (
          <div className="ls-quick-peek">
            {transcript.lines.map((ln, idx) => (
              <div
                key={idx}
                className={
                  "ls-peek-line " +
                  (submitted && ln.isEvidence ? "is-evidence" : "")
                }
                onClick={() => {
                  if (typeof ln.start === "number") onJumpToAudio(ln.start);
                }}
              >
                {ln.speaker && <b>{ln.speaker}:</b>}{" "}
                <span lang="ja">{stripReading(ln.jp)}</span>
                {ln.vi && <small>{ln.vi}</small>}
              </div>
            ))}
          </div>
        )}

        {/* Instant Explanation Card right inside Phiếu trả lời */}
        {hasExplain && (
          <div className="ls-explain-card">
            <div className="ls-explain-head">
              <Sparkles size={15} />
              <strong>
                {t("Giải thích đáp án", "解説", "Explanation")}
              </strong>
            </div>

            {(explain?.cue || fallbackNote?.cue) && (
              <div className="ls-explain-cue">
                <small>{t("Từ khóa quyết định", "キーワード", "Key cue")}</small>
                <strong lang="ja">{explain?.cue || fallbackNote?.cue}</strong>
                {explain?.cueVi && <span>{explain.cueVi}</span>}
              </div>
            )}

            <p className="ls-explain-summary">
              {explain?.summary ||
                (fallbackNote ? t(...fallbackNote.text) : "")}
            </p>

            {transcript?.question && (
              <div className="ls-explain-q">
                <small>{t("Dịch câu hỏi", "質問訳", "Question")}</small>
                <p>{transcript.question.vi}</p>
              </div>
            )}

            {transcript && transcript.choices.length > 0 && (
              <ul className="ls-explain-choices">
                {transcript.choices.map((ch) => {
                  const userPickedWrong =
                    !ch.isCorrect && singleChoiceSelected === ch.label;
                  return (
                    <li
                      key={ch.label}
                      className={
                        ch.isCorrect
                          ? "is-correct"
                          : userPickedWrong
                            ? "is-picked-wrong"
                            : ""
                      }
                    >
                      <span className="ls-ex-num">{ch.label}</span>
                      <div>
                        <div className="ls-ex-vi">
                          {ch.vi || stripReading(ch.jp)}
                        </div>
                        {ch.why && <small>{ch.why}</small>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {next && (
          <button className="rd-link ls-next" onClick={() => change(next.id)}>
            {t("Bài tiếp theo", "次へ", "Next track")}
            <ArrowRight size={16} />
          </button>
        )}
        {!!whole.length && (
          <>
            {confirm === key && (
              <p role="status">
                {t(
                  "Còn " +
                    (whole.length - answered) +
                    " ô trống. Bấm lại để nộp. Ô trống sẽ tính là sai.",
                  "未回答は不正解になります。もう一度押して提出してください。",
                  whole.length -
                    answered +
                    " unanswered. Submit again to mark them incorrect.",
                )}
              </p>
            )}
            {submitted ? (
              <button
                className="rd-btn ls-submit"
                onClick={() => {
                  update({});
                  resetPanel();
                  if (exam) change(list[0].id);
                }}
              >
                <RotateCcw />
                {exam
                  ? t("Làm lại đề", "再受験", "Retake test")
                  : t("Làm lại", "もう一度", "Retry")}
              </button>
            ) : (
              <button className="rd-btn primary ls-submit" onClick={submit}>
                <Check />
                {confirm === key
                  ? t("Xác nhận nộp", "提出を確定", "Confirm submission")
                  : exam
                    ? t("Nộp đề", "提出する", "Submit test")
                    : t("Chấm bài", "採点する", "Check answers")}
              </button>
            )}
          </>
        )}
      </section>

      {/* Right-column Study Panel (replaces redundant CD1 "Trong chương này") */}
      <section className="rd-paper ls-study-panel">
        <div className="ls-panel-tabs">
          <button
            type="button"
            className={panelTab === "vocab" ? "is-on" : ""}
            onClick={() => setPanelTab("vocab")}
          >
            <Bookmark size={14} />
            {t("Từ vựng", "重要語彙", "Vocabulary")}
            {vocabList.length > 0 && <b>{vocabList.length}</b>}
          </button>
          <button
            type="button"
            className={panelTab === "notes" ? "is-on" : ""}
            onClick={() => setPanelTab("notes")}
          >
            <NotebookPen size={14} />
            {t("Ghi chú", "メモ", "Notes")}
          </button>
        </div>

        {panelTab === "vocab" ? (
          vocabList.length === 0 ? (
            <p className="ls-panel-empty">
              {t(
                "Bài này chưa có danh sách từ vựng trích xuất.",
                "語彙リストはありません。",
                "No extracted vocabulary for this track.",
              )}
            </p>
          ) : (
            <div className="ls-vocab-wrap">
              <div className="ls-vocab-head">
                <small>
                  {t(
                    "Từ khóa quan trọng trong bài",
                    "この課のキーワード",
                    "Key words from this track",
                  )}
                </small>
                <button
                  type="button"
                  className="rd-link"
                  onClick={saveAllVocab}
                >
                  <Bookmark size={13} />
                  {t("Lưu tất cả", "すべて保存", "Save all")}
                </button>
              </div>
              <ul className="ls-vocab-list">
                {vocabList.map((v) => {
                  const saved = deckIds.has(identity(toEntry(v)));
                  return (
                    <li key={v.jp + v.read} className="ls-vocab-row">
                      <div>
                        <div className="ls-vocab-jp">
                          <strong lang="ja">{v.jp}</strong>
                          {v.read && <span lang="ja">{v.read}</span>}
                        </div>
                        <small>{v.vi}</small>
                      </div>
                      <div className="ls-vocab-actions">
                        <button
                          type="button"
                          className="ls-mini-btn"
                          onClick={() => speak(v.jp)}
                          aria-label={t("Nghe ", "再生 ", "Speak ") + v.jp}
                        >
                          <Volume2 size={14} />
                        </button>
                        <button
                          type="button"
                          className={"ls-mini-btn " + (saved ? "is-saved" : "")}
                          onClick={() => toggleVocab(v)}
                          aria-label={
                            saved
                              ? t("Bỏ lưu", "削除", "Unsave")
                              : t("Lưu Flashcard", "保存", "Save")
                          }
                        >
                          <Bookmark
                            size={14}
                            fill={saved ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        ) : (
          <div className="ls-note-wrap">
            <textarea
              className="ls-note-area"
              value={noteText}
              onChange={(e) => saveNote(e.target.value)}
              placeholder={t(
                "Ghi lại từ chưa nghe được, bẫy đáp án hoặc cụm hay gặp… (tự động lưu theo tài khoản)",
                "聞き取れなかった語や注意点などをメモ…（自動保存）",
                "Write down missed words, traps, or phrases… (auto-saved)",
              )}
            />
          </div>
        )}
      </section>

      {/* For CD2 mock exams only, keep compact collapsible question grid */}
      {exam && (
        <details className="rd-paper ls-exam-grid">
          <summary>
            {t("Danh sách 22 câu hỏi", "問題一覧（22問）", "Questions (22)")}
          </summary>
          {units.slice(0, 5).map((name, i) => (
            <div className="ls-part" key={i}>
              <strong>
                {i + 1}. {t(...name)}
              </strong>
              <div>
                {list
                  .filter((a) => a.section === i + 1)
                  .map((a) => {
                    const value = responses[a.id + ".0"];
                    return (
                      <button
                        key={a.id}
                        aria-current={l.id === a.id ? "step" : undefined}
                        onClick={() => change(a.id)}
                        className={
                          "ls-option " +
                          (!a.task
                            ? ""
                            : submitted
                              ? value === a.task.answers[0]
                                ? "is-key"
                                : "is-error"
                              : value
                                ? "filled"
                                : "")
                        }
                      >
                        {a.q || t("Hướng dẫn", "説明", "Intro")}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </details>
      )}
    </aside>
  );
}
