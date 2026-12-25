"use client";
import { useLocale, useTranslation } from "@/i18n/locale";
import { Suspense } from "react";
import Listening from "./listening/Listening";
import Reading from "./reading/Reading";
import { N3Hub } from "@/n3/N3Hub";
import { Jpd316Studio } from "@/jpd316/Jpd316Studio";
import Link from "next/link";
import { useClock } from "./state";
import {
  ArrowRight,
  TrainFront,
  BookMarked,
  CalendarDays,
  Check,
  Layers,
  Headphones,
  Mic,
  BookOpen,
  BookOpenCheck,
  BriefcaseBusiness,
  GraduationCap,
  Brain,
  Languages,
  NotebookPen,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { Topic, topics, pathFor } from "./nav";
import {
  Study,
  useJournal,
  useStudy,
  Listen,
  Save,
  Level,
  today,
} from "./state";
import { words, levels } from "./content";
import { Library, Analysis, Verb, Kana } from "./Library";
import { Kanji } from "./Kanji";
import { Cards, Skills, Test } from "./Practice";
import { Settings, Assistant, Battle, Ranking } from "./Tools";
function Daily() {
  const tr = useTranslation();

  const now = useClock(),
    { s } = useStudy(),
    pool = words.filter((w) => w.level === s.level),
    word = pool[Math.floor(now / 86400000) % pool.length];
  return (
    <section className="panel daily stack">
      <small>
        {tr("Từ hôm nay ·")} {s.level}
      </small>
      <h2 lang="ja">
        {word.jp} <span>{word.read}</span>
      </h2>
      <b>{tr(word.vi)}</b>
      <p lang="ja">{word.example}</p>
      <div className="row">
        <Listen text={word.jp} />
        <Save item={word} />
      </div>
    </section>
  );
}
const shortcuts = [
  {
    to: "jpd316",
    icon: BookOpenCheck,
    label: "Học JPD316",
    desc: "Bài 1–5 · Kanji, Ngữ pháp & Thi FE",
  },
  {
    to: "kanji",
    icon: Languages,
    label: "Tra Kanji",
    desc: "Viết tay và xem từng nét",
  },
  {
    to: "words",
    icon: BookOpen,
    label: "Từ vựng",
    desc: "Tìm theo nghĩa và cách đọc",
  },
  {
    to: "grammar",
    icon: NotebookPen,
    label: "Ngữ pháp",
    desc: "Học cấu trúc qua câu mẫu",
  },
  {
    to: "shadow",
    icon: Headphones,
    label: "Shadowing",
    desc: "Nghe, nhắc lại và ghi âm",
  },
  {
    to: "roadmap",
    icon: GraduationCap,
    label: "Lộ trình JLPT",
    desc: "Luyện theo cấp độ N5 – N1",
  },
  {
    to: "/specs",
    icon: BriefcaseBusiness,
    label: "Đọc Spec",
    desc: "Phân tích tài liệu dự án",
  },
];
function Dashboard() {
  const locale = useLocale();
  const tr = useTranslation();

  const now = useClock(),
    { s } = useStudy(),
    user = useAuthStore((a) => a.user),
    n = s.log
      .filter((x) => x.date === today())
      .reduce((a, b) => a + b.total, 0),
    due = s.deck.filter((x) => x.due <= now).length;
  const last = s.last as Topic;
  return (
    <>
      <section className="lake">
        <small>
          <TrainFront size={17} /> {tr("BRSEGO / HÀNH TRÌNH")} {s.level}
        </small>
        <h1>
          {locale === "ja"
            ? user?.name
              ? user.name.split(" ").at(-1) + "さん、こんにちは"
              : "こんにちは"
            : tr("Chào") +
              " " +
              (user?.name?.split(" ").at(-1) || tr("bạn")) +
              ","}
          <br />
          <em>
            {tr("cùng học nhé")}
            <span>{locale === "ja" ? "。" : "."}</span>
          </em>
        </h1>
        <div className="row">
          <Link className="cta" href="/study/kaiwa">
            <Mic size={18} /> {tr("Kaiwa 15 phút")} <ArrowRight size={17} />
          </Link>
          {last && topics[last] && (
            <Link className="chip" href={pathFor(last)}>
              {tr("Học tiếp ·")} {tr(topics[last])}
            </Link>
          )}
        </div>
      </section>
      <div className="stats">
        {[
          {
            Icon: CalendarDays,
            title: "Mục tiêu hôm nay",
            v: n + " / " + s.goal + tr(" lượt"),
            to: "widget",
          },
          {
            Icon: Layers,
            title: "Thẻ đến hạn",
            v: due + tr(" thẻ"),
            to: "cards",
          },
          {
            Icon: BookMarked,
            title: "Sổ tay cá nhân",
            v: s.deck.length + tr(" mục"),
            to: "notes",
          },
        ].map(({ Icon, title, v, to }) => (
          <Link href={pathFor(to)} key={to} className="panel">
            <Icon />
            <div>
              <p>{tr(title)}</p>
              <h2>{v}</h2>
            </div>
          </Link>
        ))}
      </div>
      <div className={s.widget ? "dash-grid" : "stack"}>
        <section className="stack">
          <h2>{tr("Góc học tập")}</h2>
          <div className="tiles">
            {shortcuts.map(({ to, icon: Icon, label, desc }) => (
              <Link key={to} className="panel quick" href={pathFor(to)}>
                <Icon />
                <div>
                  <b>{tr(label)}</b>
                  <p>{tr(desc)}</p>
                </div>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </section>
        {s.widget && <Daily />}
      </div>
      <div className="row">
        <Link className="chip" href="/learn/battle">
          <Brain size={17} /> {tr("Đấu trí")}
        </Link>
        <Link href="/learn/rank">{tr("Xem bảng xếp hạng →")}</Link>
      </div>
    </>
  );
}
function Roadmap() {
  const tr = useTranslation();

  const { s, patch } = useStudy();
  return (
    <>
      <p>
        {tr(
          "Chọn một cấp làm mục tiêu. Kết quả của các bài đã hoàn thành được lưu trên trình duyệt này.",
        )}
      </p>
      {levels.map((l, i) => {
        const steps = [
          ["quiz", "Quiz từ vựng", "quiz " + l],
          [
            "read",
            "Đọc hiểu",
            "read · " +
              ["Ga tàu", "Cuối tuần", "Đổi lịch", "Mua sắm", "Chính sách"][i],
          ],
          [
            "listen",
            "Nghe hiểu",
            "listen · " +
              ["Ga tàu", "Cuối tuần", "Đổi lịch", "Mua sắm", "Chính sách"][i],
          ],
          ["test", "Thi thử", "test " + l],
        ];
        const count = steps.filter((t) => s.done.includes(t[2])).length;
        return (
          <section key={l} className="panel stack">
            <div className="row">
              <h2>
                {l} ·{" "}
                {tr(
                  [
                    "Nhập môn",
                    "Sơ cấp",
                    "Trung cấp",
                    "Trung cao cấp",
                    "Nâng cao",
                  ][i],
                )}
              </h2>
              <button
                className={s.level === l ? "selected" : "chip"}
                onClick={() => patch({ level: l })}
              >
                {s.level === l ? tr("Đang học") : tr("Chọn cấp này")}
              </button>
              <b>{count}/4</b>
            </div>
            <progress max={4} value={count} />
            <div className="row">
              {steps.map(([to, label, id]) => (
                <Link
                  className="chip"
                  href={
                    ["read", "listen"].includes(to)
                      ? pathFor(to) + "?quick=1"
                      : pathFor(to)
                  }
                  key={id}
                  onClick={() => patch({ level: l })}
                >
                  {s.done.includes(id) && <Check size={16} />}
                  {tr(label)}
                </Link>
              ))}
              {l === "N3" && (
                <>
                  <Link
                    className="chip"
                    href="/learn/n3?tab=exams20"
                    onClick={() => patch({ level: "N3" })}
                  >
                    {tr("20 Đề N3 (1.160 câu · có chữa)")}
                  </Link>
                  <Link
                    className="chip"
                    href="/learn/n3"
                    onClick={() => patch({ level: "N3" })}
                  >
                    {tr("Ôn & Luyện đề N3 (822 từ · 1.125 câu)")}
                  </Link>
                </>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
function Widget() {
  const tr = useTranslation();

  const { s } = useStudy();
  return (
    <>
      <Level />
      <Daily />
      <div className="panel stack">
        <h2>{tr("Nhật ký luyện tập")}</h2>
        {!s.log.length && (
          <Link href="/learn/quiz">{tr("Làm quiz đầu tiên →")}</Link>
        )}
        {s.log.slice(0, 30).map((l, i) => (
          <div key={i} className="row">
            <small>{l.date}</small>
            {/^(quiz|test|bjt) /.test(l.title)
              ? tr(topics[l.title.split(" ")[0] as Topic]) +
                " · " +
                l.title.split(" ")[1]
              : tr(l.title.replace(/^\w+ · /, ""))}{" "}
            · {l.score}/{l.total}
          </div>
        ))}
      </div>
    </>
  );
}
function Module({ topic: t }: { topic: Topic }) {
  switch (t) {
    case "kanji":
      return <Kanji />;
    case "kana":
      return <Kana />;
    case "analysis":
      return <Analysis />;
    case "verb":
      return <Verb />;
    case "cards":
      return <Cards />;
    case "read":
      return (
        <Suspense>
          <Reading>
            <Skills topic="read" />
          </Reading>
        </Suspense>
      );
    case "listen":
      return (
        <Suspense>
          <Listening>
            <Skills topic="listen" />
          </Listening>
        </Suspense>
      );
    case "talk":
    case "project":
    case "businessListen":
    case "shadow":
      return <Skills topic={t} />;
    case "quiz":
    case "test":
    case "bjt":
      return <Test topic={t} />;
    case "roadmap":
      return <Roadmap />;
    case "n3":
      return <N3Hub />;
    case "jpd316":
      return <Jpd316Studio />;
    case "widget":
      return <Widget />;
    case "assistant":
      return <Assistant />;
    case "settings":
      return <Settings />;
    case "rank":
      return <Ranking />;
    case "battle":
      return <Battle />;
    default:
      return <Library topic={t} />;
  }
}
export function Academy({ topic }: { topic: Topic | "dashboard" }) {
  const tr = useTranslation();

  const journal = useJournal(topic);
  return (
    <Study.Provider value={journal}>
      <div className="academy stack">
        {topic === "dashboard" ? (
          <Dashboard />
        ) : (
          <>
            {topic !== "listen" && topic !== "read" && topic !== "jpd316" && (
              <div className="title-line">
                <h1>{tr(topics[topic])}</h1>
              </div>
            )}
            <Module topic={topic} />
          </>
        )}
        {journal.message && (
          <div className="toast" role="status">
            {tr(journal.message)}
          </div>
        )}
      </div>
    </Study.Provider>
  );
}
