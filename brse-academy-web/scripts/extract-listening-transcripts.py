#!/usr/bin/env python3
"""
Extract structured transcripts, furigana, Vietnamese translations, explanations,
vocab lists, illustration flags, and calibrated sentence timestamps for all
Mimi Kara Oboeru N3 Listening tracks using Gemini 2.5 Flash Vision.

Usage:
  python scripts/extract-listening-transcripts.py
  python scripts/extract-listening-transcripts.py --only 1-18
  python scripts/extract-listening-transcripts.py --workers 6
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
META_PATH = Path(
    r"C:\Users\Admin\.gemini\antigravity\brain\0aaf40ab-5435-46f2-b547-5c1b5593abf2\scratch\listening_tracks_meta.json"
)
ENV_PATH = ROOT.parent.parent / "Backend" / "brse-academy-api" / ".env"
MEDIA_DIR = ROOT / "private" / "listening"
OUT_PATH = ROOT / "src" / "academy" / "listening" / "transcripts.json"
DEFAULT_MODEL = "gemini-3.5-flash-lite"
MODEL = DEFAULT_MODEL

UNIT_NAMES = {
    1: "Hiểu nhiệm vụ (課題理解)",
    2: "Nắm bắt thông tin chính (ポイント理解)",
    3: "Nghe hiểu ý chính (概要理解)",
    4: "Diễn đạt theo tình huống (発話表現)",
    5: "Phản xạ hội thoại (即時応答)",
    6: "Ngữ điệu tiếng Nhật (イントネーション)",
    7: "Đề luyện nghe 01 (実践問題 第１回)",
    8: "Đề luyện nghe 02 (実践問題 第２回)",
}

save_lock = threading.Lock()


def load_api_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key
    if not ENV_PATH.exists():
        raise RuntimeError(f"Missing env file: {ENV_PATH}")
    for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == "GEMINI_API_KEY":
            val = v.strip().strip('"').strip("'")
            if val:
                return val
    raise RuntimeError("GEMINI_API_KEY not found in .env")


def crop_clips(clips: list[list[float]], max_width: int, quality: int, pad_pct: float = 0.0) -> bytes | None:
    if not clips:
        return None
    parts: list[Image.Image] = []
    for clip in clips:
        page = int(clip[0])
        top = float(clip[1]) if len(clip) > 1 else 0.0
        bottom = float(clip[2]) if len(clip) > 2 else 100.0
        left = float(clip[3]) if len(clip) > 3 else 0.0
        right = float(clip[4]) if len(clip) > 4 else 100.0
        top = max(0.0, top - pad_pct)
        bottom = min(100.0, bottom + pad_pct)
        img_path = MEDIA_DIR / f"p-{page:03d}.jpg"
        if not img_path.exists():
            continue
        with Image.open(img_path) as im:
            im = im.convert("RGB")
            w, h = im.size
            box = (
                int(w * left / 100.0),
                int(h * top / 100.0),
                int(w * right / 100.0),
                int(h * bottom / 100.0),
            )
            if box[2] > box[0] and box[3] > box[1]:
                parts.append(im.crop(box))
    if not parts:
        return None
    if len(parts) == 1:
        merged = parts[0]
    else:
        target_w = max(p.width for p in parts)
        total_h = sum(p.height for p in parts) + 12 * (len(parts) - 1)
        merged = Image.new("RGB", (target_w, total_h), (255, 255, 255))
        y = 0
        for p in parts:
            merged.paste(p, (0, y))
            y += p.height + 12
    if merged.width > max_width:
        ratio = max_width / float(merged.width)
        merged = merged.resize((max_width, max(1, int(merged.height * ratio))), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    merged.save(buf, format="JPEG", quality=quality, optimize=True)
    return buf.getvalue()


def spoken_text(jp: str) -> str:
    """Replace kanji[reading] with reading to estimate spoken mora length."""
    # Pattern matches kanji/digit block followed by [reading]
    s = re.sub(r"([一-鿿々〆ヵヶ\d]+)\[([^\]]+)\]", r"\2", jp)
    s = re.sub(r"\[([^\]]+)\]", r"\1", s)
    return s


def mora_weight(text: str) -> float:
    spoken = spoken_text(text or "")
    # Count characters that take speaking time
    chars = re.sub(r"[\s、。,.「」『』（）()!?！？…―ー・:：/／]", "", spoken)
    pauses = len(re.findall(r"[、,]", spoken)) * 0.35 + len(re.findall(r"[。！？!?]", spoken)) * 0.55
    # ~5.8 Japanese mora per second on N3 textbook audio
    return max(1.1, len(chars) / 5.8 + pauses)


def calibrate_timestamps(track: dict[str, Any], data: dict[str, Any]) -> dict[str, Any]:
    lines = data.get("lines") or []
    duration = float(track.get("seconds") or 0)
    if not lines or duration <= 0:
        return data

    # Reserve intro/outro silence buffers
    t0 = min(4.0, duration * 0.06)
    t_end = max(t0 + 2.0, duration - min(4.0, duration * 0.05))
    available = max(1.0, t_end - t0)

    weights: list[float] = []
    prev_speaker = None
    for line in lines:
        sp = str(line.get("speaker") or "").strip()
        w = mora_weight(str(line.get("jp") or ""))
        if prev_speaker is not None and sp and sp != prev_speaker:
            w += 0.7
        prev_speaker = sp
        weights.append(w)

    line_total = sum(weights)

    tail_weight = 0.0
    q = data.get("question")
    if isinstance(q, dict) and q.get("jp"):
        tail_weight += 1.2 + mora_weight(str(q.get("jp")))

    choices = data.get("choices") or []
    # Choices are read aloud on CD1 units 3,4,5 and CD2 sections 3,4,5 (or when no illustration)
    cd = track.get("cd")
    unit = track.get("unit")
    section = track.get("section")
    choices_read_aloud = (
        (cd == 1 and unit in (3, 4, 5))
        or (cd == 2 and section in (3, 4, 5))
    )
    if choices_read_aloud and choices:
        for ch in choices:
            if isinstance(ch, dict) and ch.get("jp"):
                tail_weight += 0.6 + mora_weight(str(ch.get("jp")))

    # Add a small pause for instruction tracks / single-question tracks with replay question
    total_weight = line_total + tail_weight
    scale = available / max(total_weight, 0.1)

    cursor = t0
    prev_speaker = None
    for idx, line in enumerate(lines):
        sp = str(line.get("speaker") or "").strip()
        if prev_speaker is not None and sp and sp != prev_speaker:
            cursor += 0.7 * scale
        prev_speaker = sp
        dur = mora_weight(str(line.get("jp") or "")) * scale
        line["start"] = round(cursor, 1)
        end_t = min(t_end, cursor + dur)
        line["end"] = round(max(line["start"] + 0.5, end_t), 1)
        cursor = end_t

    return data


def build_prompt(track: dict[str, Any]) -> str:
    task = track.get("task")
    existing = track.get("existingExplanation")
    unit_name = UNIT_NAMES.get(track.get("unit", 0), "")

    task_info = "Không có đáp án trắc nghiệm (bài hướng dẫn / ngữ điệu)."
    if task:
        answers = task.get("answers") or []
        opts = task.get("options") or "(điền từ / dictation)"
        labels = task.get("labels") or []
        dictation = task.get("dictation") or []
        task_info = f"Options: {opts} | Official answers: {json.dumps(answers, ensure_ascii=False)}"
        if labels:
            task_info += f" | Labels: {json.dumps(labels, ensure_ascii=False)}"
        if dictation:
            task_info += f" | Dictation keys: {json.dumps(dictation, ensure_ascii=False)}"

    existing_info = ""
    if existing:
        existing_info = (
            f"\nGợi ý giải thích có sẵn (BẮT BUỘC bám sát nội dung này):\n"
            f"- Cue: {existing.get('cue')}\n"
            f"- Note: {existing.get('text', [''])[0]}\n"
        )

    title_vi = track["title"][0] if track.get("title") else ""
    title_jp = track["title"][1] if len(track.get("title", [])) > 1 else ""

    return f"""Bạn là giáo viên JLPT N3 chuyên nghiệp. Hãy OCR chính xác 100% nội dung ảnh trang Lời thoại (Image 1) của sách "Mimi Kara Oboeru N3 Nghe hiểu", đối chiếu với ảnh trang Đề bài (Image 2 nếu có), và xuất JSON đúng cấu trúc.

