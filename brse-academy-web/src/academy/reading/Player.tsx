import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat1,
  Languages,
  WholeWord,
} from "lucide-react";
import { useStudy } from "../state";
import { type Lesson, speakable, clock, useText, weight } from "./model";

type Props = {
  lesson: Lesson;
  active: number;
  setActive: (i: number) => void;
  show: boolean;
  toggle: () => void;
  ruby: boolean;
  furigana: () => void;
};
export function Player({
  lesson,
  active,
  setActive,
  show,
  toggle,
  ruby,
  furigana,
}: Props) {
  const t = useText(),
    { s, notify } = useStudy();
  const [rate, speed] = useState(s.rate),
    [mode, setMode] = useState<"idle" | "playing" | "paused" | "finished">(
      "idle",
    );
  const [repeat, loop] = useState(false),
    [fraction, offset] = useState(0);
  const looping = useRef(false),
    current = useRef<SpeechSynthesisUtterance | null>(null);
  const lines = lesson.body,
    position = Math.max(0, active);
  const times = [0];
  for (const [line] of lines)
    times.push(times[times.length - 1] + weight(line) / rate);
  const total = times[lines.length],
    elapsed =
      mode === "finished"
        ? total
        : times[position] + fraction * (times[position + 1] - times[position]);
  useEffect(
    () => () => {
      current.current = null;
      window.speechSynthesis?.cancel();
      if (window.speechSynthesis?.paused) window.speechSynthesis.resume();
    },
    [],
  );
  function seek(i: number, playing = mode === "playing", r = rate) {
    current.current = null;
    const synth = window.speechSynthesis;
    synth?.cancel();
    if (synth?.paused) synth.resume();
    offset(0);
    setActive(i);
    setMode("idle");
    if (!playing) return;
    if (!synth) {
      notify(
        t(
          "Trình duyệt chưa hỗ trợ đọc tiếng Nhật.",
          "読み上げに対応していません。",
          "Speech is unavailable in this browser.",
        ),
      );
      return;
    }
    const voiceList = synth.getVoices();
    const ja = voiceList.filter((v) => /^ja/i.test(v.lang));
    function failed() {
      setMode("idle");
      current.current = null;
      notify(
        t(
          "Hãy kiểm tra giọng đọc tiếng Nhật trên thiết bị.",
          "日本語の音声設定をご確認ください。",
          "Please check the Japanese voice on your device.",
        ),
      );
    }
    if (voiceList.length && !ja.length) {
      failed();
      return;
    }
    const u = new SpeechSynthesisUtterance(speakable(lines[i][0]));
    u.lang = "ja-JP";
    u.rate = r;
    u.voice = ja.find((v) => v.name === s.voice) || ja[0] || null;
    current.current = u;
    u.onstart = () => {
      if (current.current !== u) return;
      const el = document.getElementById("rd-" + i);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top < 220 || rect.bottom > innerHeight - 40)
          el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    u.onboundary = (e) => {
      if (current.current === u)
        offset(e.charIndex / Math.max(u.text.length, 1));
    };
    u.onerror = () => {
      if (current.current === u) failed();
    };
    u.onend = () => {
      if (current.current !== u) return;
      current.current = null;
      if (looping.current || i + 1 < lines.length)
        seek(looping.current ? i : i + 1, true, r);
      else {
        setMode("finished");
        setActive(-1);
      }
    };
    setMode("playing");
    synth.speak(u);
  }
  function play() {
    const synth = window.speechSynthesis;
    if (mode === "playing") {
      synth.pause();
      setMode("paused");
    } else if (mode === "paused" && current.current) {
      synth.resume();
      setMode("playing");
    } else seek(position, true);
  }
  return (
    <div className="rd-paper rd-player">
      <div className="rd-meter">
        <span>{clock(elapsed)}</span>
        <input
          aria-label={t("Tua theo câu", "文を選択", "Seek by sentence")}
          aria-valuetext={position + 1 + " / " + lines.length}
          type="range"
          min={0}
          onKeyDown={(e) => {
            if (
              ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"].includes(
                e.key,
              )
            ) {
              e.preventDefault();
              seek(
                Math.max(
                  0,
                  Math.min(
                    lines.length - 1,
                    position +
                      (["ArrowLeft", "ArrowDown"].includes(e.key) ? -1 : 1),
                  ),
                ),
              );
            }
          }}
          step={0.05}
          max={total}
          value={elapsed}
          onChange={(e) => {
            const v = Number(e.target.value);
            seek(
              Math.max(0, times.slice(1, -1).filter((sec) => sec <= v).length),
            );
          }}
        />
        <span>≈ {clock(total)}</span>
      </div>
      <div className="rd-controls">
        <button
          className="rd-btn"
          aria-label={t("Câu trước", "前の文", "Previous sentence")}
          disabled={position === 0 && mode !== "finished"}
          onClick={() =>
            seek(mode === "finished" ? lines.length - 1 : position - 1)
          }
        >
          <SkipBack />
        </button>
        <button
          className="rd-btn primary"
          aria-label={
            mode === "playing"
              ? t("Tạm dừng", "一時停止", "Pause")
              : t("Phát", "再生", "Play")
          }
          onClick={play}
        >
          {mode === "playing" ? <Pause /> : <Play />}
        </button>
        <button
          className="rd-btn"
          disabled={position === lines.length - 1}
          aria-label={t("Câu sau", "次の文", "Next sentence")}
          onClick={() => seek(position + 1)}
        >
          <SkipForward />
        </button>
        <button
          className="rd-btn"
          aria-pressed={repeat}
          onClick={() => {
            loop(!repeat);
            looping.current = !repeat;
          }}
        >
          <Repeat1 />
          {t("Lặp câu", "リピート", "Repeat")}
        </button>
        <select
          className="rd-btn"
          aria-label={t("Tốc độ", "速度", "Speed")}
          value={rate}
          onChange={(e) => {
            const r = Number(e.target.value);
            speed(r);
            if (active >= 0) seek(position, mode === "playing", r);
          }}
        >
          {Array.from(new Set([0.5, 0.75, 1, 1.2, 1.5, s.rate]))
            .sort((a, b) => a - b)
            .map((v) => (
              <option value={v} key={v}>
                {v}×
              </option>
            ))}
        </select>
        <span className="rd-spacer" />
        <button className="rd-btn" aria-pressed={ruby} onClick={furigana}>
          <WholeWord />
          {t("Furigana", "ふりがな", "Furigana")}
        </button>
        <button className="rd-btn" aria-pressed={show} onClick={toggle}>
          <Languages />
          {t("Bản dịch", "ベトナム語訳", "Vietnamese")}
        </button>
      </div>
    </div>
  );
}
