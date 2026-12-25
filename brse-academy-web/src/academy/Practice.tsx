"use client";
import { useLocale, useTranslation } from "@/i18n/locale";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { StudyModeTabs, FLASHCARD_TABS, QUIZ_TABS } from "@/components/shared/StudyModeTabs";
import {
  Level,
  Listen,
  Recorder,
  Save,
  useStudy,
  shuffle,
  identity,
} from "./state";
import { passages, dialogues, words, grammar, work, Entry } from "./content";
export function Skills({ topic }: { topic: string }) {
  const tr = useTranslation();

  const business = topic === "businessListen",
    conversation = topic === "talk" || topic === "project",
    shadow = topic === "shadow";
  const list = conversation
    ? topic === "talk"
      ? [
          [
            "Chuyện hôm nay",
            "今日はどんな一日でしたか。",
            "Hôm nay của bạn thế nào?",
            "朝、電車に乗り遅れましたが、授業には間に合いました。",
            "Sáng nay mình lỡ tàu nhưng vẫn đến lớp kịp.",
          ],
          [
            "Họp đầu ngày",
            "昨日の進捗と今日の予定を教えてください。",
            "Bạn cho biết tiến độ hôm qua và kế hoạch hôm nay nhé.",
            "昨日はログイン画面を修正しました。今日は動作を確認します。",
            "Hôm qua tôi đã sửa màn hình đăng nhập. Hôm nay tôi sẽ kiểm tra hoạt động của màn hình này.",
          ],
          ...dialogues.slice(0, 3),
        ]
      : dialogues.slice(3)
    : passages.filter((x) => business === (x[0] === "BJT"));
  const { s, complete, notify } = useStudy(),
    [index, select] = useState(
      conversation || business
        ? 0
        : Math.max(
            0,
            list.findIndex((a) => a[0] === s.level),
          ),
    ),
    [show, reveal] = useState(false),
    [answer, set] = useState(""),
    [blind, hide] = useState(false);
  const row = list[index],
    jp = conversation ? row[1] : row[2],
    vi = conversation ? row[2] : row[3],
    label = conversation ? row[0] : row[1],
    title = topic + " · " + label;
  const options = row.slice(5);
  if (options.length) options.push(...options.splice(0, (index + 1) % 3));
  return (
    <>
      <StudyModeTabs items={FLASHCARD_TABS} />
      <div className="row">
        {list.map((x, i) => (
          <button
            className={i === index ? "selected" : "chip"}
            key={x[0] + i}
            onClick={() => {
              window.speechSynthesis?.cancel();
              select(i);
              reveal(false);
              set("");
              hide(false);
            }}
          >
            {conversation ? tr(x[0]) : x[0] + " · " + tr(x[1])}
          </button>
        ))}
      </div>
      <article className="panel stack" key={index}>
        <small>{tr(label)}</small>
        {(topic === "read" || show || conversation || shadow) && !blind && (
          <h2 lang="ja">{jp}</h2>
        )}
        <div className="row">
          <Listen
            text={jp}
            label={conversation ? tr("Nghe đối phương") : tr("Nghe mẫu")}
          />
          <button className="chip" onClick={() => reveal(!show)}>
            {show
              ? tr("Thu gọn")
              : conversation
                ? tr("Gợi ý trả lời")
                : tr("Xem lời và nghĩa")}
          </button>
          {(shadow || conversation) && (
            <button className="chip" onClick={() => hide(!blind)}>
              {blind ? tr("Hiện chữ") : tr("Che chữ")}
            </button>
          )}
        </div>
        {show && tr(vi) !== jp && <p>{tr(vi)}</p>}
        {conversation && show && (
          <div className="example stack">
            {!blind && <h2 lang="ja">{row[3]}</h2>}
            {tr(row[4]) !== row[3] && <p>{tr(row[4])}</p>}
            <Listen text={row[3]} />
          </div>
        )}
        {conversation || shadow ? (
          <>
            <p>
              {shadow
                ? tr("Nghe một lượt, sau đó bắt chước nhịp câu và ghi lại.")
                : tr("Ghi âm câu trả lời của bạn rồi đối chiếu với gợi ý.")}
            </p>
            <Recorder />
            <div className="row">
              <Save
                item={{
                  jp: conversation ? row[3] : jp,
                  vi: conversation ? row[4] : vi,
                  read: "",
                  tag: label,
                  level: conversation ? "Kaiwa" : row[0],
                }}
              />
              <button
                className="chip"
                disabled={answer !== ""}
                onClick={() => {
                  complete(title, 1, 1);
                  set("done");
                  notify(tr("Đã ghi nhận buổi luyện."));
                }}
              >
                {answer ? tr("Đã luyện") : tr("Hoàn thành")}
              </button>
            </div>
          </>
        ) : (
          <>
            <b>{tr(row[4])}</b>
            {options.map((o) => (
              <button
                className={
                  "answer " +
                  (answer
                    ? o === row[5]
                      ? "right"
                      : o === answer
                        ? "wrong"
                        : ""
                    : "")
                }
                key={o}
                disabled={!!answer}
                onClick={() => {
                  set(o);
                  complete(title, Number(o === row[5]), 1);
                  reveal(true);
                }}
              >
                {tr(o)}
              </button>
            ))}
            {answer && (
              <p role="status">
                {answer === row[5]
                  ? tr("Chính xác!")
                  : tr("Đáp án đúng là ") + tr(row[5])}
              </p>
            )}
          </>
        )}
      </article>
    </>
  );
}
import { useClock } from "./state";
export function Cards() {
  const locale = useLocale();
  const tr = useTranslation();

  const now = useClock();
  const { s, patch, complete } = useStudy(),
    [all, toggle] = useState(false),
    [reverse, swap] = useState(false),
    [back, flip] = useState(false),
    [seen, mark] = useState<string[]>([]),
    [hits, score] = useState(0);
  const deck = s.deck.filter(
      (x) => (all || x.due <= now) && !seen.includes(identity(x)),
    ),
    x = deck[0];
  function grade(ok: boolean) {
    if (!x || !back) return;
    const interval = ok ? Math.max(1, Math.round(x.interval * 2.4)) : 0;
    patch({
      deck: s.deck.map((c) =>
        c === x
          ? {
              ...c,
              interval,
              due: Date.now() + (ok ? interval * 86400000 : 600000),
            }
          : c,
      ),
    });
    mark([...seen, identity(x)]);
    flip(false);
    score(hits + Number(ok));
    if (deck.length === 1)
      complete("Thẻ cá nhân", hits + Number(ok), seen.length + 1);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        !x ||
        (e.target instanceof HTMLButtonElement &&
          e.code === "Space" &&
          e.target.classList.contains("face"))
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        flip(!back);
      }
      if (e.key === "z") grade(true);
      if (e.key === "x") grade(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <StudyModeTabs items={FLASHCARD_TABS} />
      <div className="row">
        <button
          className="chip"
          onClick={() => {
            toggle(!all);
            mark([]);
            score(0);
            flip(false);
          }}
        >
          {all ? tr("Chỉ xem đến hạn") : tr("Ôn tất cả")}
        </button>
        <button
          className="chip"
          onClick={() => {
            swap(!reverse);
            flip(false);
          }}
        >
          {reverse ? tr("VI → JP") : tr("JP → VI")}
        </button>
        <Link href="/learn/notes">
          {tr("Sổ tay (")}
          {s.deck.length})
        </Link>
      </div>
      {x ? (
        <article className="panel center stack">
          <small>
            {tr("Còn")} {deck.length} {tr("thẻ ·")} {x.tag && tr(x.tag)}
          </small>
          <button className="face" onClick={() => flip(!back)}>
            {back !== reverse
              ? x.tag === "Tự tạo" || x.tag === "Kaiwa"
                ? x.vi
                : tr(x.vi)
              : x.jp}
            {back && (
              <p>
                {x.read}　{x.example}
              </p>
            )}
          </button>
          <p>{tr("Chạm thẻ hoặc nhấn Space để lật")}</p>
          <div className="row">
            <Listen text={x.jp} />
            {back && (
              <>
                <button className="chip" onClick={() => grade(false)}>
                  {tr("X · Ôn sau 10 phút")}
                </button>
                <button className="cta" onClick={() => grade(true)}>
                  {tr("Z · Đã nhớ")}
                </button>
              </>
            )}
          </div>
        </article>
      ) : (
        <div className="panel stack">
          <h2>
            {seen.length
              ? tr("Đã nhớ ") + hits + "/" + seen.length + tr(" thẻ")
              : tr("Chưa có thẻ đến hạn")}
          </h2>
          {s.deck.length > 0 && (
            <p>
              {tr("Lần ôn tiếp theo ·")}{" "}
              {new Date(Math.min(...s.deck.map((x) => x.due))).toLocaleString(
                locale,
              )}
            </p>
          )}
          <Link href="/learn/words">{tr("Thêm từ vào sổ tay →")}</Link>
        </div>
      )}
    </>
  );
}
type Question = {
  text: string;
  correct: string;
  choices: string[];
  hint: string;
  reading?: boolean;
  audio?: string;
  entry?: Entry;
};
function makeSet(topic: string, l: string) {
  const bjt = topic === "bjt",
    exam = bjt || topic === "test";
  const pool = bjt
    ? work.filter((x) => x.level === "BJT")
    : words.filter((x) => x.level === l);
  const forms = bjt
    ? work.filter((x) => x.level === "敬語")
    : grammar.filter((x) => x.level === l);
  const question = (x: Entry, group: Entry[], idx: number): Question => {
    const reverse = idx % 3 === 1,
      read = idx % 3 === 2 && group === pool,
      field = reverse ? "jp" : read ? "read" : "vi";
    // Different words can have the same reading, such as 雨 and 飴.
    const others = [...new Set(group.map((y) => y[field]))].filter(
      (value) => value && value !== x[field],
    );
    const choices = shuffle([x[field], ...shuffle(others).slice(0, 3)]);
    return {
      text: reverse ? x.vi : x.jp,
      reading: read,
      correct: x[field],
      choices,
      hint: x.example || "",
      entry: x,
    };
  };
  const qs = shuffle(pool)
    .slice(0, exam ? 5 : 8)
    .map((x, i) => question(x, pool, i));
  if (exam) {
    qs.push(
      ...shuffle(forms)
        .slice(0, 3)
        .map((x, i) => question(x, forms, i)),
    );
    for (const r of passages.filter((x) => x[0] === (bjt ? "BJT" : l)))
      qs.push({
        text: r[4],
        audio: r[2],
        correct: r[5],
        choices: shuffle(r.slice(5)),
        hint: r[3],
      });
  }
  return qs;
}
export function Test({ topic }: { topic: string }) {
  const tr = useTranslation();

  const describe = (item: Question) =>
    item.entry
      ? [item.entry.jp, tr(item.entry.read), tr(item.entry.vi), item.hint]
          .filter(Boolean)
          .join(" · ")
      : [item.audio, tr(item.hint)].join(" ");
  const prompt = (item: Question) =>
    (item.reading ? tr("Cách đọc của") + " " : "") + tr(item.text);
  const { s, complete } = useStudy(),
    [questions, start] = useState<Question[]>([]),
    [answers, record] = useState<string[]>([]),
    [finished, end] = useState(false),
    [seconds, time] = useState(0),
    [selected, pick] = useState("");
  const exam = topic !== "quiz",
    idx = answers.length,
    q = questions[idx],
    score = answers.filter((a, i) => a === questions[i].correct).length,
    committed = useRef(false);
  useEffect(() => {
    if (!questions.length || finished || !exam) return;
    const deadline = Date.now() + questions.length * 30000;
    const tick = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      time(left);
      if (!left) end(true);
    }, 250);
    return () => clearInterval(tick);
  }, [questions, finished, exam]);
  useEffect(() => {
    if (finished && !committed.current) {
      committed.current = true;
      complete(
        topic + " " + (topic === "bjt" ? "BJT" : s.level),
        score,
        questions.length,
      );
    }
  }, [finished, complete, questions, score, topic, s.level]);
  if (!questions.length)
    return (
      <>
        {topic === "quiz" && <StudyModeTabs items={QUIZ_TABS} />}
        {topic !== "bjt" && <Level />}
        <div className="panel stack">
          <h2>
            {exam ? tr("Bài thi ngắn tự luyện") : tr("Từ vựng · ") + s.level}
          </h2>
          <p>
            {exam
              ? tr(
                  "Từ vựng, ngữ pháp và nghe hiểu. Thời gian tính chung, trung bình 30 giây mỗi câu. Nội dung do BrSEgo biên soạn, không quy đổi thành điểm thi chính thức.",
                )
              : tr(
                  "8 câu luyện nghĩa và cách đọc. Xem giải thích ngay sau khi chọn.",
                )}
          </p>
          <div>
            <button
              className="cta"
              onClick={() => {
                const set = makeSet(topic, s.level);
                time(set.length * 30);
                start(set);
              }}
            >
              {tr("Bắt đầu")}
            </button>
          </div>
        </div>
      </>
    );
  if (finished)
    return (
      <>
        <div className="panel row">
          <h2>
            {tr("Kết quả ·")} {score}/{questions.length}
          </h2>
          <button
            className="cta"
            onClick={() => {
              start([]);
              record([]);
              pick("");
              end(false);
              committed.current = false;
            }}
          >
            {tr("Làm lại")}
          </button>
        </div>
        {questions.map((x, i) => (
          <article className="panel stack" key={i}>
            <b>
              {i + 1}. {prompt(x)} ·{" "}
              {answers[i] === x.correct ? tr("Đúng") : tr("Cần ôn")}
            </b>
            <p>
              {tr("Bạn chọn")} {tr(answers[i] || "—")} {tr("· Đáp án")}{" "}
              {tr(x.correct)}
            </p>
            <p>{describe(x)}</p>
            {x.entry && (
              <div>
                <Save item={x.entry} />
              </div>
            )}
          </article>
        ))}
      </>
    );
  if (!q) return null;
  return (
    <article className="panel stack">
      <small>
        {tr("Câu")} {idx + 1} / {questions.length}{" "}
        {exam
          ? " · " +
            Math.floor(seconds / 60) +
            ":" +
            String(seconds % 60).padStart(2, "0")
          : ""}
      </small>
      <progress max={questions.length} value={idx + 1} />
      <h2>{prompt(q)}</h2>
      {q.audio && <Listen text={q.audio} label={tr("Nghe đoạn văn")} />}
      {q.choices.map((c) => (
        <button
          key={idx + ":" + c}
          disabled={!exam && !!selected}
          className={
            "answer " +
            (!exam && selected && c === q.correct
              ? "right"
              : c === selected
                ? exam
                  ? "selected"
                  : "wrong"
                : "")
          }
          onClick={() => pick(c)}
        >
          {tr(c)}
        </button>
      ))}
      {selected && !exam && <p>{describe(q)}</p>}
      <div>
        <button
          className="cta"
          disabled={!selected}
          onClick={() => {
            record([...answers, selected]);
            pick("");
            if (idx + 1 === questions.length) end(true);
          }}
        >
          {idx + 1 === questions.length ? tr("Nộp bài") : tr("Tiếp theo")}
        </button>
      </div>
    </article>
  );
}
