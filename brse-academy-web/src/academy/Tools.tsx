"use client";
import { useTranslation } from "@/i18n/locale";
import { useEffect, useState } from "react";
import { languages, useLocale, setLocale, type Locale } from "@/i18n/locale";
import { useTheme } from "next-themes";
import api from "@/services/apiClient";
import { Level, Listen, useStudy } from "./state";
import Link from "next/link";
export function Settings() {
  const tr = useTranslation();

  const locale = useLocale();
  const { s, patch } = useStudy(),
    { setTheme, theme } = useTheme(),
    [voices, update] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const read = () =>
      update(synth.getVoices().filter((v) => /^ja/.test(v.lang)));
    read();
    synth.addEventListener("voiceschanged", read);
    return () => synth.removeEventListener("voiceschanged", read);
  }, []);
  return (
    <div className="tiles">
      <section className="panel stack">
        <h2>{tr("Giao diện")}</h2>
        <div className="row">
          {["light", "dark", "system"].map((t, i) => (
            <button
              aria-pressed={theme === t}
              className={theme === t ? "selected" : "chip"}
              key={t}
              onClick={() => setTheme(t)}
            >
              {tr(["Sáng", "Tối", "Theo máy"][i])}
            </button>
          ))}
        </div>
        <h2>{tr("Ngôn ngữ")}</h2>
        <div className="row">
          {(Object.keys(languages) as Locale[]).map((code) => (
            <button
              key={code}
              lang={code}
              aria-pressed={code === locale}
              className={locale === code ? "selected" : "chip"}
              onClick={() => setLocale(code)}
            >
              {languages[code]}
            </button>
          ))}
        </div>
        <label>{tr("Màu nhấn")}</label>
        <div className="row">
          {["#d84024", "#15628b", "#17695e", "#94432f"].map((c, i) => (
            <button
              className="chip"
              style={{ background: c, color: "white" }}
              key={c}
              onClick={() => patch({ accent: c })}
            >
              {tr(["Đỏ cam", "Biển", "Thông", "Gỗ"][i])}{" "}
              {s.accent === c ? "✓" : ""}
            </button>
          ))}
        </div>
        <label>
          {tr("Kiểu chữ Nhật")}
          <select
            value={s.font}
            onChange={(e) => patch({ font: e.target.value })}
          >
            {["inherit", "serif", "sans-serif", "monospace"].map((v, i) => (
              <option key={v} value={v}>
                {tr(["Mặc định", "Mincho", "Gothic", "Đơn cách"][i])}
              </option>
            ))}
          </select>
        </label>
        <h2 lang="ja">日本語を勉強する</h2>
        <label>
          {tr("Cỡ chữ ·")} {s.size}%
          <input
            type="range"
            min="90"
            max="120"
            step="5"
            value={s.size}
            onChange={(e) => patch({ size: +e.target.value })}
          />
        </label>
      </section>
      <section className="panel stack">
        <h2>{tr("Học tập")}</h2>
        <Level />
        <label>
          {tr("Mục tiêu mỗi ngày")}
          <select
            value={s.goal}
            onChange={(e) => patch({ goal: +e.target.value })}
          >
            {[5, 10, 15, 20, 30].map((n) => (
              <option value={n} key={n}>
                {n} {tr("lượt luyện")}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Giọng tiếng Nhật")}
          <select
            value={s.voice}
            onChange={(e) => patch({ voice: e.target.value })}
          >
            <option value="">{tr("Mặc định trên máy")}</option>
            {voices.map((v) => (
              <option key={v.voiceURI}>{v.name}</option>
            ))}
          </select>
        </label>
        <label>
          {tr("Tốc độ đọc")}
          <select
            value={s.rate}
            onChange={(e) => patch({ rate: Number(e.target.value) })}
          >
            {[0.5, 0.75, 1, 1.2, 1.5, 2].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </label>
        <div>
          <Listen text="毎日少しずつ勉強しましょう。" label={tr("Nghe thử")} />
        </div>
        <label>
          <input
            type="checkbox"
            checked={s.furigana}
            onChange={(e) => patch({ furigana: e.target.checked })}
          />{" "}
          {tr("Hiện cách đọc từ vựng")}
        </label>
        <label>
          <input
            type="checkbox"
            checked={s.widget}
            onChange={(e) => patch({ widget: e.target.checked })}
          />{" "}
          {tr("Hiện từ trong ngày ở dashboard")}
        </label>
        <p>
          {tr(
            "Giao diện và ngôn ngữ áp dụng cho toàn bộ trang web trên trình duyệt này.",
          )}
        </p>
      </section>
    </div>
  );
}
export function Assistant() {
  const locale = useLocale();
  const tr = useTranslation();

  const [input, set] = useState(""),
    [reply, answer] = useState(""),
    [busy, wait] = useState(false);
  return (
    <div className="panel stack">
      <h2>{tr("Hôm nay bạn muốn hỏi gì?")}</h2>
      <div className="row">
        {[
          "Phân biệt は và が",
          "Cách báo trễ tiến độ bằng kính ngữ",
          "Cho ví dụ với に応じて",
        ].map((q) => (
          <button className="chip" key={q} onClick={() => set(tr(q))}>
            {tr(q)}
          </button>
        ))}
      </div>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          wait(true);
          answer("");
          try {
            const r = await api.post(
              "/ai/tutor",
              { question: input, locale },
              { timeout: 45000 },
            );
            answer(r.data.text || tr("Chưa có câu trả lời."));
          } catch {
            answer(
              tr(
                "Chưa kết nối được trợ lý. Bạn có thể dùng mục Phân tích câu trên thiết bị.",
              ),
            );
          } finally {
            wait(false);
          }
        }}
      >
        <textarea
          placeholder={tr("Đặt câu hỏi bằng tiếng Việt hoặc tiếng Nhật")}
          value={input}
          onChange={(e) => set(e.target.value)}
          required
          maxLength={800}
        />
        <p>
          {tr(
            "Câu hỏi sẽ được gửi đến Gemini. Tránh nhập dữ liệu cá nhân và thông tin dự án mật.",
          )}
        </p>
        <div className="row">
          <button className="cta" disabled={busy}>
            {busy ? tr("Đang phân tích…") : tr("Hỏi trợ lý")}
          </button>
          <Link href="/learn/analysis">{tr("Phân tích câu")}</Link>
        </div>
      </form>
      {reply && (
        <div role="status" className="example whitespace-pre-wrap">
          {reply}
        </div>
      )}
    </div>
  );
}
type Rank = { name: string; me: boolean; xp: number; streak: number };
export function Ranking() {
  const tr = useTranslation();

  const [rows, set] = useState<Rank[]>(),
    [err, error] = useState(false);
  useEffect(() => {
    api
      .get("/gamification/ranking")
      .then((r) => set(r.data))
      .catch(() => error(true));
  }, []);
  return (
    <article className="panel stack">
      <div className="row">
        <h2>{tr("Top 20 · Tổng XP")}</h2>
        <Link className="cta" href="/learn/battle">
          {tr("Đấu trí →")}
        </Link>
      </div>
      {err
        ? tr("Không tải được bảng xếp hạng.")
        : !rows
          ? tr("Đang tải…")
          : !rows.length
            ? tr("Chưa có điểm.")
            : rows.map((r, i) => (
                <div key={i} className={"rank " + (r.me ? "example" : "")}>
                  <strong>{i + 1}</strong>
                  <b>
                    {r.name} {r.me ? tr("· Bạn") : ""}
                  </b>
                  <span>
                    {r.streak} {tr("ngày")}
                  </span>
                  <b>{r.xp} XP</b>
                </div>
              ))}
    </article>
  );
}
type Room = {
  status: string;
  idx: number;
  question: string;
  choices: string[];
  correct?: string;
  left: number;
  me: number;
  rival: number;
  bot: boolean;
};
export function Battle() {
  const tr = useTranslation();

  const { s, notify } = useStudy(),
    [room, set] = useState<Room>(),
    [selected, pick] = useState(""),
    [busy, lock] = useState(false);
  const active = !!room && !["finished", "missing"].includes(room.status);
  useEffect(() => {
    if (!active) return;
    let live = true,
      requesting = false;
    const timer = setInterval(async () => {
      if (requesting) return;
      requesting = true;
      try {
        const { data } = await api.get<Room>("/arena/state");
        if (live)
          set((old) =>
            old?.idx === data.idx &&
            old?.correct &&
            !data.correct &&
            data.status === "play"
              ? old
              : data,
          );
      } catch {
        if (live) {
          set(undefined);
          notify(tr("Đã mất kết nối phòng đấu."));
        }
      } finally {
        requesting = false;
      }
    }, 950);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [active, notify, tr]);
  async function join(solo: boolean) {
    lock(true);
    pick("");
    try {
      set((await api.post("/arena/join", { solo, level: s.level })).data);
    } catch {
      notify(tr("Chưa kết nối được phòng đấu."));
    } finally {
      lock(false);
    }
  }
  if (!active && room?.status !== "finished")
    return (
      <article className="panel stack">
        <h2>{tr("Đối kháng từ vựng")}</h2>
        <p>
          {tr(
            "5 câu · 10 giây mỗi câu. Trả lời đúng càng sớm càng nhiều điểm. Sau 10 giây chờ, máy sẽ vào đấu nếu chưa có đối thủ.",
          )}
        </p>
        <Level />
        <div className="row">
          <button disabled={busy} className="cta" onClick={() => join(false)}>
            {tr("Tìm đối thủ")}
          </button>
          <button disabled={busy} className="chip" onClick={() => join(true)}>
            {tr("Đấu với máy")}
          </button>
        </div>
      </article>
    );
  if (!room) return null;
  return (
    <article className="panel stack">
      {room.status === "waiting" ? (
        <p>{tr("Đang chờ người cùng cấp…")}</p>
      ) : (
        <h2>
          {tr("Bạn")} {room.me} — {room.rival}{" "}
          {room.bot ? tr("Máy") : tr("Đối thủ")}
        </h2>
      )}
      {room.status === "ready" && <p>{tr("Sẵn sàng…")}</p>}
      {room.status === "play" && (
        <>
          <small>
            {tr("Câu")} {room.idx + 1}/5 · {room.left} {tr("giây")}
          </small>
          <h2 lang="ja">{room.question}</h2>
          {room.choices.map((c) => (
            <button
              key={c}
              className={
                "answer " +
                (room.correct === c
                  ? "right"
                  : selected === room.idx + c
                    ? "selected"
                    : "")
              }
              disabled={!!room.correct || busy}
              onClick={async () => {
                lock(true);
                pick(room.idx + c);
                try {
                  const r = await api.post("/arena/answer", {
                    idx: room.idx,
                    value: c,
                  });
                  set(r.data);
                  if (r.data.correct === c)
                    window.dispatchEvent(new Event("brse-xp"));
                } catch {
                  notify(tr("Chưa ghi nhận câu trả lời."));
                } finally {
                  lock(false);
                }
              }}
            >
              {tr(c)}
            </button>
          ))}
        </>
      )}
      {room.status === "finished" && (
        <h2>
          {room.me === room.rival
            ? tr("Hòa")
            : room.me > room.rival
              ? tr("Bạn thắng!")
              : tr("Đối thủ thắng")}
        </h2>
      )}
      <div>
        <button
          className="chip"
          disabled={busy}
          onClick={() => {
            void api.post("/arena/leave").catch(() => {});
            set(undefined);
          }}
        >
          {active ? tr("Rời trận") : tr("Chơi tiếp")}
        </button>
      </div>
    </article>
  );
}
