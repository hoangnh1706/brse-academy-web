"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, useCallback, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Headphones,
  CheckCircle2,
  XCircle,
  Search,
  Clock3,
  ChevronRight,
  PlayCircle,
  FileText,
  Volume2,
} from "lucide-react";
import { useStudy } from "../state";
import {
  useText,
  clock,
  home,
  link,
  units,
  title,
  groupKey,
  trackStatus,
  type Clip,
  type Recordings,
  type Track,
  type TrackTranscript,
} from "./model";
import { ListeningPlayer, Pages, request, requestTranscript } from "./Media";
import { Worksheet } from "./Worksheet";
import { TranscriptView } from "./TranscriptView";

function Book() {
  const t = useText(),
    { notify } = useStudy();
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    const tab = window.open("about:blank", "_blank");
    try {
      const url = URL.createObjectURL((await request("book=1")).data);
      if (tab) {
        tab.opener = null;
        tab.location.replace(url);
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = "Mimi Kara Oboeru N3.pdf";
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch {
      tab?.close();
      notify(
        t(
          "Không mở được sách.",
          "本を開けません。",
          "Unable to open the book.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="rd-link" onClick={open} disabled={busy}>
      <BookOpen size={18} />
      {busy ? "…" : t("Giáo trình PDF", "教材 PDF", "Textbook PDF")}
    </button>
  );
}

function Progress({ l }: { l: Track }) {
  const { s } = useStudy(),
    t = useText();
  const st = trackStatus(l, s.listening, s.listened);
  if (st === "passed")
    return (
      <CheckCircle2
        size={17}
        className="ls-ok"
        aria-label={t("Hoàn thành", "正解", "Passed")}
      />
    );
  if (st === "wrong")
    return (
      <XCircle
        size={17}
        className="ls-err-icon"
        aria-label={t("Đã làm (chưa đúng)", "不正解あり", "Needs review")}
      />
    );
  if (st === "listened")
    return (
      <Headphones
        size={17}
        className="ls-muted-icon"
        aria-label={t("Đã nghe", "再生済み", "Played")}
      />
    );
  return <Volume2 size={17} />;
}

function Library({ all }: { all: Recordings }) {
  const t = useText(),
    { s } = useStudy();
  const [query, setQuery] = useState(""),
    [cd, setCd] = useState("0");
  const last = all.find((l) => l.id === s.lastAudio);
  const normalize = (text: string) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("đ", "d");
  const available = all.filter(
    (l) =>
      (!Number(cd) || l.cd === Number(cd)) &&
      normalize(
        [
          ...l.title,
          ...units[l.unit - 1],
          title(l, t),
          "CD" + l.cd + " " + String(l.track).padStart(2, "0"),
          l.id,
        ].join(" "),
      ).includes(normalize(query.trim())),
  );
  return (
    <>
      <div className="rd-head">
        <div>
          <small>JLPT N3 · Mimi Kara Oboeru</small>
          <h1>{t("Nghe hiểu", "聴解", "Listening")}</h1>
        </div>
        <div className="ls-links">
          <Book />
          <Link className="rd-link" href={home + "?quick=1"}>
            <Headphones size={18} />
            {t(
              "Luyện nhanh N5 – N1",
              "短時間練習 N5 – N1",
              "Quick practice N5 – N1",
            )}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <div className="rd-search rd-paper">
        <Search size={20} />
        <input
          type="search"
          aria-label={t("Tìm bài nghe", "検索", "Search")}
          placeholder={t(
            "Tìm theo tên bài, kỹ năng hoặc mã bản nghe…",
            "タイトル・分野・番号で検索…",
            "Search by title, skill or track number…",
          )}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label={t("Chọn đĩa", "ディスク", "Disc")}
          value={cd}
          onChange={(e) => setCd(e.target.value)}
        >
          <option value="0">{t("Tất cả", "すべて", "All")}</option>
          <option value="1">CD1</option>
          <option value="2">CD2</option>
        </select>
      </div>
      <div className="ls-status">
        <span>
          <Headphones size={18} />
          {s.listened.length}/{all.length}{" "}
          {t("bản đã nghe", "再生済み", "tracks played")}
        </span>
        <progress value={s.listened.length} max={all.length} />
        {last && (
          <Link className="rd-link" href={link(last.id)}>
            <PlayCircle size={18} />
            {t("Nghe tiếp", "続きから", "Resume")} · CD{last.cd} – {last.track}
          </Link>
        )}
      </div>
      {query.trim() ? (
        <div className="rd-paper ls-results">
          {available.length === 0 && (
            <p>
              {t(
                "Không tìm thấy bản nghe.",
                "見つかりません。",
                "No tracks found.",
              )}
            </p>
          )}
          {available.map((l) => (
            <Link className="rd-link" key={l.id} href={link(l.id)}>
              <Progress l={l} />
              CD{l.cd} · {l.track} · {title(l, t)}{" "}
              <time>{clock(l.seconds)}</time>
            </Link>
          ))}
        </div>
      ) : (
        [1, 2]
          .filter((d) => !Number(cd) || d === Number(cd))
          .map((d) => (
            <section key={d} className="rd-shelf">
              <div className="rd-head">
                <h2>
                  CD{d} ·{" "}
                  {d === 1
                    ? t(
                        "Luyện theo kỹ năng",
                        "分野別トレーニング",
                        "Skill practice",
                      )
                    : t("Luyện đề", "実践問題", "Practice tests")}
                </h2>
                <span className="ls-count">
                  {d === 1 ? 36 : 54} {t("bản nghe", "トラック", "tracks")}
                </span>
              </div>
              <div className="ls-grid">
                {units.map((unit, i) => {
                  const subset = available.filter(
                    (l) => l.cd === d && l.unit === i + 1,
                  );
                  if (!subset.length) return null;
                  const heard = subset.filter((l) =>
                    s.listened.includes(l.id),
                  ).length;
                  const first =
                    subset.find((l) => l.track !== 1 || d === 2) || subset[0];
                  const duration = clock(
                    subset.reduce((a, l) => a + l.seconds, 0),
                  );
                  const status = s.listening[groupKey(first)];
                  return (
                    <Link
                      className="rd-card ls-unit"
                      href={link(first.id)}
                      key={i}
                    >
                      <div className="rd-cover">
                        <span
                          className="ls-picture"
                          style={{
                            backgroundPosition:
                              (i % 3) * 50 +
                              "% " +
                              Math.floor(i / 3) * 50 +
                              "%",
                          }}
                        />
                        <b>{d === 1 ? "0" + (i + 1) : "N3"}</b>
                        <time>
                          <Clock3 size={13} />
                          {duration}
                        </time>
                      </div>
                      <strong lang="ja">{unit[1]}</strong>
                      <span>
                        {t(
                          unit[0],
                          d === 2
                            ? "22問"
                            : "CD1 ・ " +
                                subset[0].track +
                                " – " +
                                subset.at(-1)?.track,
                          unit[2],
                        )}
                      </span>
                      <div className="rd-head">
                        <span>
                          {d === 2 && status?.submitted
                            ? t("Đã nộp bài", "提出済み", "Submitted")
                            : d === 2
                              ? t("22 câu hỏi", "5分野", "22 questions")
                              : heard +
                                "/" +
                                subset.length +
                                " " +
                                t("đã nghe", "再生済み", "played")}
                        </span>
                        <ChevronRight size={17} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))
      )}
    </>
  );
}

function StudyRoom({
  all,
  item: l,
}: {
  all: Recordings;
  item: Recordings[number];
}) {
  const t = useText(),
    { s } = useStudy();
  const [panel, show] = useState("book");
  const [transcriptCache, setTranscriptCache] = useState<{
    id: string;
    data: TrackTranscript | null;
  }>({ id: "", data: null });
  const [currentTime, setCurrentTime] = useState(0);
  const [seekRequest, setSeekRequest] = useState<{
    time: number;
    play: boolean;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    setCurrentTime(0);
    setSeekRequest(null);
    if (!l.script.length) return;
    const controller = new AbortController();
    requestTranscript(l.id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setTranscriptCache({ id: l.id, data: res.data ?? null });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setTranscriptCache({ id: l.id, data: null });
        }
      });
    return () => controller.abort();
  }, [l.id, l.script.length]);

  const transcript =
    transcriptCache.id === l.id ? transcriptCache.data : null;

  const group = all.filter((a) => a.unit === l.unit);
  const exam = l.cd === 2;
  const finished = Boolean(s.listening[groupKey(l)]?.submitted);
  const review = !exam || finished;
  const tab = review && (panel !== "solution" || finished) ? panel : "book";
  const st = trackStatus(l, s.listening, s.listened);

  const setTrack = (id: string) => {
    window.history.replaceState(null, "", link(id));
    show("book");
    window.scrollTo(0, 0);
  };

  const handleSeek = useCallback((time: number, play = true) => {
    setSeekRequest({ time, play, nonce: Date.now() + Math.random() });
  }, []);

  const handleOpenTranscript = useCallback(() => {
    show("script");
    if (typeof window !== "undefined" && window.innerWidth <= 830) {
      document
        .querySelector(".ls-book")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Page 168 puts both tests side by side. Only reveal the current section.
  const bounds =
    l.unit === 7
      ? [11, 26.5, 38.5, 45.5, 54.3, 70]
      : [7, 22.5, 34.5, 41.5, 50.3, 66];
  const part = (l.section || 1) - 1;
  const pages: Clip[] =
    tab === "book"
      ? l.book
      : tab === "script"
        ? l.script
        : exam
          ? [
              [
                168,
                bounds[part],
                bounds[part + 1],
                l.unit === 7 ? 3 : 44.6,
                l.unit === 7 ? 44 : 86,
              ],
            ]
          : l.solution.map((n) => [n] as [number]);

  const pickerPrefix = (a: Track) => {
    const ast = trackStatus(a, s.listening, s.listened);
    if (ast === "passed") return "✓ ";
    if (ast === "wrong") return "✗ ";
    if (ast === "listened") return "♪ ";
    return "";
  };

  return (
    <>
      <div className="rd-head">
        <Link className="rd-link" href={home}>
          <ArrowLeft size={18} />
          {t("Thư viện nghe", "聴解一覧", "Listening library")}
        </Link>
        {review ? (
          <Book />
        ) : (
          <span className="ls-count">
            {t(
              "Lời thoại mở sau khi nộp đề",
              "提出後にスクリプトを表示",
              "Transcript available after submission",
            )}
          </span>
        )}
      </div>
      <div className="rd-head">
        <div>
          <small>
            CD{l.cd} · {t(...units[l.unit - 1])} · {l.id}
          </small>
          <div className="ls-title-row">
            <h1>{title(l, t)}</h1>
            {st === "passed" && (
              <span className="ls-status-pill is-passed">
                <CheckCircle2 size={13} />
                {t("Hoàn thành", "正解", "Passed")}
              </span>
            )}
            {st === "wrong" && (
              <span className="ls-status-pill is-wrong">
                <XCircle size={13} />
                {t("Đã làm (Chưa đúng)", "要復習", "Needs review")}
              </span>
            )}
            {st === "listened" && (
              <span className="ls-status-pill is-listened">
                <Headphones size={13} />
                {t("Đã nghe · Chưa nộp", "再生済み", "Played")}
              </span>
            )}
          </div>
        </div>
        <select
          className="ls-picker"
          aria-label={t("Danh sách bài nghe", "トラック一覧", "Track list")}
          value={l.id}
          onChange={(e) => setTrack(e.target.value)}
        >
          {group.map((a) => (
            <option key={a.id} value={a.id}>
              {pickerPrefix(a)}
              {String(a.track).padStart(2, "0")} · {title(a, t)} (
              {clock(a.seconds)})
            </option>
          ))}
        </select>
      </div>
      <ListeningPlayer
        l={l}
        list={group}
        change={setTrack}
        onTimeChange={setCurrentTime}
        seekRequest={seekRequest}
      />
      <div className="ls-columns">
        <section className="rd-paper ls-book">
          <div className="ls-tabs">
            {[
              ["book", t("Đề bài", "問題", "Exercise")],
              ...(review && l.script.length
                ? [["script", t("Lời thoại", "スクリプト", "Transcript")]]
                : []),
              ...(review && l.solution.length && finished
                ? [["solution", t("Đáp án gốc", "解答", "Answer key")]]
                : []),
            ].map(([id, label]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => show(id)}
              >
                {id === "book" ? <FileText size={16} /> : null}
                {label}
              </button>
            ))}
          </div>
          {tab === "script" && transcript ? (
            <TranscriptView
              key={l.id + "-script"}
              mode="script"
              transcript={transcript}
              clips={pages.length ? pages : l.book}
              submitted={finished}
              currentTime={currentTime}
              onSeek={handleSeek}
            />
          ) : tab === "book" && transcript ? (
            <TranscriptView
              key={l.id + "-book"}
              mode="book"
              transcript={transcript}
              clips={pages.length ? pages : l.book}
              submitted={finished}
              currentTime={currentTime}
              onSeek={handleSeek}
            />
          ) : (
            <Pages clips={pages.length ? pages : l.book} key={l.id + tab} />
          )}
        </section>
        <Worksheet
          l={l}
          list={group}
          change={setTrack}
          resetPanel={() => show("book")}
          transcript={transcript}
          onJumpToAudio={(sec) => handleSeek(sec, true)}
          onOpenTranscript={handleOpenTranscript}
          activeTab={tab}
        />
      </div>
    </>
  );
}

export default function Listening({ children }: { children: ReactNode }) {
  const t = useText(),
    params = useSearchParams(),
    id = params.get("track"),
    quick = params.has("quick");
  const [all, set] = useState<Recordings>([]),
    [failed, fail] = useState(false),
    [tries, retry] = useState(0);
  useEffect(() => {
    if (quick) return;
    const controller = new AbortController();
    request("", controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) set(res.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [quick, tries]);
  if (quick)
    return (
      <>
        <Link href={home}>
          ← {t("Thư viện nghe N3", "N3 聴解一覧", "N3 listening library")}
        </Link>
        {children}
      </>
    );
  const selected = all.find((l) => l.id === id);
  return (
    <div className="rd-page ls-page">
      {all.length ? (
        selected ? (
          <StudyRoom item={selected} all={all} key={selected.unit} />
        ) : (
          <Library all={all} />
        )
      ) : failed ? (
        <button
          className="rd-btn"
          onClick={() => {
            fail(false);
            retry(tries + 1);
          }}
        >
          {t("Tải lại thư viện", "再読み込み", "Reload library")}
        </button>
      ) : (
        <p role="status">
          {t("Đang mở giáo trình…", "読み込み中…", "Loading textbook…")}
        </p>
      )}
    </div>
  );
}
