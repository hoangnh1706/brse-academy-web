#!/usr/bin/env python3
"""
Extract & structure JPD316 course materials (Tổng Hợp Kanji JPD316.pdf + 55 PPTX slides)
into public/jpd316/course.json using pure text extraction + Gemini enrichment.

Usage:
  python scripts/extract-jpd316.py
  python scripts/extract-jpd316.py --force
"""

from __future__ import annotations

import argparse
import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
JPD_DIR = ROOT.parent.parent / "document" / "JPD316"
SLIDES_DIR = JPD_DIR / "Slide -JPD316_NEW"
KANJI_PDF = JPD_DIR / "Tổng Hợp Kanji JPD316.pdf"
ENV_PATH = ROOT.parent.parent / "Backend" / "brse-academy-api" / ".env"
CACHE_DIR = Path(
    r"C:\Users\Admin\.gemini\antigravity\brain\0aaf40ab-5435-46f2-b547-5c1b5593abf2\scratch\jpd316_cache"
)
OUT_PATH = ROOT / "public" / "jpd316" / "course.json"
DEFAULT_MODEL = "gemini-3.5-flash-lite"

print_lock = threading.Lock()


def log(msg: str) -> None:
    with print_lock:
        print(msg, flush=True)


def load_api_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key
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


def parse_kanji_pdf() -> dict[int, list[dict[str, Any]]]:
    doc = pymupdf.open(str(KANJI_PDF))
    full_text = "\n".join(doc[i].get_text("text") for i in range(1, len(doc)))

    # Remove studocu footers/headers
    full_text = re.sub(r"messages\.[^\n]+", "", full_text)
    full_text = re.sub(r"lOMoARcPSD\|\d+", "", full_text)
    full_text = full_text.replace("TỔNG HỢP KANJI JPD316", "")

    # Split by lesson markers: 第1 課 .. 第5 課
    matches = list(re.finditer(r"第\s*(\d+)\s*課", full_text))
    by_lesson: dict[int, list[dict[str, Any]]] = {}

    for idx, m in enumerate(matches):
        lesson_num = int(m.group(1))
        start = m.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(full_text)
        block = full_text[start:end]

        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        entries: list[dict[str, Any]] = []
        i = 0
        while i < len(lines):
            ln = lines[i]
            # Kanji head line: single CJK character
            if len(ln) == 1 and re.match(r"[一-鿿々]", ln):
                kanji = ln
                han_viet = ""
                on = ""
                kun = ""
                words: list[dict[str, str]] = []
                i += 1
                while i < len(lines):
                    cur = lines[i]
                    if len(cur) == 1 and re.match(r"[一-鿿々]", cur):
                        break
                    if cur.startswith("(") and cur.endswith(")") and not han_viet:
                        han_viet = cur[1:-1].strip()
                    elif cur.startswith("音"):
                        on = re.sub(r"^音\s*[:：]\s*", "", cur).strip()
                    elif cur.startswith("訓"):
                        kun = re.sub(r"^訓\s*[:：]\s*", "", cur).strip()
                    elif re.match(r"^\d+[\.\、]\s*", cur):
                        # e.g. 1. 参加（さんか）: tham gia
                        body = re.sub(r"^\d+[\.\、]\s*", "", cur).strip()
                        wm = re.match(r"^([^（(]+)[（(]([^）)]+)[）)]\s*[:：]\s*(.+)$", body)
                        if wm:
                            words.append(
                                {
                                    "word": wm.group(1).strip(),
                                    "read": wm.group(2).strip(),
                                    "meaning": wm.group(3).strip(),
                                }
                            )
                        else:
                            cm = re.match(r"^([^:：]+)[:：]\s*(.+)$", body)
                            if cm:
                                words.append(
                                    {
                                        "word": cm.group(1).strip(),
                                        "read": "",
                                        "meaning": cm.group(2).strip(),
                                    }
                                )
                    elif words and ":" not in cur and "：" not in cur and len(cur) < 60:
                        # continuation of previous meaning
                        words[-1]["meaning"] = (words[-1]["meaning"] + " " + cur).strip()
                    i += 1
                entries.append(
                    {
                        "id": f"b{lesson_num}-k{len(entries)+1}",
                        "kanji": kanji,
                        "hanViet": han_viet,
                        "on": on,
                        "kun": kun,
                        "words": words,
                    }
                )
            else:
                i += 1
        by_lesson[lesson_num] = entries
    return by_lesson