Thông tin bài nghe:
- ID: {track["id"]} (CD{track["cd"]} · Track {track["track"]} · {unit_name})
- Tiêu đề: {title_vi} ({title_jp})
- {task_info}{existing_info}

QUY TẮC BẮT BUỘC:
1. Định dạng Furigana: gắn `[cách_đọc_hiragana]` NGAY SAU mỗi từ/cụm Kanji. Ví dụ: `就職課[しゅうしょくか]`, `申[もう]し込[こ]み`, `女[おんな]の人[ひと]`, `時間[じかん]`. Không để furigana rời dòng, không dùng dấu ngoặc đơn () cho furigana. Nếu từ đó thuần hiragana/katakana thì không gắn ngoặc vuông.
2. Trong `lines`: tách mỗi câu thoại thành 1 phần tử riêng (để đồng bộ audio & tô sáng theo từng câu). Giữ đúng nhãn người nói (`speaker`: ví dụ `"F"`, `"M"`, `"N"`, hoặc `"1"`, `"1 · F"` cho bài nhiều câu ngắn). Đánh dấu `"isEvidence": true` cho 1–3 câu chứa thông tin quyết định đáp án đúng.
3. Trong `intro`: lời dẫn tình huống trước hội thoại (nếu không có thì để `null`).
4. Trong `question`: câu hỏi chính (nếu bài có 1 câu hỏi; nếu nhiều câu nhỏ hoặc bài điền từ thì có thể để `null` hoặc câu yêu cầu chung).
5. Trong `choices`: các lựa chọn 1..4 (hoặc a..g / 1..3 nếu in trong sách). MỖI lựa chọn phải có `label`, `jp` (kèm furigana), `vi` (dịch tiếng Việt tự nhiên), `isCorrect` (bool, BẮT BUỘC khớp official answers ở trên!), và `why` (1 câu ngắn tiếng Việt giải thích vì sao lựa chọn đó đúng/sai). Nếu bài là dạng điền từ / dictation / nhiều câu nhỏ không có 1 bộ lựa chọn chung thì để `choices: []`.
6. Trong `explanation`:
   - `cue`: trích cụm từ khóa tiếng Nhật quyết định đáp án đúng (không cần ngoặc furigana, có thể ngắn gọn).
   - `cueVi`: nghĩa tiếng Việt của cụm từ khóa đó.
   - `summary`: giải thích súc tích, rõ ràng bằng tiếng Việt vì sao đáp án đúng (và vì sao các đáp án nhiễu sai nếu là trắc nghiệm; hoặc tổng hợp quy tắc nghe/điểm dễ nhầm nếu là bài điền từ/nhiều câu).
