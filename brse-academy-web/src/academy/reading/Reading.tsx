"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Search,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  LibraryBig,
  ChevronDown,
  ClipboardCheck,
  NotebookText,
  Star,
  PencilLine,
  RotateCcw,
} from "lucide-react";
import api from "@/services/apiClient";
import { useStudy, identity } from "../state";
import {
  type Lesson,
  type Question,
  useText,
  clean,
  mark,
  lengthOf,
  clock,
  duration,
} from "./model";
import { Player } from "./Player";

const home = "/learn/read";
const route = (l: Lesson) => home + "?lesson=" + l.id;
const getFile = (file?: string) =>
  api.get("/api/reading", {
    baseURL: location.origin,
    params: { file },
    responseType: file ? "blob" : "json",
    timeout: 30000,
  });
function Source({ file, label }: { file: string; label?: string }) {
  const t = useText(),
    { notify } = useStudy();
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    const tab = window.open("about:blank", "_blank");
    try {
      const url = URL.createObjectURL((await getFile(file)).data);
      if (tab) {
        tab.opener = null;
        tab.location.replace(url);
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = file;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch {
      tab?.close();
      notify(
        t(
          "Không mở được tài liệu.",
          "資料を開けません。",
          "Could not open the file.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="rd-link" disabled={busy} onClick={open}>
      <FileText size={16} />
      {busy ? "…" : label || file}
      <ArrowUpRight size={15} />
    </button>
  );
}
function Art({ index }: { index: number }) {
  const col = index % 4,
    row = Math.floor((index % 16) / 4);
  return (
    <span aria-hidden className="rd-art">
      <span
        style={{
          backgroundImage:
            "url(/reading/n3-" + Math.floor(index / 16) + ".webp)",
          backgroundPosition: (col * 100) / 3 + "% " + (row * 100) / 3 + "%",
        }}
      />
    </span>
  );
}
function Shelf({
  items,
  heading,
  all,
}: {
  items: Lesson[];
  heading: string;
  all: Lesson[];
}) {
  const t = useText(),
    { s } = useStudy(),
    strip = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [left, setLeft] = useState(false),
    [right, setRight] = useState(false);
  useEffect(() => {
    const el = strip.current!;
    const sync = () => {
      setLeft(el.scrollLeft > 2);
      setRight(el.scrollWidth - el.scrollLeft - el.clientWidth > 2);
    };
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener("scroll", sync);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, [items, expanded]);
  const more = items.length > 4 || left || right;
  const slide = (direction: number) => {
    const el = strip.current!;
    el.scrollBy({
      left: direction * (el.clientWidth + 18),
      behavior: "smooth",
    });
  };
  return (
    <section className="rd-shelf">
      <div className="rd-head">
        <h2>
          {heading}{" "}
          <span>
            ({items.length} {t("bài", "件", "texts")})
          </span>
        </h2>
        {(more || expanded) && (
          <button
            className="rd-link"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
          >
            {expanded
              ? t("Thu gọn", "閉じる", "Collapse")
              : t("Xem tất cả", "すべて見る", "View all")}
            <ChevronRight size={18} />
          </button>
        )}
      </div>
      <div className="rd-rail">
        <div ref={strip} className={"rd-cards" + (expanded ? " is-all" : "")}>
          {items.map((l) => (
            <Link key={l.id} href={route(l)} className="rd-card">
              <div className="rd-cover">
                <Art index={all.indexOf(l)} />
                <b>N3</b>
                <time
                  title={t(
                    "Thời lượng ước tính",
                    "再生時間の目安",
                    "Estimated listening time",
                  )}
                >
                  ≈ {clock(duration(l))}
                </time>
                {s.done.includes(mark(l)) && (
                  <CheckCircle2
                    className="rd-done"
                    aria-label={t("Đã làm", "完了", "Completed")}
                  />
                )}
              </div>
              <strong lang="ja">{l.title}</strong>
              <span>
                {t(
                  l.vi,
                  "第" + l.day + "日 ・ " + l.questions.length + "問",
                  l.en,
                )}
              </span>
              <span>
                {lengthOf(l)} {t("ký tự", "文字", "characters")}
              </span>
            </Link>
          ))}
        </div>
        {!expanded && left && (
          <button
            className="rd-scroll"
            aria-label={t("Trước", "前へ", "Previous")}
            onClick={() => slide(-1)}
          >
            <ChevronLeft />
          </button>
        )}
        {!expanded && right && (
          <button
            className="rd-scroll end"
            aria-label={t("Sau", "次へ", "Next")}
            onClick={() => slide(1)}
          >
            <ChevronRight />
          </button>
        )}
      </div>
    </section>
  );
}
function Catalog({ lessons, files }: { lessons: Lesson[]; files: string[] }) {
  const t = useText(),
    { s } = useStudy();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const done = lessons.filter((l) => s.done.includes(mark(l)));
  const normalize = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase();
  const day = normalize(query.trim()).match(
    /^(?:ngay\s*|day\s*|第)?(\d+)日?$/,
  )?.[1];
  const items = lessons.filter(
    (l) =>
      (filter === "all" || (filter === "done") === done.includes(l)) &&
      (day
        ? l.day === Number(day)
        : normalize(
            [l.title, l.vi, l.en, l.day, ...l.vocab.flat()].join(" "),
          ).includes(normalize(query.trim()))),
  );
  const other = files.filter((f) => !lessons.some((l) => l.source === f));
  const n2 = other.filter((f) => f.startsWith("Ngày") && f.includes("N2"));
  return (
    <>
      <div className="rd-head">
        <div>
          <small>
            JLPT N3 · {done.length}/{lessons.length}{" "}
            {t("đã làm", "完了", "completed")}
          </small>
          <h1>{t("Đọc hiểu", "読解", "Reading")}</h1>
        </div>
        <Link className="rd-link" href={home + "?quick=1"}>
          <BookOpen size={18} />
          {t(
            "Luyện nhanh N5 – N1",
            "短時間練習 N5 – N1",
            "Quick practice N5 – N1",
          )}
          <ArrowRight size={17} />
        </Link>
      </div>
      <div className="rd-search rd-paper">
        <Search size={21} />
        <input
          type="search"
          aria-label={t("Tìm bài đọc", "検索", "Search texts")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(
            "Tìm theo tên bài, từ vựng hoặc số ngày…",
            "タイトル・単語・日数で検索…",
            "Search by title, word or day…",
          )}
        />
        <select
          aria-label={t("Tiến độ", "進捗", "Progress")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">{t("Tất cả", "すべて", "All")}</option>
          <option value="new">{t("Chưa làm", "未完了", "Unfinished")}</option>
          <option value="done">{t("Đã làm", "完了", "Completed")}</option>
        </select>
      </div>
      {!items.length && (
        <p>
          {t(
            "Không có bài phù hợp.",
            "該当する文章はありません。",
            "No matching texts.",
          )}
        </p>
      )}
      {[true, false].map((short) => {
        const group = items.filter((l) => (l.questions.length === 1) === short);
        return group.length ? (
          <Shelf
            key={String(short) + filter + query}
            items={group}
            all={lessons}
            heading={
              short
                ? t("N3 · Đoản văn", "N3 ・ 短文", "N3 · Short texts")
                : t("N3 · Trường văn", "N3 ・ 長文", "N3 · Longer texts")
            }
          />
        ) : null;
      })}
      {files.length > 0 && (
        <details className="rd-paper rd-files">
          <summary>
            <LibraryBig />
            {t("Tài liệu gốc", "原本", "Source files")} ({files.length})
            <ChevronDown />
          </summary>
          {[
            [
              t("Sách và tài liệu bổ trợ", "参考資料", "Books and supplements"),
              other.filter((f) => !n2.includes(f)),
            ],
            [
              t(
                "Đề và bản dịch N3",
                "N3 の問題と対訳",
                "N3 tests and translations",
              ),
              files.filter((f) => !other.includes(f)),
            ],
            ["N2", n2],
          ].map(([label, docs]) => (
            <details key={String(label)}>
              <summary>
                {String(label)} ({docs.length})<ChevronDown />
              </summary>
              {(docs as string[]).map((f) => (
                <Source file={f} key={f} />
              ))}
            </details>
          ))}
        </details>
      )}
    </>
  );
}
function Japanese({ text, ruby }: { text: string; ruby: boolean }) {
  if (!ruby) return <>{clean(text)}</>;
  return (
    <>
      {text.split(/(\[[^\]]+\])/).map((piece, i, arr) => {
        if (i % 2) return null;
        if (!arr[i + 1]) return piece;
        const word =
          piece.match(/\d+日$|2人$|[一-鿿々][ぁ-ん一-鿿々]*$/)?.[0] || piece;
        return (
          <span key={i}>
            {piece.slice(0, piece.length - word.length)}
            <ruby>
              {word}
              <rt>{arr[i + 1].slice(1, -1)}</rt>
            </ruby>
          </span>
        );
      })}
    </>
  );
}

function Guide({
  lesson: l,
  show,
  jump,
}: {
  lesson: Lesson;
  show: boolean;
  jump: (i: number) => void;
}) {
  const t = useText(),
    { s, patch, notify } = useStudy();
  const words = l.vocab.map(([jp, read, vi]) => ({
    jp,
    read,
    vi,
    tag: "N3 · 読解",
    level: "N3",
    due: 0,
    interval: 0,
    example: l.body.map(([j]) => clean(j)).find((j) => j.includes(jp)),
  }));
  const ids = new Set(s.deck.map(identity));
  const fresh = words.filter((w) => !ids.has(identity(w)));
  function addAll() {
    patch({ deck: [...fresh, ...s.deck] });
    notify(
      t(
        "Đã thêm vào thẻ cá nhân.",
        "単語カードに追加しました。",
        "Saved to your flashcards.",
      ),
    );
  }
  return (
    <aside className="rd-guide">
      <details open className="rd-paper">
        <summary>
          <PencilLine />
          {t("Mẫu ngữ pháp trong bài", "文法ポイント", "Grammar in this text")}
          <ChevronDown />
        </summary>
        {l.grammar.map(([rule, meaning], i) => {
          const fragments = rule
            .replace(/(?:い形|な形|普通形|辞書形|動詞|形容詞|名詞)/g, "")
            .split(/[^ぁ-ん一-鿿ァ-ヶ]+/)
            .filter((x) => x.length > 1)
            .sort((a, b) => b.length - a.length);
          const index = l.body.findIndex(
            ([j]) => fragments.length && clean(j).includes(fragments[0]),
          );
          return (
            <div className="rd-rule" key={i}>
              <strong lang="ja">{rule}</strong>
              <p lang="vi">{meaning}</p>
              {index !== -1 && (
                <button onClick={() => jump(index)}>
                  <span lang="ja">{clean(l.body[index][0])}</span>
                  {show && <p lang="vi">{l.body[index][1]}</p>}
                </button>
              )}
            </div>
          );
        })}
      </details>
      <details open className="rd-paper">
        <summary>
          <NotebookText />
          {t("Từ vựng trọng điểm", "重要語彙", "Key vocabulary")}
          <ChevronDown />
        </summary>
        <button className="rd-all" onClick={addAll} disabled={!fresh.length}>
          <Star size={18} />
          {fresh.length
            ? t(
                "Thêm tất cả vào ôn tập",
                "すべて復習に追加",
                "Save all to flashcards",
              )
            : t("Đã lưu tất cả", "追加済み", "All saved")}
        </button>
        {words.map((w, i) => {
          const saved = ids.has(identity(w));
          return (
            <button
              className="rd-word"
              key={i}
              onClick={() =>
                patch({
                  deck: saved
                    ? s.deck.filter((d) => identity(d) !== identity(w))
                    : [w, ...s.deck],
                })
              }
              aria-pressed={saved}
            >
              <span>
                <strong lang="ja">{w.jp}</strong>{" "}
                <span lang="ja">{w.read}</span>
                <p lang="vi">{w.vi}</p>
              </span>
              <Star size={19} fill={saved ? "currentColor" : "none"} />
            </button>
          );
        })}
        <Link className="rd-link" href="/learn/cards">
          {t("Ôn bằng thẻ từ", "単語カードで復習", "Review flashcards")}
          <ArrowRight size={16} />
        </Link>
      </details>
    </aside>
  );
}
function Quiz({
  lesson: l,
  ruby,
  show,
  focus,
  setFocus,
  jump,
}: {
  lesson: Lesson;
  ruby: boolean;
  show: boolean;
  focus: number;
  setFocus: (n: number) => void;
  jump: (n: number) => void;
}) {
  const t = useText(),
    { complete, s } = useStudy();
  const [answers, setAnswers] = useState<number[]>([]);
  const [idx, index] = useState(0);
  const q: Question = l.questions[idx],
    chosen = answers[idx],
    answered = chosen !== undefined;
  const score = (a: number[]) =>
    a.filter((answer, i) => l.questions[i].correct === answer).length;
  function choose(k: number) {
    if (answered) return;
    const next = [...answers, k];
    setAnswers(next);
    setFocus(idx);
    if (next.length === l.questions.length && !s.done.includes(mark(l)))
      complete(mark(l), score(next), next.length);
  }
  function move(i: number) {
    index(i);
    setFocus(answers[i] !== undefined ? i : -1);
    document.getElementById("rd-quiz")?.scrollIntoView({ block: "start" });
  }
  return (
    <section id="rd-quiz">
      <h2>
        <ClipboardCheck />
        {t("Kiểm tra đọc hiểu", "理解度チェック", "Comprehension check")}
      </h2>
      {l.day === 5 && (
        <p>
          {t(
            "BrSEgo biên soạn bản dịch và đáp án cho đề này.",
            "訳と解答は BrSEgo が作成しました。",
            "Translations and answers by BrSEgo.",
          )}
        </p>
      )}
      <div className="rd-head">
        <b>
          {t("Câu", "問題", "Question")} {idx + 1}/{l.questions.length}
        </b>
        {answers.length === l.questions.length && (
          <strong>
            {t("Kết quả", "結果", "Score")} · {score(answers)}/{answers.length}
          </strong>
        )}
      </div>
      <strong lang="ja">
        <Japanese text={q.question[0]} ruby={ruby} />
      </strong>
      {show && <p lang="vi">{q.question[1]}</p>}
      {q.choices.map(([jp, vi], k) => (
        <button
          className={
            "rd-choice " +
            (answered
              ? k === q.correct
                ? "correct"
                : chosen === k
                  ? "wrong"
                  : ""
              : "")
          }
          disabled={answered}
          onClick={() => choose(k)}
          key={k}
        >
          <span lang="ja">
            {k + 1}. <Japanese text={jp} ruby={ruby} />
          </span>
          {(show || answered) && (
            <span lang="vi">
              {answered && (k === q.correct ? "✓ " : chosen === k ? "✕ " : "")}
              {vi}
            </span>
          )}
        </button>
      ))}
      {answered && (
        <div className="rd-proof">
          <strong>
            {chosen === q.correct
              ? t("Chính xác!", "正解！", "Correct!")
              : t("Đáp án đúng", "正解", "Correct answer") +
                " · " +
                (q.correct + 1)}
          </strong>
          <button
            className="rd-link"
            aria-pressed={focus === idx}
            onClick={() => {
              setFocus(idx);
              jump(q.evidence[0]);
            }}
          >
            {t("Xem căn cứ trong bài", "本文で確認", "Show evidence")} ↑
          </button>
          {q.evidence.map((k) => (
            <div key={k}>
              <span lang="ja">{clean(l.body[k][0])}</span>
              <p lang="vi">{l.body[k][1]}</p>
            </div>
          ))}
        </div>
      )}
      <div className="rd-head">
        {idx > 0 && (
          <button className="rd-link" onClick={() => move(idx - 1)}>
            <ArrowLeft size={16} />
            {t("Câu trước", "前の問題", "Previous question")}
          </button>
        )}
        {answered &&
          (idx + 1 < l.questions.length ? (
            <button className="rd-btn primary" onClick={() => move(idx + 1)}>
              {t("Câu tiếp", "次の問題", "Next question")}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="rd-btn"
              onClick={() => {
                setAnswers([]);
                index(0);
                setFocus(-1);
                document.getElementById("rd-quiz")?.scrollIntoView();
              }}
            >
              <RotateCcw size={16} />
              {t("Làm lại", "もう一度", "Retry")}
            </button>
          ))}
      </div>
    </section>
  );
}
function Reader({
  lesson: l,
  all,
  files,
}: {
  lesson: Lesson;
  all: Lesson[];
  files: string[];
}) {
  const t = useText(),
    { s, patch } = useStudy();
  const [show, setShow] = useState(false),
    [active, setActive] = useState(-1),
    [focus, setFocus] = useState(-1);
  const i = all.indexOf(l),
    prev = all[i - 1],
    next = all[i + 1];
  const [selected, select] = useState(-1);
  function jump(k: number) {
    select(k);
    document
      .getElementById("rd-" + k)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  const nav = (
    <div className="rd-neighbors">
      {prev ? (
        <Link className="rd-link" href={route(prev)}>
          <ArrowLeft size={17} />
          <span lang="ja">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link className="rd-link" href={route(next)}>
          <span lang="ja">{next.title}</span>
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
  return (
    <>
      {nav}
      <div className="rd-head">
        <Link href={home} className="rd-link">
          <LibraryBig size={18} />
          {t("Thư viện N3", "N3 読解一覧", "N3 library")}
        </Link>
        {files.includes(l.source) && (
          <Source file={l.source} label={t("Đề gốc", "原本", "Source PDF")} />
        )}
      </div>
      <div>
        <small>
          N3 · {t("Ngày " + l.day, "第" + l.day + "日", "Day " + l.day)} ·{" "}
          {lengthOf(l)} {t("ký tự", "文字", "characters")}
        </small>
        <h1 lang="ja">{l.title}</h1>
        <p>{t(l.vi, "", l.en)}</p>
      </div>
      <Player
        lesson={l}
        active={active}
        setActive={setActive}
        show={show}
        toggle={() => setShow(!show)}
        ruby={s.furigana}
        furigana={() => patch({ furigana: !s.furigana })}
      />
      <div className="rd-columns">
        <article className="rd-paper">
          <Art index={i} />
          <div className="rd-passage">
            {l.body.map(([jp, vi], k) => (
              <span
                key={k}
                id={"rd-" + k}
                className={
                  "rd-line " +
                  (show ? "translated " : "") +
                  (active === k ? "live " : "") +
                  (l.questions[focus]?.evidence.includes(k) ? "marked " : "") +
                  (selected === k ? "selected-line" : "")
                }
              >
                <span lang="ja">
                  <Japanese text={jp} ruby={s.furigana} />
                </span>
                {show && <span lang="vi">{vi}</span>}
                {!show && k % 4 === 3 && <br />}
              </span>
            ))}
          </div>
          {focus >= 0 && (
            <a className="rd-link rd-return" href="#rd-quiz">
              {t("Về câu hỏi", "問題に戻る", "Back to question")} ↓
            </a>
          )}
          <Quiz
            lesson={l}
            ruby={s.furigana}
            show={show}
            focus={focus}
            setFocus={(n) => {
              setFocus(n);
              select(-1);
            }}
            jump={jump}
          />
        </article>
        <Guide lesson={l} show={show} jump={jump} />
      </div>
      {nav}
    </>
  );
}
type CatalogData = { lessons: Lesson[]; files: string[] };
export default function Reading({ children }: { children: ReactNode }) {
  const params = useSearchParams(),
    id = params.get("lesson"),
    quick = params.has("quick");
  const t = useText();
  const [data, load] = useState<CatalogData | null>(null),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (quick) return;
    let live = true;
    getFile()
      .then((res) => {
        if (live) load(res.data);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [attempt, quick]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id, quick]);
  if (quick)
    return (
      <>
        <Link href={home} className="rd-link">
          ← {t("Thư viện đọc hiểu N3", "N3 読解一覧", "N3 reading library")}
        </Link>
        {children}
      </>
    );
  const lesson = data?.lessons.find((l) => l.id === id);
  return (
    <div className="rd-page">
      {data ? (
        lesson ? (
          <Reader
            lesson={lesson}
            all={data.lessons}
            files={data.files}
            key={lesson.id}
          />
        ) : (
          <Catalog {...data} />
        )
      ) : failed ? (
        <button
          className="rd-btn"
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          {t("Tải lại thư viện", "再読み込み", "Reload library")}
        </button>
      ) : (
        <p role="status">
          {t("Đang tải bài đọc…", "読み込み中…", "Loading texts…")}
        </p>
      )}
    </div>
  );
}