def read_pptx_text(path: Path) -> list[str]:
    slides: list[str] = []
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)]
        names.sort(key=lambda x: int(re.search(r"slide(\d+)\.xml$", x).group(1)))
        for name in names:
            root_el = ET.fromstring(z.read(name))
            paras: list[str] = []
            for p_el in root_el.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}p"):
                ts = [t.text for t in p_el.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}t") if t.text]
                line = "".join(ts).strip()
                if line and line not in ("1", "2", "3", "4", "5", "I"):
                    paras.append(line)
            joined = "\n".join(paras)
            if joined:
                slides.append(joined)
    return slides


def extract_lesson_slides(lesson_num: int) -> str:
    lesson_dir = SLIDES_DIR / f"Bài {lesson_num}"
    files = sorted(lesson_dir.glob("*.pptx"))

    def sort_key(p: Path) -> int:
        m = re.search(r"SLOT\s*(\d+)", p.name, re.I)
        return int(m.group(1)) if m else 999

    files.sort(key=sort_key)
    chunks: list[str] = []
    for f in files:
        if "漢字" in f.name or "ÔN TẬP" in f.name:
            continue
        sl = read_pptx_text(f)
        if not sl:
            continue
        m = re.search(r"SLOT\s*(\d+)", f.name, re.I)
        slot_label = f"Slot {m.group(1)}" if m else f.stem
        body = "\n---\n".join(sl)
        if len(body) > 120:
            chunks.append(f"### {slot_label} ({f.name})\n{body}")
    text = "\n\n".join(chunks)
    # Cap length safely to stay concise and fast
    return text[:28000]


def clean_json_text(raw: str) -> str:
    s = raw.strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    return s.strip()


def call_gemini(api_key: str, prompt: str, model: str = DEFAULT_MODEL, temperature: float = 0.15) -> dict[str, Any]:
    gen_cfg: dict[str, Any] = {
        "temperature": temperature,
        "responseMimeType": "application/json",
    }
    if "lite" not in model:
        gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": gen_cfg}).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    last_err: Exception | None = None
    for attempt in range(5):
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            txt = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(clean_json_text(txt))
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8")[:240]
            except Exception:
                pass
            last_err = RuntimeError(f"HTTP {e.code}: {err_body}")
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(min(6.0 * (attempt + 1), 35.0))
                continue
            raise last_err
        except Exception as e:
            last_err = e
            time.sleep(2.0 * (attempt + 1))
    assert last_err is not None
    raise last_err


