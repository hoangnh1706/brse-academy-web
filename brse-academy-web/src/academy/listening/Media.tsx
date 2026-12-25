import { useEffect, useRef, useState } from "react";
import {
  Pause,
  Play,
  Repeat1,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  ListMusic,
} from "lucide-react";
import api from "@/services/apiClient";
import { useStudy } from "../state";
import { useAuthStore } from "@/store/useAuthStore";
import { useText, clock, type Recordings, type Clip } from "./model";
import Image from "next/image";

export const request = (query: string, signal?: AbortSignal) =>
  api.get("/api/listening" + (query ? "?" + query : ""), {
    baseURL: location.origin,
    responseType: query ? "blob" : "json",
    timeout: 30000,
    signal,
  });
export const requestTranscript = (id: string, signal?: AbortSignal) =>
  api.get("/api/listening", {
    baseURL: location.origin,
    params: { transcript: id },
    timeout: 15000,
    signal,
  });
function useAsset(query: string) {
  const [asset, save] = useState({ key: "", url: "" }),
    [count, refresh] = useState(0);
  useEffect(() => {
    let url = "";
    const c = new AbortController();
    request(query, c.signal)
      .then((res) => {
        if (c.signal.aborted) return;
        url = URL.createObjectURL(res.data);
        save({ key: query, url });
      })
      .catch(() => {
        if (!c.signal.aborted) save({ key: query, url: "error" });
      });
    return () => {
      c.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [query, count]);
  return {
    url: asset.key === query ? asset.url : "",
    retry: () => {
      save({ key: "", url: "" });
      refresh(count + 1);
    },
  };
}
function Page({ clip, zoom }: { clip: Clip; zoom: boolean }) {
  const [n, from = 0, to = 100, left = 0, right = 100] = clip;
  const { url, retry } = useAsset("page=" + n),
    t = useText();
  if (url === "error")
    return (
      <button onClick={retry} className="rd-btn">
        {t("Tải lại trang", "再読み込み", "Reload page")}
      </button>
    );
  return (
    <div
      className="ls-sheet"
      style={{
        width: zoom ? "175%" : "100%",
        aspectRatio: "1 / " + (1.376 * (to - from)) / (right - left),
      }}
    >
      {url ? (
        <Image
          unoptimized
          width={1272}
          height={1750}
          style={{
            width: 10000 / (right - left) + "%",
            transform: "translate(-" + left + "%, -" + from + "%)",
          }}
          alt={t("Trang sách ", "教材のページ ", "Textbook page ") + n}
          src={url}
        />
      ) : (
        <p>{t("Đang tải…", "読み込み中…", "Loading…")}</p>
      )}
    </div>
  );
}
export function Pages({ clips }: { clips: Clip[] }) {
  const [zoom, set] = useState(false),
    t = useText();
  return (
    <>
      <div className="ls-pagebar">
        <span>
          {t("Trang", "ページ", "Page")} {clips.map((c) => c[0]).join(" · ")}
        </span>
        <button className="rd-link" onClick={() => set(!zoom)}>
          {zoom ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
          {zoom
            ? t("Thu nhỏ", "縮小", "Zoom out")
            : t("Phóng to", "拡大", "Zoom in")}
        </button>
      </div>
      <div className="ls-scroll">
        {clips.map((clip) => (
          <Page key={clip[0]} clip={clip} zoom={zoom} />
        ))}
      </div>
    </>
  );
}

type PlayerProps = {
  l: Recordings[number];
  list: Recordings;
  change: (id: string) => void;
  onTimeChange?: (seconds: number) => void;
  seekRequest?: { time: number; play: boolean; nonce: number } | null;
};
export function ListeningPlayer({
  l,
  list,
  change,
  onTimeChange,
  seekRequest,
}: PlayerProps) {
  const t = useText(),
    { s, patch, notify } = useStudy(),
    account = useAuthStore((a) => a.user?.id);
  const audio = useRef<HTMLAudioElement>(null),
    autoStart = useRef(false);
  const { url, retry } = useAsset("audio=" + l.id);
  const [rate, setRate] = useState(s.rate),
    [active, play] = useState(false),
    [time, seek] = useState(0),
    [loop, repeat] = useState(false),
    [auto, advance] = useState(l.cd === 2);
  const [segment, mark] = useState<{
    id: string;
    a: number;
    b?: number;
  } | null>(null);
  const ab = segment?.id === l.id ? segment : null;
  const index = list.indexOf(l),
    next = list[index + 1],
    prev = list[index - 1];
  const key = "brse.listen." + account + "." + l.id;
  const ready = !!url && url !== "error";
  const current = ready ? time : 0;
  function start() {
    const el = audio.current;
    if (!el) return;
    el.playbackRate = rate;
    el.play().catch((e) => {
      if (e.name !== "AbortError")
        notify(
          t(
            "Nhấn phát để nghe tiếp.",
            "再生を押してください。",
            "Press play to continue.",
          ),
        );
    });
  }
  function move(seconds: number) {
    if (!audio.current || !ready) return;
    audio.current.currentTime = Math.max(0, Math.min(seconds, l.seconds));
    seek(audio.current.currentTime);
    onTimeChange?.(audio.current.currentTime);
  }
  function setLoop() {
    if (!ab) {
      repeat(false);
      advance(false);
      mark({ id: l.id, a: current });
      return;
    }
    if (ab.b !== undefined) {
      mark(null);
      return;
    }
    if (current < ab.a + 0.3) {
      notify(
        t(
          "Chọn mốc B sau mốc A.",
          "B は A の後に設定してください。",
          "Choose B after A.",
        ),
      );
      return;
    }
    mark({ ...ab, b: current });
    move(ab.a);
  }
  function save(el: HTMLAudioElement) {
    try {
      if (el.ended || el.currentTime < 1 || el.currentTime >= l.seconds - 1)
        localStorage.removeItem(key);
      else localStorage.setItem(key, String(Math.floor(el.currentTime)));
    } catch {}
  }
  function jump(id: string, shouldPlay: boolean) {
    autoStart.current = shouldPlay;
    audio.current?.pause();
    mark(null);
    change(id);
  }
  useEffect(() => {
    const el = audio.current!;
    if (!ready) return;
    return () => {
      el.pause();
    };
  }, [ready, url]);
  useEffect(() => {
    if (!seekRequest || !ready || !audio.current) return;
    const target = Math.max(0, Math.min(seekRequest.time, l.seconds));
    audio.current.currentTime = target;
    seek(target);
    onTimeChange?.(target);
    if (seekRequest.play) {
      audio.current.playbackRate = rate;
      audio.current.play().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekRequest?.nonce, ready]);
  return (
    <div className="rd-paper rd-player ls-player">
      <audio
        ref={audio}
        src={ready ? url : undefined}
        preload="auto"
        loop={loop}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          el.playbackRate = rate;
          const resume = autoStart.current;
          autoStart.current = false;
          let saved = 0;
          try {
            saved = Number(localStorage.getItem(key)) || 0;
          } catch {}
          move(!resume && saved < l.seconds - 1 ? saved : 0);
          if (resume) start();
        }}
        onPlay={() => {
          play(true);
          if (s.lastAudio !== l.id) patch({ lastAudio: l.id });
        }}
        onPause={() => play(false)}
        onTimeUpdate={(e) => {
          if (!ready) return;
          const el = e.currentTarget;
          if (ab?.b !== undefined && el.currentTime >= ab.b) {
            el.currentTime = ab.a;
            if (el.paused) start();
          }
          seek(el.currentTime);
          onTimeChange?.(el.currentTime);
          save(el);
        }}
        onEnded={(e) => {
          if (!ready || ab?.b !== undefined) return;
          save(e.currentTarget);
          play(false);
          if (!s.listened.includes(l.id))
            patch({ listened: [...s.listened, l.id] });
          if (auto && next) jump(next.id, true);
        }}
      />
      {url === "error" ? (
        <button className="rd-link" onClick={retry}>
          {t(
            "Không tải được âm thanh. Thử lại",
            "音声を再読み込み",
            "Audio unavailable. Retry",
          )}
        </button>
      ) : (
        <>
          <div className="rd-meter">
            <span>{clock(current)}</span>
            <input
              type="range"
              step={0.1}
              min={0}
              max={l.seconds}
              disabled={!ready}
              value={Math.min(current, l.seconds)}
              aria-label={t("Vị trí phát", "再生位置", "Playback position")}
              onChange={(e) => move(+e.target.value)}
            />
            <span>{clock(l.seconds)}</span>
          </div>
          <div className="rd-controls">
            <button
              className="rd-btn"
              disabled={!prev}
              aria-label={t("Bài trước", "前の音声", "Previous track")}
              onClick={() => jump(prev.id, active)}
            >
              <SkipBack />
            </button>
            <button
              className="rd-btn ls-skip"
              disabled={!ready}
              aria-label={t("Lùi 5 giây", "5秒戻る", "Back 5 seconds")}
              onClick={() => move(current - 5)}
            >
              <RotateCcw />5
            </button>
            <button
              className="rd-btn primary"
              disabled={!ready}
              aria-label={
                active
                  ? t("Tạm dừng", "一時停止", "Pause")
                  : t("Phát", "再生", "Play")
              }
              onClick={() => (active ? audio.current?.pause() : start())}
            >
              {active ? <Pause /> : <Play />}
            </button>
            <button
              className="rd-btn ls-skip"
              disabled={!ready}
              aria-label={t("Tiến 5 giây", "5秒進む", "Forward 5 seconds")}
              onClick={() => move(current + 5)}
            >
              5<RotateCw />
            </button>
            <button
              className="rd-btn"
              disabled={!next}
              aria-label={t("Bài sau", "次の音声", "Next track")}
              onClick={() => jump(next.id, active)}
            >
              <SkipForward />
            </button>
            <select
              className="rd-btn"
              aria-label={t("Tốc độ", "速度", "Speed")}
              value={rate}
              onChange={(e) => {
                const r = +e.target.value;
                setRate(r);
                if (audio.current) audio.current.playbackRate = r;
              }}
            >
              {Array.from(new Set([0.5, 0.75, 1, 1.2, 1.5, s.rate]))
                .sort((a, b) => a - b)
                .map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
            </select>
            <span className="rd-spacer" />
            <button
              className="rd-btn"
              aria-pressed={loop}
              onClick={() => {
                mark(null);
                if (!loop) advance(false);
                repeat(!loop);
              }}
            >
              <Repeat1 />
              {t("Lặp bài", "リピート", "Repeat")}
            </button>
            <button
              className="rd-btn"
              disabled={!ready}
              aria-label={t("Lặp đoạn A–B", "区間リピート", "A–B loop")}
              aria-pressed={!!ab}
              onClick={setLoop}
            >
              {!ab
                ? "A–B"
                : clock(ab.a) +
                  " – " +
                  (ab.b === undefined ? "B" : clock(ab.b) + " ×")}
            </button>
            <button
              className="rd-btn"
              aria-pressed={auto}
              onClick={() => {
                advance(!auto);
                if (!auto) {
                  repeat(false);
                  mark(null);
                }
              }}
            >
              <ListMusic />
              {t("Liên tục", "連続再生", "Autoplay")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