7. Trong `vocab`: trích 4–8 từ vựng/cụm từ quan trọng xuất hiện trong bài (ưu tiên từ N3 hữu ích cho BrSE/nghe hiểu), mỗi mục gồm `jp` (chữ gốc KHÔNG có ngoặc `[...]`), `read` (hiragana), `vi` (nghĩa tiếng Việt ngắn gọn).
8. `hasIllustration`: đặt `true` nếu Image 2 (trang đề bài) có hình vẽ minh họa, tranh tình huống, sơ đồ, bản đồ hoặc hình lựa chọn (giày, phòng, chó, tranh hành động…) CẦN THIẾT để người học nhìn khi làm bài. Nếu trang đề bài chỉ toàn chữ (hoặc chỉ câu hỏi/4 lựa chọn chữ), đặt `false`.
9. Trả về DUY NHẤT JSON hợp lệ theo schema sau (không markdown fence, không text thừa):

{{
  "id": "{track["id"]}",
  "intro": {{ "jp": "...", "vi": "..." }} | null,
  "lines": [
    {{ "speaker": "F", "jp": "...", "vi": "...", "isEvidence": false }}
  ],
  "question": {{ "jp": "...", "vi": "..." }} | null,
  "choices": [
    {{ "label": "1", "jp": "...", "vi": "...", "isCorrect": false, "why": "..." }}
  ],
  "explanation": {{
    "cue": "...",
    "cueVi": "...",
    "summary": "..."
  }},
  "vocab": [
    {{ "jp": "...", "read": "...", "vi": "..." }}
  ],
  "hasIllustration": false
}}"""


def clean_json_text(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    return raw.strip()


def normalize_record(track: dict[str, Any], parsed: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {
        "id": track["id"],
        "intro": parsed.get("intro") if isinstance(parsed.get("intro"), dict) and parsed["intro"].get("jp") else None,
        "lines": [],
        "question": parsed.get("question") if isinstance(parsed.get("question"), dict) and parsed["question"].get("jp") else None,
        "choices": [],
        "explanation": {
            "cue": str((parsed.get("explanation") or {}).get("cue") or "").strip(),
            "cueVi": str((parsed.get("explanation") or {}).get("cueVi") or "").strip(),
            "summary": str((parsed.get("explanation") or {}).get("summary") or "").strip(),
        },
        "vocab": [],
        "hasIllustration": bool(parsed.get("hasIllustration")),
    }
    for ln in parsed.get("lines") or []:
        if not isinstance(ln, dict) or not str(ln.get("jp") or "").strip():
            continue
        out["lines"].append(
            {
                "speaker": str(ln.get("speaker") or "").strip(),
                "jp": str(ln.get("jp") or "").strip(),
                "vi": str(ln.get("vi") or "").strip(),
                "isEvidence": bool(ln.get("isEvidence")),
                "start": 0.0,
                "end": 0.0,
            }
        )
    for ch in parsed.get("choices") or []:
        if not isinstance(ch, dict) or not str(ch.get("jp") or "").strip():
            continue
        out["choices"].append(
            {
                "label": str(ch.get("label") or "").strip(),
                "jp": str(ch.get("jp") or "").strip(),
                "vi": str(ch.get("vi") or "").strip(),
                "isCorrect": bool(ch.get("isCorrect")),
                "why": str(ch.get("why") or "").strip(),
            }
        )
    for v in parsed.get("vocab") or []:
        if not isinstance(v, dict) or not str(v.get("jp") or "").strip():
            continue
        clean_jp = re.sub(r"\[[^\]]+\]", "", str(v.get("jp") or "")).strip()
        if not clean_jp:
            continue
        out["vocab"].append(
            {
                "jp": clean_jp,
                "read": str(v.get("read") or "").strip(),
                "vi": str(v.get("vi") or "").strip(),
            }
        )

    # Enforce official single-choice answer consistency when there's 1 answer and matching labels
    task = track.get("task")
    if task and len(task.get("answers") or []) == 1 and out["choices"]:
        official = str(task["answers"][0]).strip()
        if any(c["label"] == official for c in out["choices"]):
            for c in out["choices"]:
                c["isCorrect"] = c["label"] == official

    return calibrate_timestamps(track, out)


def call_gemini(api_key: str, prompt: str, script_jpg: bytes, book_jpg: bytes | None, model: str = MODEL) -> dict[str, Any]:
    parts: list[dict[str, Any]] = [
        {"text": prompt},
        {
            "inline_data": {
                "mime_type": "image/jpeg",
                "data": base64.b64encode(script_jpg).decode("ascii"),
            }
        },
    ]
    if book_jpg:
        parts.append(
            {
                "inline_data": {
                    "mime_type": "image/jpeg",
                    "data": base64.b64encode(book_jpg).decode("ascii"),
                }
            }
        )

    gen_cfg: dict[str, Any] = {
        "temperature": 0.1,
        "responseMimeType": "application/json",
    }
    if "lite" not in model:
        gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": gen_cfg,
    }
    body = json.dumps(payload).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    last_err: Exception | None = None
    for attempt in range(4):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            candidates = data.get("candidates") or []
            if not candidates:
                raise RuntimeError(f"Empty candidates: {data.get('promptFeedback')}")
            text = candidates[0]["content"]["parts"][0]["text"]
            return json.loads(clean_json_text(text))
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8")[:220]
            except Exception:
                pass
            last_err = RuntimeError(f"HTTP {e.code}: {err_body}")
            if e.code in (429, 500, 502, 503, 504):
                wait = (8.0 * (attempt + 1)) if e.code == 429 else (2.0 * (2 ** attempt))
                time.sleep(wait)
                continue
            raise last_err
        except Exception as e:
            last_err = e
            time.sleep(1.5 * (2 ** attempt))
    assert last_err is not None
    raise last_err


def save_output(results: dict[str, Any]) -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    ordered = {k: results[k] for k in sorted(results.keys())}
    content = json.dumps(ordered, ensure_ascii=False, indent=2)
    tmp = OUT_PATH.with_suffix(".json.tmp")
    for attempt in range(5):
        try:
            tmp.write_text(content, encoding="utf-8")
            tmp.replace(OUT_PATH)
            return
        except PermissionError:
            time.sleep(0.25 * (attempt + 1))
    # Fallback direct write if atomic rename stays locked on Windows
    OUT_PATH.write_text(content, encoding="utf-8")


def process_track(api_key: str, track: dict[str, Any], model: str = MODEL) -> tuple[str, dict[str, Any]]:
    tid = track["id"]
    script_jpg = crop_clips(track.get("script") or [], max_width=1100, quality=85, pad_pct=1.2)
    if not script_jpg:
        raise RuntimeError(f"No script image for {tid}")
    book_clips = track.get("book") or []
    book_jpg = crop_clips(book_clips[:1], max_width=800, quality=78, pad_pct=0.5) if book_clips else None
    prompt = build_prompt(track)
    parsed = call_gemini(api_key, prompt, script_jpg, book_jpg, model=model)
    norm = normalize_record(track, parsed)
    if not norm["lines"]:
        raise RuntimeError(f"OCR returned 0 lines for {tid}")
    return tid, norm


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="Comma-separated track IDs to extract (e.g. 1-18,1-17)")
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--model", default=DEFAULT_MODEL, help="Gemini model name")
    ap.add_argument("--force", action="store_true", help="Re-extract even if already in transcripts.json")
    args = ap.parse_args()

    api_key = load_api_key()
    tracks: list[dict[str, Any]] = json.loads(META_PATH.read_text(encoding="utf-8"))
    with_script = [t for t in tracks if t.get("script")]

    if args.only:
        wanted = {x.strip() for x in args.only.split(",") if x.strip()}
        targets = [t for t in with_script if t["id"] in wanted]
    else:
        targets = with_script

    results: dict[str, Any] = {}
    if OUT_PATH.exists():
        try:
            results = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            results = {}

    todo: list[dict[str, Any]] = []
    for t in targets:
        existing = results.get(t["id"])
        if not args.force and isinstance(existing, dict) and existing.get("lines"):
            continue
        todo.append(t)

    print(f"Total with script: {len(with_script)} | Targets: {len(targets)} | To extract: {len(todo)} | Already cached: {len(targets) - len(todo)}")
    if not todo:
        return 0

    done = 0
    failed: list[tuple[str, str]] = []
    t0 = time.time()

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {pool.submit(process_track, api_key, tr, args.model): tr["id"] for tr in todo}
        for fut in as_completed(futures):
            tid = futures[fut]
            try:
                _, norm = fut.result()
                with save_lock:
                    results[tid] = norm
                    save_output(results)
                done += 1
                ev_cnt = sum(1 for ln in norm["lines"] if ln.get("isEvidence"))
                print(
                    f"[{done}/{len(todo)}] OK {tid}: lines={len(norm['lines'])} choices={len(norm['choices'])} "
                    f"ev={ev_cnt} vocab={len(norm['vocab'])} illus={norm['hasIllustration']}",
                    flush=True,
                )
            except Exception as e:
                failed.append((tid, str(e)[:180]))
                print(f"[ERR] {tid}: {str(e)[:180]}", flush=True)

    elapsed = time.time() - t0
    print(f"\nFinished in {elapsed:.1f}s | OK={done} | FAILED={len(failed)} | Total saved={len(results)}")
    if failed:
        for tid, err in failed:
            print(f"  FAIL {tid}: {err}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