def write_json_safe(path: Path, obj: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(obj, ensure_ascii=False, indent=2)
    tmp = path.with_suffix(path.suffix + ".tmp")
    for attempt in range(5):
        try:
            tmp.write_text(content, encoding="utf-8")
            tmp.replace(path)
            return
        except PermissionError:
            time.sleep(0.2 * (attempt + 1))
    path.write_text(content, encoding="utf-8")


def build_content_prompt(day: int, slide_text: str) -> str:
    return f"""Bạn là giảng viên kỳ cựu môn JPD316 (Đại học FPT, giáo trình できる日本語 中級 - Bài {day}) kiêm chuyên gia thiết kế bài giảng tiếng Nhật.
Hãy trích xuất và hệ thống hóa TOÀN BỘ kiến thức trọng tâm từ nội dung các slide PPTX dưới đây của **Bài {day}**.

Nội dung slide PPTX gốc (Bài {day}):
{slide_text}

YÊU CẦU ĐẦU RA (JSON hợp lệ duy nhất, KHÔNG markdown fence, KHÔNG text thừa):
{{
  "titleJp": "Tên bài tiếng Nhật từ slide (VD: 新たな出会い)",
  "titleVi": "Tên bài tiếng Việt tự nhiên (VD: Những cuộc gặp gỡ mới)",
  "theme": "Mô tả 1 câu ngắn gọn tình huống chính của bài",
  "canDo": ["2–4 mục tiêu giao tiếp ngắn gọn (できること) bằng tiếng Việt"],
  "grammar": [
    {{
      "id": "b{day}-g1",
      "pattern": "Mẫu ngữ pháp chuẩn (VD: ～において／～における＋Ｎ)",
      "slot": "Slot X",
      "connection": "Cách kết nối ngắn gọn (VD: N + において / N + における + N)",
      "meaningVi": "Nghĩa tiếng Việt súc tích, dễ nhớ",
      "nuance": "Sắc thái dùng (trang trọng/văn nói/khác biệt với mẫu dễ nhầm như で, てから...)",
      "examples": [
        {{ "jp": "Câu ví dụ thực tế từ slide (sửa sạch khoảng trắng/furigana thừa)", "read": "Cách đọc hiragana hoặc romaji ngắn cho từ khó", "vi": "Dịch tiếng Việt tự nhiên" }}
      ],
      "pitfall": {{
        "wrong": "Câu dùng sai (lấy từ slide ○ですか×ですか / どっちがいい？！ nếu có, hoặc lỗi SV hay mắc)",
        "right": "Câu dùng đúng / tự nhiên hơn",
        "note": "Giải thích 1–2 câu vì sao sai/đúng"
      }},
      "quickCheck": {{
        "prompt": "1 câu kiểm tra nhanh tại chỗ kiểu trắc nghiệm 4 chọn 1 (có chỗ trống （　）)",
        "options": ["lựa chọn 1", "lựa chọn 2", "lựa chọn 3", "lựa chọn 4"],
        "answer": 1,
        "explain": "Giải thích ngắn gọn lý do đúng"
      }}
    }}
  ],
  "vocab": [
    {{
      "word": "Từ vựng / cụm từ trọng tâm (chữ Nhật sạch)",
      "read": "hiragana",
      "hanViet": "ÂM HÁN VIỆT (để trống '' nếu thuần kana/katakana)",
      "meaning": "Nghĩa tiếng Việt ngắn gọn",
      "exampleJp": "1 câu ví dụ ngắn tự nhiên",
      "exampleVi": "Dịch câu ví dụ",
      "tag": "Danh từ / Động từ / Biểu hiện / Giao tiếp"
    }}
  ],
  "dialogues": [
    {{
      "title": "Tên tình huống ngắn (1–2 hội thoại)",
      "context": "Bối cảnh ngắn gọn tiếng Việt",
      "lines": [
        {{ "speaker": "A", "jp": "Câu thoại tiếng Nhật tự nhiên", "vi": "Dịch tiếng Việt" }}
      ]
    }}
  ]
}}

Lưu ý chất lượng:
- Trích **ĐẦY ĐỦ 6–10 mẫu ngữ pháp** chính của Bài {day} từ slide (không bỏ sót).
- Mỗi mẫu ngữ pháp có **2–3 ví dụ chuẩn** + **1 pitfall (bẫy hay sai)** + **1 quickCheck (4 options, answer là số nguyên 1..4)**.
- Trích **16–22 từ vựng/biểu hiện** hữu ích nhất của Bài {day}.
- Tạo **2 đoạn hội thoại ngắn** bám sát chủ đề Bài {day} (`こんなときどうする？`)."""


def build_quiz_prompt(day: int, kanji_list: list[dict[str, Any]], content: dict[str, Any]) -> str:
    kanji_brief = [
        {"kanji": k["kanji"], "hanViet": k["hanViet"], "words": k["words"][:3]}
        for k in kanji_list
    ]
    grammar_brief = [
        {"pattern": g["pattern"], "meaningVi": g["meaningVi"], "pitfall": g.get("pitfall")}
        for g in content.get("grammar", [])
    ]
    vocab_brief = [{"word": v["word"], "read": v["read"], "meaning": v["meaning"]} for v in content.get("vocab", [])[:20]]

    return f"""Bạn là giảng viên biên soạn đề thi **FE JPD316 (Đại học FPT)**. Hãy tạo đúng **20 câu hỏi trắc nghiệm chuẩn FE JPD316** cho **Bài {day} ({content.get('titleJp', '')} - {content.get('titleVi', '')})** bám sát 100% dữ liệu Kanji, Ngữ pháp và Từ vựng dưới đây.

Kanji chính thức Bài {day}:
{json.dumps(kanji_brief, ensure_ascii=False)}

Ngữ pháp chính Bài {day}:
{json.dumps(grammar_brief, ensure_ascii=False)}

Từ vựng Bài {day}:
{json.dumps(vocab_brief, ensure_ascii=False)}

Cơ cấu bắt buộc đúng **20 câu** (id từ 1 đến 20):
- Câu 1–6 (`type`: "kanji"): 4 câu đọc Kanji (gạch chân từ kanji, 4 options hiragana) + 2 câu chọn chữ Hán đúng (gạch chân hiragana, 4 options kanji). Bắt buộc lấy từ danh sách Kanji chính thức ở trên!
- Câu 7–10 (`type`: "vocab"): Chọn từ vựng/biểu hiện phù hợp ngữ cảnh (`（　）`).
- Câu 11–18 (`type`: "grammar"): Chọn mẫu ngữ pháp/liên kết đúng (`（　）`) kiểm tra toàn bộ các mẫu ngữ pháp & bẫy `○ vs ×` (vd `において vs で`, `た上で vs てから`) của Bài {day}.
- Câu 19–20 (`type`: "usage"): 2 câu giao tiếp / tình huống phù hợp chủ đề Bài {day}.

Mỗi câu bắt buộc có:
- `id`: 1..20
- `type`: "kanji" | "vocab" | "grammar" | "usage"
- `prompt`: câu hỏi tiếng Nhật sạch (KHÔNG thêm furigana trên từ đang hỏi)
- `underlined`: từ đang gạch chân (cho câu kanji; các loại khác để "")
- `options`: đúng 4 chuỗi không rỗng, KHÔNG trùng lặp, chỉ có 1 đáp án đúng duy nhất
- `answer`: số nguyên 1..4 (phân bố đều 1, 2, 3, 4 — không dồn hết vào 1)
- `vi`: bản dịch tiếng Việt tự nhiên của cả câu hoàn chỉnh
- `explain`: giải thích chi tiết tiếng Việt (ghi rõ âm Hán Việt / cách đọc với Kanji; cấu trúc ngữ pháp & lý do loại đáp án nhiễu với từ vựng/ngữ pháp)

Trả về DUY NHẤT JSON hợp lệ:
{{
  "quiz": [
    {{
      "id": 1,
      "type": "kanji",
      "prompt": "...",
      "underlined": "...",
      "options": ["...", "...", "...", "..."],
      "answer": 2,
      "vi": "...",
      "explain": "..."
    }}
  ]
}}"""


def process_lesson_content(api_key: str, day: int, model: str, force: bool) -> dict[str, Any]:
    cache_file = CACHE_DIR / f"lesson{day}_content.json"
    if not force and cache_file.exists():
        try:
            d = json.loads(cache_file.read_text(encoding="utf-8"))
            if len(d.get("grammar") or []) >= 4 and len(d.get("vocab") or []) >= 10:
                return d
        except Exception:
            pass
    slide_text = extract_lesson_slides(day)
    parsed = call_gemini(api_key, build_content_prompt(day, slide_text), model=model, temperature=0.15)
    # Normalize ids and quickCheck answers
    for i, g in enumerate(parsed.get("grammar") or [], 1):
        g["id"] = f"b{day}-g{i}"
        qc = g.get("quickCheck")
        if isinstance(qc, dict):
            try:
                ans = int(qc.get("answer", 1))
                qc["answer"] = ans if 1 <= ans <= 4 else 1
            except Exception:
                qc["answer"] = 1
    write_json_safe(cache_file, parsed)
    return parsed


def process_lesson_quiz(
    api_key: str,
    day: int,
    kanji_list: list[dict[str, Any]],
    content: dict[str, Any],
    model: str,
    force: bool,
) -> list[dict[str, Any]]:
    cache_file = CACHE_DIR / f"lesson{day}_quiz.json"
    if not force and cache_file.exists():
        try:
            d = json.loads(cache_file.read_text(encoding="utf-8"))
            qs = d.get("quiz") or []
            if len(qs) == 20 and all(len(q.get("options") or []) == 4 for q in qs):
                return qs
        except Exception:
            pass
    for att in range(3):
        parsed = call_gemini(api_key, build_quiz_prompt(day, kanji_list, content), model=model, temperature=0.2)
        qs = parsed.get("quiz") or []
        clean: list[dict[str, Any]] = []
        for idx, q in enumerate(qs[:20], 1):
            opts = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()]
            if len(opts) != 4:
                continue
            try:
                ans = int(q.get("answer", 1))
            except Exception:
                ans = 1
            if not (1 <= ans <= 4):
                ans = 1
            item: dict[str, Any] = {
                "id": idx,
                "type": q.get("type") if q.get("type") in ("kanji", "vocab", "grammar", "usage") else "grammar",
                "prompt": str(q.get("prompt") or "").strip(),
                "options": opts,
                "answer": ans,
                "vi": str(q.get("vi") or "").strip(),
                "explain": str(q.get("explain") or "").strip(),
            }
            ul = str(q.get("underlined") or "").strip()
            if ul:
                item["underlined"] = ul
            if item["prompt"] and item["explain"]:
                clean.append(item)
        if len(clean) == 20:
            write_json_safe(cache_file, {"quiz": clean})
            return clean
        log(f"  Retry quiz day {day} (got {len(clean)} valid qs)")
    raise RuntimeError(f"Failed to produce 20 valid quiz questions for Lesson {day}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()

    api_key = load_api_key()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    kanji_map = parse_kanji_pdf()
    for d in range(1, 6):
        log(f"Kanji PDF Bài {d}: {len(kanji_map.get(d, []))} kanji")
        assert len(kanji_map.get(d, [])) > 0, f"Missing kanji for lesson {d}"

    t0 = time.time()
    contents: dict[int, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = {pool.submit(process_lesson_content, api_key, d, args.model, args.force): d for d in range(1, 6)}
        for fut in as_completed(futs):
            d = futs[fut]
            c = fut.result()
            contents[d] = c
            log(f"Content OK Bài {d}: grammar={len(c.get('grammar',[]))} vocab={len(c.get('vocab',[]))} dialogues={len(c.get('dialogues',[]))}")

    quizzes: dict[int, list[dict[str, Any]]] = {}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = {
            pool.submit(process_lesson_quiz, api_key, d, kanji_map[d], contents[d], args.model, args.force): d
            for d in range(1, 6)
        }
        for fut in as_completed(futs):
            d = futs[fut]
            q = fut.result()
            quizzes[d] = q
            log(f"Quiz OK Bài {d}: {len(q)} questions")

    lessons = []
    for d in range(1, 6):
        c = contents[d]
        lessons.append(
            {
                "day": d,
                "titleJp": c.get("titleJp") or f"第{d}課",
                "titleVi": c.get("titleVi") or f"Bài {d}",
                "theme": c.get("theme") or "",
                "canDo": c.get("canDo") or [],
                "kanji": kanji_map[d],
                "grammar": c.get("grammar") or [],
                "vocab": c.get("vocab") or [],
                "dialogues": c.get("dialogues") or [],
                "quiz": quizzes[d],
            }
        )

    course = {
        "course": "JPD316",
        "subtitle": "できる日本語 中級 · Bài 1 – Bài 5 (FPT)",
        "lessons": lessons,
    }
    write_json_safe(OUT_PATH, course)
    total_k = sum(len(l["kanji"]) for l in lessons)
    total_g = sum(len(l["grammar"]) for l in lessons)
    total_v = sum(len(l["vocab"]) for l in lessons)
    total_q = sum(len(l["quiz"]) for l in lessons)
    log(
        f"\nDONE in {time.time()-t0:.1f}s -> {OUT_PATH} ({OUT_PATH.stat().st_size/1024:.1f} KB)\n"
        f"Summary: 5 lessons | {total_k} Kanji | {total_g} Grammar | {total_v} Vocab | {total_q} FE Quiz Questions"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
