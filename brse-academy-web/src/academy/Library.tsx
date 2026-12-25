"use client";
import { useTranslation } from "@/i18n/locale";
import { useState, useEffect } from "react";
import { words, grammar, particles, work, kana, roma, Entry } from "./content";
import { Save, Listen, Level, strip, useStudy, identity } from "./state";
import { useAuthStore } from "@/store/useAuthStore";
import Link from "next/link";
export function Kana() {
  const tr = useTranslation();

  const [kat, toggle] = useState(false),
    [hidden, hide] = useState(false),
    [pos, select] = useState(0);
  const chars = Array.from(kana, (c) =>
    kat && c !== "　" ? String.fromCharCode(c.charCodeAt(0) + 96) : c,
  );
  return (
    <>
      <div className="row">
        {["Hiragana", "Katakana"].map((t, i) => (
          <button
            key={t}
            className={kat === !!i ? "selected" : "chip"}
            onClick={() => toggle(!!i)}
          >
            {tr(t)}
          </button>
        ))}
        <button className="chip" onClick={() => hide(!hidden)}>
          {hidden ? tr("Hiện") : tr("Ẩn")} {tr("romaji")}
        </button>
      </div>
      <div className="two">
        <div className="panel glyphs kana">
          {chars.map((c, i) =>
            c === "　" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                onClick={() => select(i)}
                className={pos === i ? "chosen" : ""}
              >
                {c}
                <small>{hidden ? "" : roma[i]}</small>
              </button>
            ),
          )}
        </div>
        <div className="panel center pinned">
          <div className="giant" lang="ja">
            {chars[pos]}
          </div>
          <h2>{roma[pos]}</h2>
          <div className="row">
            <Listen text={chars[pos]} />
            <Save
              item={{
                jp: chars[pos],
                vi: roma[pos],
                read: roma[pos],
                level: "N5",
                tag: "Kana",
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
export function Library({ topic }: { topic: string }) {
  const tr = useTranslation();

  const { s, patch, notify } = useStudy(),
    [q, search] = useState(""),
    [extra, more] = useState(false),
    [draft, change] = useState(""),
    [meaning, translate] = useState("");
  const [reference, setRef] = useState<(Entry & { romaji?: string })[]>([]),
    [limit, moreRows] = useState(24),
    [loading, status] = useState("Đang tải…");
  const notebook = topic === "notes",
    level = ["words", "grammar"].includes(topic);
  useEffect(() => {
    if (!level && topic !== "analysis") return;
    fetch("/academy/" + (topic === "grammar" ? "grammar" : "vocab") + ".json")
      .then((r) => r.json())
      .then((rows) => {
        setRef(rows);
        status("");
      })
      .catch(() => status(tr("Không tải được kho mở rộng.")));
  }, [level, topic, tr]);
  const account = useAuthStore((a) => a.user?.id);
  const [kaiwa] = useState<Entry[]>(() => {
    if (notebook && account)
      try {
        const notes =
          JSON.parse(localStorage.getItem("brsego.kaiwa.v1." + account) || "{}")
            .notes || [];
        return notes.map((e: { text: string; hint: string }) => ({
          jp: e.text,
          vi: e.hint || tr("Câu đã tạo"),
          level: "Kaiwa",
          read: "",
          tag: "Kaiwa",
        }));
      } catch {}
    return [];
  });
  const data = notebook
    ? [
        ...s.deck,
        ...kaiwa.filter(
          (n) => !s.deck.some((x) => identity(x) === identity(n)),
        ),
      ]
    : topic === "particles"
      ? particles
      : topic === "grammar"
        ? grammar
        : topic === "accent" || topic === "words"
          ? words
          : work.filter(
              (e) =>
                e.level ===
                (topic === "business" ? "敬語" : topic === "it" ? "IT" : "BJT"),
            );
  const filtered = data.filter((x) =>
    q
      ? strip(
          [x.jp, x.read, x.vi, tr(x.vi), x.example, x.tag].join(" "),
        ).includes(strip(q))
      : !level || x.level === s.level,
  );
  const list =
    level && extra
      ? reference.filter(
          (e) =>
            e.level === s.level &&
            (!q ||
              strip([e.jp, e.vi, e.read, e.romaji].join(" ")).includes(
                strip(q),
              )),
        )
      : filtered;
  return (
    <>
      {notebook && (
        <form
          className="panel row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim() || !meaning.trim()) return;
            patch({
              deck: [
                {
                  jp: draft.trim(),
                  vi: meaning.trim(),
                  read: "",
                  level: s.level,
                  tag: "Tự tạo",
                  due: 0,
                  interval: 0,
                },
                ...s.deck.filter(
                  (x) => x.jp !== draft.trim() || x.tag !== "Tự tạo",
                ),
              ],
            });
            change("");
            translate("");
            search("");
          }}
        >
          <input
            required
            placeholder={tr("Từ hoặc câu tiếng Nhật")}
            value={draft}
            onChange={(e) => change(e.target.value)}
          />
          <input
            required
            placeholder={tr("Nghĩa hoặc ghi chú")}
            value={meaning}
            onChange={(e) => translate(e.target.value)}
          />
          <button className="cta">{tr("Lưu thẻ")}</button>
          <Link className="chip" href="/learn/cards">
            {tr("Ôn tập")}
          </Link>
          <a
            className="chip"
            download="brsego.json"
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(JSON.stringify(data))
            }
          >
            {tr("Xuất JSON")}
          </a>
          <label className="chip cursor-pointer relative">
            {tr("Nhập JSON")}
            <input
              type="file"
              className="sr-only"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 3000000)
                    return notify(tr("Tệp vượt quá 3 MB."));
                  const rows = JSON.parse(await file.text());
                  if (!Array.isArray(rows) || rows.length > 10000)
                    throw Error();
                  const saved = new Set(s.deck.map(identity));
                  const fresh = [];
                  for (const row of rows) {
                    if (
                      !row ||
                      typeof row.jp !== "string" ||
                      typeof row.vi !== "string" ||
                      !row.jp.trim() ||
                      !row.vi.trim()
                    )
                      throw Error();
                    const entry = {
                      jp: row.jp.trim(),
                      vi: row.vi.trim(),
                      read: typeof row.read === "string" ? row.read : "",
                      tag: typeof row.tag === "string" ? row.tag : "Tự tạo",
                      level:
                        typeof row.level === "string" ? row.level : s.level,
                      example:
                        typeof row.example === "string"
                          ? row.example
                          : undefined,
                      due:
                        Number.isSafeInteger(row.due) &&
                        row.due > 0 &&
                        row.due < 8640000000000000
                          ? row.due
                          : 0,
                      interval:
                        Number.isInteger(row.interval) && row.interval > 0
                          ? Math.min(row.interval, 3650)
                          : 0,
                    };
                    const key = identity(entry);
                    if (!saved.has(key)) {
                      saved.add(key);
                      fresh.push(entry);
                    }
                  }
                  if (fresh.length) patch({ deck: [...fresh, ...s.deck] });
                  notify(tr("Đã thêm ") + fresh.length + tr(" thẻ mới."));
                } catch {
                  notify(tr("Tệp không hợp lệ. Mỗi thẻ cần có jp và vi."));
                }
              }}
            />
          </label>
        </form>
      )}
      <input
        placeholder={
          extra
            ? tr(
                "Tìm trong cấp hiện tại theo tiếng Nhật, romaji hoặc tiếng Anh",
              )
            : tr("Tìm theo tiếng Nhật, cách đọc hoặc nghĩa tiếng Việt")
        }
        value={q}
        onChange={(e) => {
          search(e.target.value);
          moreRows(24);
        }}
      />
      {level && (
        <div className="row" onClick={() => search("")}>
          <Level />
          {["Cơ bản · VI", "Mở rộng · EN"].map((label, i) => (
            <button
              key={label}
              className={!!i === extra ? "selected" : "chip"}
              onClick={() => {
                more(!!i);
                moreRows(24);
              }}
            >
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {topic === "accent" && (
        <p>
          {tr(
            "Đường cao độ theo cách đọc Tokyo. Số 0 chỉ âm bằng. Số khác chỉ vị trí hạ giọng sau mora tương ứng. Dấu + là trợ từ đi sau.",
          )}
        </p>
      )}
      {level && (
        <p>
          {extra && loading ? tr(loading) : list.length + tr(" mục")} ·{" "}
          {extra ? (
            <a href="/academy/credits.txt" target="_blank">
              {tr("Nguồn OpenJLPT · CC BY-SA 4.0")}
            </a>
          ) : (
            tr("BrSEgo · Cấp độ tham khảo")
          )}
        </p>
      )}
      <div className="tiles">
        {list.slice(0, limit).map((x, i) => (
          <article className="panel stack" key={identity(x) + i}>
            <small>
              {x.level} · {x.tag && tr(x.tag)}
            </small>
            <h2 lang="ja">{x.jp}</h2>
            {(s.furigana || topic !== "words") && x.read && <p>{tr(x.read)}</p>}
            <b>{x.tag === "Tự tạo" || x.tag === "Kaiwa" ? x.vi : tr(x.vi)}</b>
            {topic === "accent" && <Pitch x={x} />}
            {x.example && (
              <p className="example" lang="ja">
                {x.example}
              </p>
            )}
            <div className="row">
              <Listen
                text={
                  x.example &&
                  ["grammar", "particles", "business"].includes(topic)
                    ? x.example
                    : x.jp
                }
              />
              <Save item={x} />
              {x.example && (
                <Link
                  className="chip"
                  href={"/learn/analysis?text=" + encodeURIComponent(x.example)}
                >
                  {tr("Phân tích")}
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
      {list.length > limit && (
        <button className="chip" onClick={() => moreRows(limit + 24)}>
          {tr("Xem thêm 24 mục")}
        </button>
      )}
      {!list.length && !(level && extra && loading) && (
        <div className="panel">
          {tr("Chưa có mục phù hợp.")}{" "}
          <Link href="/learn/words">{tr("Mở kho từ vựng →")}</Link>
        </div>
      )}
    </>
  );
}
function Pitch({ x }: { x: Entry }) {
  const p = x.pitch || 0;
  return (
    <div className="pitch">
      {[...(x.read.match(/.[ゃゅょぁぃぅぇぉ]?/gu) || []), "+"].map((ch, i) => (
        <span
          key={i}
          className={(p === 1 ? i === 0 : i > 0 && (!p || i < p)) ? "high" : ""}
        >
          {ch}
        </span>
      ))}
      <b>〔{p}〕</b>
    </div>
  );
}
const conjugations = [
  ["書く", "書きます", "書いて", "書いた", "書かない", "書ける", "書こう"],
  ["行く", "行きます", "行って", "行った", "行かない", "行ける", "行こう"],
  ["読む", "読みます", "読んで", "読んだ", "読まない", "読める", "読もう"],
  ["話す", "話します", "話して", "話した", "話さない", "話せる", "話そう"],
  ["買う", "買います", "買って", "買った", "買わない", "買える", "買おう"],
  ["待つ", "待ちます", "待って", "待った", "待たない", "待てる", "待とう"],
  ["帰る", "帰ります", "帰って", "帰った", "帰らない", "帰れる", "帰ろう"],
  [
    "食べる",
    "食べます",
    "食べて",
    "食べた",
    "食べない",
    "食べられる",
    "食べよう",
  ],
  ["見る", "見ます", "見て", "見た", "見ない", "見られる", "見よう"],
  ["する", "します", "して", "した", "しない", "できる", "しよう"],
  ["来る", "来ます", "来て", "来た", "来ない", "来られる", "来よう"],
];
export function Verb() {
  const tr = useTranslation();

  const [v, set] = useState(0);
  return (
    <>
      <div className="row">
        {conjugations.map(([w], i) => (
          <button
            key={w}
            className={i === v ? "selected" : "chip"}
            onClick={() => set(i)}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="tiles">
        {conjugations[v].map((w, i) => (
          <div className="panel stack" key={w}>
            <small>
              {tr(
                [
                  "Từ điển",
                  "Lịch sự",
                  "Thể て",
                  "Quá khứ",
                  "Phủ định",
                  "Khả năng",
                  "Ý chí",
                ][i],
              )}
            </small>
            <h2 lang="ja">{w}</h2>
            <Listen text={w} />
          </div>
        ))}
      </div>
    </>
  );
}
export function Analysis() {
  const tr = useTranslation();

  const [text, write] = useState(
      () =>
        new URLSearchParams(location.search).get("text") ||
        "電車で学校に行きます。",
    ),
    [sentence, parse] = useState(text);
  const [dictionary, setDictionary] = useState<Entry[]>([]);
  useEffect(() => {
    fetch("/academy/vocab.json")
      .then((r) => r.json())
      .then(setDictionary)
      .catch(() => {});
  }, []);
  const dict = [...words, ...work, ...particles, ...grammar, ...dictionary];
  const tokens = Array.from(
    new Intl.Segmenter("ja", { granularity: "word" }).segment(sentence),
    (e) => e.segment,
  );
  return (
    <>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          parse(text);
        }}
      >
        <textarea
          required
          value={text}
          onChange={(e) => write(e.target.value)}
          maxLength={400}
        />
        <div className="row">
          <button className="cta">{tr("Tách câu")}</button>
          <Listen text={sentence} />
          <Link className="chip" href="/learn/assistant">
            {tr("Hỏi trợ lý")}
          </Link>
        </div>
      </form>
      <p>
        {tr(
          "Phân tách trên thiết bị. Nghĩa và vai trò gợi ý được tra theo kho từ hiện có.",
        )}
      </p>
      <div className="tiles">
        {tokens
          .filter((t) => t.trim() && !/[。、！？]/.test(t))
          .map((t, i) => {
            const x = dict.find((z) => z.jp === t);
            return (
              <div className="panel stack" key={i}>
                <h2 lang="ja">{t}</h2>
                <p>
                  {x
                    ? tr(x.tag || "") + " · " + tr(x.vi)
                    : tr(
                        (
                          {
                            ます: "Đuôi lịch sự",
                            ました: "Quá khứ lịch sự",
                            学生: "Học sinh, sinh viên",
                            行き: "Gốc ます của 行く",
                            私: "Tôi",
                          } as Record<string, string>
                        )[t] || "Chưa có trong kho",
                      )}
                </p>
                {x && <Save item={x} />}
              </div>
            );
          })}
      </div>
    </>
  );
}
