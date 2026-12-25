"use client";
import { useLocale, useTranslation } from "@/i18n/locale";
import { useEffect, useState, useRef } from "react";
import { Level, Save, Listen, useStudy, strip } from "./state";
import type { Character } from "./content";
import Link from "next/link";
type Point = [number, number];
type Strokes = Record<string, string[]>;
function candidates(ink: Point[][], paths: Strokes) {
  // Compare normalised start, middle and end points in stroke order.
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "path");
  function vector(lines: Point[][]) {
    const points = lines.flat(),
      xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]),
      x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y,
      k = Math.max(w, h, 1);
    return points.flatMap(([a, b]) => [
      (a - x - w / 2) / k,
      (b - y - h / 2) / k,
    ]);
  }
  const drawn = vector(
    ink.map((l) => [l[0], l[Math.floor(l.length / 2)], l[l.length - 1]]),
  );
  return Object.keys(paths)
    .filter((c) => paths[c].length === ink.length)
    .map((c) => {
      const v = vector(
        paths[c].map((d) => {
          svg.setAttribute("d", d);
          const len = svg.getTotalLength();
          return [0, 0.5, 1].map((i) => {
            const p = svg.getPointAtLength(len * i);
            return [p.x, p.y] as Point;
          });
        }),
      );
      return { c, cost: v.reduce((a, b, i) => a + (b - drawn[i]) ** 2, 0) };
    })
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 7)
    .map((r) => r.c);
}
export function Kanji() {
  const locale = useLocale();
  const caption = (c: Character) =>
    locale === "vi"
      ? c.vi
      : locale === "ja"
        ? c.read.split(/[,、・ ]/)[0].replace(/[-.]/g, "")
        : c.meaning.split(/[,;]/)[0];
  const tr = useTranslation();

  const { s, complete, notify } = useStudy(),
    [all, setAll] = useState<Character[]>([]),
    [paths, setPaths] = useState<Strokes>({}),
    [rads, setRads] = useState<string[][]>([]);
  const [query, search] = useState(""),
    [rad, setRad] = useState(0),
    [showRad, radMode] = useState(false),
    [current, choose] = useState("日"),
    [ink, draw] = useState<Point[][]>([]),
    [guide, trace] = useState(false),
    [matches, guess] = useState<string[]>([]),
    [limit, more] = useState(72),
    [sheet, add] = useState<string[]>([]),
    [err, error] = useState(false);
  const held = useRef(false);
  useEffect(() => {
    Promise.all(
      ["kanji", "strokes", "radicals"].map((k) =>
        fetch("/academy/" + k + ".json").then((r) => r.json()),
      ),
    )
      .then(([a, b, c]) => {
        setAll(a);
        setPaths(b);
        setRads(c);
      })
      .catch(() => error(true));
  }, []);
  if (!all.length)
    return (
      <p>
        {err
          ? tr("Không tải được dữ liệu Kanji. Hãy tải lại trang.")
          : tr("Đang mở kho Kanji…")}
      </p>
    );
  const q = strip(query),
    list = all.filter(
      (c) =>
        (rad ? c.rad === rad : q || c.level === s.level) &&
        (!q || strip([c.jp, c.vi, c.read, c.meaning].join(" ")).includes(q)),
    ),
    item = list.find((c) => c.jp === current) || list[0];
  function clear() {
    draw([]);
    guess([]);
  }
  function select(c: string) {
    choose(c);
    clear();
  }
  function xy(e: React.PointerEvent<SVGSVGElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 109) / r.width,
      ((e.clientY - r.top) * 109) / r.height,
    ];
  }
  return (
    <>
      <div className="row">
        <div
          onClick={() => {
            setRad(0);
            search("");
            clear();
            more(72);
          }}
        >
          <Level />
        </div>
        <button className="chip" onClick={() => radMode(!showRad)}>
          {tr("214 bộ thủ")} {showRad ? "−" : "+"}
        </button>
        {rad > 0 && (
          <button className="selected" onClick={() => setRad(0)}>
            {tr("Bộ")} {rads[rad - 1][0]} ×
          </button>
        )}
      </div>
      {showRad && (
        <div className="panel glyphs">
          {rads.map(([r, v], i) => (
            <button
              key={i}
              title={locale === "vi" ? v : tr("Bộ") + " " + (i + 1)}
              onClick={() => {
                setRad(i + 1);
                search("");
                radMode(false);
                clear();
              }}
            >
              {r}
              <small>{v || i + 1}</small>
            </button>
          ))}
        </div>
      )}
      <div className="two">
        <div className="panel stack">
          <h2>{tr("Tra chữ viết tay")}</h2>
          <p>
            {tr(
              "Viết theo thứ tự nét, sau đó chọn Tìm chữ. Kết quả gần đúng trong kho",
            )}{" "}
            {all.length} {tr("chữ.")}
          </p>
          <svg
            className="writing"
            viewBox="0 0 109 109"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              held.current = true;
              draw([...ink, [xy(e)]]);
            }}
            onPointerMove={(e) => {
              if (!held.current) return;
              const pt = xy(e);
              draw((old) => [
                ...old.slice(0, -1),
                [...old[old.length - 1], pt],
              ]);
            }}
            onPointerUp={() => (held.current = false)}
            onPointerCancel={() => (held.current = false)}
          >
            {guide &&
              item &&
              paths[item.jp].map((d, i) => (
                <path
                  key={item.jp + i}
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  opacity=".2"
                  strokeWidth="4"
                />
              ))}
            {ink.map((l, i) => (
              <polyline
                key={i}
                points={l.join(" ")}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
            ))}
          </svg>
          <div className="row">
            <button
              className="cta"
              disabled={!ink.length}
              onClick={() => {
                const results = candidates(ink, paths);
                guess(results);
                if (guide && results[0] === item?.jp) {
                  notify(tr("Đúng chữ mẫu!"));
                  complete("Viết Kanji", 1, 1);
                }
                if (!results.length)
                  notify(tr("Chưa tìm được chữ phù hợp. Hãy kiểm tra số nét."));
              }}
            >
              {tr("Tìm chữ ·")} {ink.length}
            </button>
            <button
              className="chip"
              onClick={() => {
                draw(ink.slice(0, -1));
                guess([]);
              }}
            >
              {tr("Hoàn tác")}
            </button>
            <button className="chip" onClick={clear}>
              {tr("Xóa")}
            </button>
            <button
              className={guide ? "selected" : "chip"}
              onClick={() => trace(!guide)}
            >
              {tr("Đồ nét")}
            </button>
          </div>
          <div className="row">
            {matches.map((ch) => (
              <button
                className="chip"
                key={ch}
                onClick={() => {
                  search(ch);
                  setRad(0);
                  select(ch);
                }}
              >
                {ch}
              </button>
            ))}
          </div>
          {item && (
            <div className="stack">
              <div className="row">
                <svg className="stroke" key={item.jp} viewBox="0 0 109 109">
                  {paths[item.jp].map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      stroke="currentColor"
                      strokeWidth="3.6"
                      fill="none"
                      pathLength="1"
                      style={{ animationDelay: i * 0.45 + "s" }}
                    />
                  ))}
                </svg>
                <div>
                  <h2>
                    {item.jp}
                    {locale !== "ja" && caption(item) && " · " + caption(item)}
                  </h2>
                  <p>
                    {item.level} · {item.count} {tr("nét · Bộ")}{" "}
                    {rads[item.rad - 1]?.[0]}
                  </p>
                  <p lang="ja">{item.read}</p>
                  {locale === "en" && caption(item) !== item.meaning && (
                    <p>{item.meaning}</p>
                  )}
                </div>
              </div>
              <div className="row">
                <Save
                  item={{ ...item, vi: item.vi || item.meaning, tag: "Kanji" }}
                />
                <Listen text={item.jp} />
                <button
                  className="chip"
                  onClick={() =>
                    add(
                      sheet.includes(item.jp)
                        ? sheet.filter((c) => c !== item.jp)
                        : [...sheet, item.jp],
                    )
                  }
                >
                  {sheet.includes(item.jp)
                    ? tr("Bỏ khỏi phiếu")
                    : tr("Thêm vào phiếu")}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="panel stack">
          <input
            placeholder={tr("Tìm mọi cấp bằng Kanji, kana hoặc âm Hán Việt")}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              more(72);
              clear();
            }}
          />
          <div className="row">
            <b>
              {list.length} {tr("chữ")}
            </b>
            <Link className="chip" href="/learn/cards">
              {tr("Ôn thẻ đã lưu")}
            </Link>
            <button
              className="chip"
              disabled={!sheet.length && !item}
              onClick={() => {
                window.print();
              }}
            >
              {tr("In / PDF ·")} {sheet.length || 1}
            </button>
          </div>
          <div className="glyphs">
            {list.slice(0, limit).map((c) => (
              <button
                key={c.jp}
                className={c === item ? "chosen" : ""}
                onClick={() => select(c.jp)}
              >
                {c.jp}
                <small title={caption(c)}>{caption(c)}</small>
              </button>
            ))}
          </div>
          {list.length > limit && (
            <button className="chip" onClick={() => more(limit + 72)}>
              {tr("Xem thêm")}
            </button>
          )}
          {!list.length && <p>{tr("Chưa có chữ phù hợp trong bộ lọc.")}</p>}
        </div>
      </div>
      <a href="/academy/credits.txt" target="_blank">
        {tr("Dữ liệu và giấy phép · KanjiVG, kanji-data, Unicode")}
      </a>
      <div className="print-kanji">
        <h1>{tr("BrSEgo · Phiếu luyện viết")}</h1>
        {(sheet.length ? sheet : [item?.jp]).map((c) => (
          <div key={c}>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i}>{i < 3 ? c : ""}</span>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
