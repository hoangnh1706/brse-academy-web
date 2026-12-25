#!/usr/bin/env python3
"""
Extract 20 complete JLPT N3 exams (1,160 questions) with Vietnamese translations
and detailed explanations from 20日で合格N3.pdf using Gemini Vision.

Phases:
  python scripts/extract-n3-20exams.py --phase answers
  python scripts/extract-n3-20exams.py --phase questions --days 1
  python scripts/extract-n3-20exams.py --phase questions --workers 4
  python scripts/extract-n3-20exams.py --phase assemble
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT.parent.parent / "document" / "N3" / "Luyen de"
ENV_PATH = ROOT.parent.parent / "Backend" / "brse-academy-api" / ".env"
SCRATCH = Path(
    r"C:\Users\Admin\.gemini\antigravity\brain\0aaf40ab-5435-46f2-b547-5c1b5593abf2\scratch"
)
ANSWERS_PATH = SCRATCH / "n3_20exams_answers.json"
CHUNKS_DIR = SCRATCH / "n3_20exams_chunks"
OUT_PATH = ROOT / "public" / "n3" / "exams20.json"
DEFAULT_MODEL = "gemini-3.5-flash-lite"

MONDAI_MAP = {
    **{i: "m1" for i in range(1, 9)},
    **{i: "m2" for i in range(9, 15)},
    **{i: "m3" for i in range(15, 26)},
    **{i: "m4" for i in range(26, 31)},
    **{i: "m5" for i in range(31, 36)},
    **{i: "m6" for i in range(36, 49)},
    **{i: "m7" for i in range(49, 54)},
    **{i: "m8" for i in range(54, 59)},
}

pdf_lock = threading.Lock()
print_lock = threading.Lock()


def log(msg: str) -> None:
    with print_lock:
        print(msg, flush=True)


def find_pdf() -> Path:
    pdfs = sorted(PDF_DIR.glob("*.pdf"))
    if not pdfs:
        raise FileNotFoundError(f"No PDF found in {PDF_DIR}")
    return pdfs[0]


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


def day_pages(day: int) -> list[int]:
    """Return exact 1-indexed physical PDF pages [p0..p9] for Day 1..20."""
    if 1 <= day <= 14:
        start = 2 + (day - 1) * 10
        return list(range(start, start + 10))
    if day == 15:
        # p142..p149 (M1..M7) + p152..p153 (M8 passage & choices), skipping duplicate scan p150..p151
        return [142, 143, 144, 145, 146, 147, 148, 149, 152, 153]
    if 16 <= day <= 20:
        start = 154 + (day - 16) * 10
        return list(range(start, start + 10))
    raise ValueError(f"Invalid day: {day}")


def render_page_jpg(doc: pymupdf.Document, pno: int, dpi: int, max_width: int, quality: int) -> bytes:
    with pdf_lock:
        pix = doc[pno - 1].get_pixmap(dpi=dpi)
        im = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    if im.width > max_width:
        ratio = max_width / float(im.width)
        im = im.resize((max_width, max(1, int(im.height * ratio))), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=quality, optimize=True)
    return buf.getvalue()


def clean_json_text(raw: str) -> str:
    s = raw.strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    return s.strip()


def call_gemini(
    api_key: str,
    prompt: str,
    images: list[bytes],
    model: str = DEFAULT_MODEL,
    temperature: float = 0.1,
    max_retries: int = 5,
) -> dict[str, Any]:
    parts: list[dict[str, Any]] = [{"text": prompt}]
    for jpg in images:
        parts.append(
            {
                "inline_data": {
                    "mime_type": "image/jpeg",
                    "data": base64.b64encode(jpg).decode("ascii"),
                }
            }
        )

    gen_cfg: dict[str, Any] = {
        "temperature": temperature,
        "responseMimeType": "application/json",
    }
    if "lite" not in model:
        gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}

    body = json.dumps(
        {"contents": [{"parts": parts}], "generationConfig": gen_cfg}
    ).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    last_err: Exception | None = None
    for attempt in range(max_retries):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cands = data.get("candidates") or []
            if not cands:
                raise RuntimeError(f"Empty candidates: {data.get('promptFeedback')}")
            text = cands[0]["content"]["parts"][0]["text"]
            return json.loads(clean_json_text(text))
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8")[:260]
            except Exception:
                pass
            last_err = RuntimeError(f"HTTP {e.code}: {err_body}")
            if e.code in (429, 500, 502, 503, 504):
                wait = (8.0 * (attempt + 1)) if e.code == 429 else (3.0 * (2 ** attempt))
                time.sleep(min(wait, 40.0))
                continue
            raise last_err
        except Exception as e:
            last_err = e
            time.sleep(2.0 * (2 ** attempt))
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


# ===================== PHASE A: OFFICIAL ANSWER KEYS =====================

def run_answers_phase(api_key: str, doc: pymupdf.Document, model: str, workers: int) -> int:
    SCRATCH.mkdir(parents=True, exist_ok=True)
    answers: dict[str, dict[str, int]] = {}
    if ANSWERS_PATH.exists():
        try:
            answers = json.loads(ANSWERS_PATH.read_text(encoding="utf-8"))
        except Exception:
            answers = {}

    pages_spec = [(204 + i, 2 * i + 1, 2 * i + 2) for i in range(10)]
    ans_lock = threading.Lock()

    def process_ans_page(item: tuple[int, int, int]) -> tuple[int, int, dict[str, dict[str, int]]]:
        pno, d1, d2 = item
        jpg = render_page_jpg(doc, pno, dpi=150, max_width=1300, quality=88)
        prompt = f"""This is an official JLPT N3 answer key page from "20日で合格 N3".
The left column is 第{d1}日 (day "{d1}") and the right column is 第{d2}日 (day "{d2}").
Each day has EXACTLY 58 questions numbered 1 to 58 across 問題1..問題8.
Each answer is a single integer: 1, 2, 3, or 4.

Read every single boxed question number and its answer digit CAREFULLY without skipping or shifting any row!
Return ONLY valid JSON:
{{
  "{d1}": {{"1": 1, "2": 2, ..., "58": 3}},
  "{d2}": {{"1": 4, "2": 2, ..., "58": 3}}
}}"""
        parsed = call_gemini(api_key, prompt, [jpg], model=model, temperature=0.0)
        out: dict[str, dict[str, int]] = {}
        for d in (d1, d2):
            raw_d = parsed.get(str(d)) or {}
            clean_d: dict[str, int] = {}
            for qid in range(1, 59):
                val = raw_d.get(str(qid))
                if val is None and qid in raw_d:
                    val = raw_d[qid]
                iv = int(val)
                if iv not in (1, 2, 3, 4):
                    raise ValueError(f"Day {d} Q{qid} invalid answer {val}")
                clean_d[str(qid)] = iv
            out[str(d)] = clean_d
        return d1, d2, out

    todo = []
    for pno, d1, d2 in pages_spec:
        ok1 = isinstance(answers.get(str(d1)), dict) and len(answers[str(d1)]) == 58
        ok2 = isinstance(answers.get(str(d2)), dict) and len(answers[str(d2)]) == 58
        if not (ok1 and ok2):
            todo.append((pno, d1, d2))

    log(f"Answer keys: {20 - len(todo)*2}/20 cached | Pages to extract: {len(todo)}")
    failed = []
    if todo:
        with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
            futs = {pool.submit(process_ans_page, it): it for it in todo}
            for fut in as_completed(futs):
                pno, d1, d2 = futs[fut]
                try:
                    _, _, res = fut.result()
                    with ans_lock:
                        answers.update(res)
                        ordered = {str(d): answers[str(d)] for d in range(1, 21) if str(d) in answers}
                        write_json_safe(ANSWERS_PATH, ordered)
                    log(f"  OK P{pno} -> Day {d1} & Day {d2} (58+58)")
                except Exception as e:
                    failed.append((pno, d1, d2, str(e)[:180]))
                    log(f"  ERR P{pno} (Day {d1}&{d2}): {str(e)[:180]}")

    valid_days = [d for d in range(1, 21) if isinstance(answers.get(str(d)), dict) and len(answers[str(d)]) == 58]
    log(f"Answer keys validated: {len(valid_days)}/20 days complete")
    return 0 if len(valid_days) == 20 and not failed else 1


# ===================== PHASE B: QUESTIONS CHUNKS =====================

def build_chunk_prompt(day: int, chunk: int, day_ans: dict[str, int]) -> str:
    if chunk == 1:
        subset = {str(i): day_ans[str(i)] for i in range(1, 26)}
        return f"""Bạn là giáo viên JLPT N3 người Việt giàu kinh nghiệm. Hãy OCR chính xác 100% 4 trang ảnh đề thi "20日で合格 N3 - 第{day}日" (Phần 1: Câu 1 đến Câu 25), và bổ sung dịch nghĩa + giải thích chi tiết bằng tiếng Việt.

Đáp án chính thức TỪ SÁCH (BẮT BUỘC tuân theo 100%):
{json.dumps(subset, ensure_ascii=False)}

Cấu trúc:
- Câu 1–8 (`mondai`: "m1"): 問題1 Đọc Kanji. `prompt` là câu tiếng Nhật gốc (KHÔNG chèn furigana trên từ đang hỏi!), `underlined` là ĐÚNG từ/cụm gạch chân đang hỏi cách đọc. 4 lựa chọn `options` là hiragana.
- Câu 9–14 (`mondai`: "m2"): 問題2 Chọn Kanji. `prompt` là câu gốc, `underlined` là ĐÚNG từ hiragana gạch chân. 4 lựa chọn `options` là kanji.
- Câu 15–25 (`mondai`: "m3"): 問題3 Từ vựng ngữ cảnh. `prompt` là câu gốc có chỗ trống `(　)`. `underlined`: "". 4 lựa chọn `options`.
- Ngoài ra, lấy `tongueTwister`: câu nói líu lưỡi / thành ngữ tiếng Nhật nằm ngay dưới tiêu đề `第{day}日` trên ảnh 1 (bỏ furigana, chỉ lấy chữ gốc sạch).

Quy tắc chất lượng:
- MỖI câu phải có `vi`: bản dịch tiếng Việt tự nhiên của CẢ CÂU hoàn chỉnh (đã điền đáp án đúng).
- MỖI câu phải có `explain`: giải thích chi tiết tiếng Việt (2–4 câu):
  - Với m1/m2: ghi rõ chữ Hán, âm Hán Việt, cách đọc đúng, nghĩa của từ gạch chân và lưu ý dễ nhầm (nếu có).
  - Với m3: giải thích nghĩa của từ đúng trong ngữ cảnh câu và lý do ngắn gọn các phương án khác sai (nêu nghĩa từng từ nhiễu chính).
- Không bỏ sót câu nào từ 1 đến 25! Mọi câu có ĐÚNG 4 phần tử trong `options`.

Trả về DUY NHẤT JSON hợp lệ:
{{
  "tongueTwister": "...",
  "questions": [
    {{
      "id": 1,
      "mondai": "m1",
      "prompt": "...",
      "underlined": "...",
      "options": ["...", "...", "...", "..."],
      "answer": 1,
      "vi": "...",
      "explain": "..."
    }}
  ]
}}"""

    if chunk == 2:
        subset = {str(i): day_ans[str(i)] for i in range(26, 49)}
        return f"""Bạn là giáo viên JLPT N3 người Việt giàu kinh nghiệm. Hãy OCR chính xác 100% 4 trang ảnh đề thi "20日で合格 N3 - 第{day}日" (Phần 2: Câu 26 đến Câu 48), và bổ sung dịch nghĩa + giải thích chi tiết bằng tiếng Việt.

Lưu ý: Ảnh 1 có thể chứa cuối 問題3 (câu 23–25) ở nửa trên — hãy BỎ QUA câu 23–25, CHỈ lấy từ câu 26 đến câu 48!

Đáp án chính thức TỪ SÁCH (BẮT BUỘC tuân theo 100%):
{json.dumps(subset, ensure_ascii=False)}

Cấu trúc:
- Câu 26–30 (`mondai`: "m4"): 問題4 Đồng nghĩa. `prompt` là câu gốc, `underlined` là từ/cụm gạch chân. 4 lựa chọn `options`.
- Câu 31–35 (`mondai`: "m5"): 問題5 Cách dùng từ (用法). `prompt` CHỈ là từ khóa đang hỏi (ví dụ `"届く"`, `"とんでもない"`). `underlined`: "". `options` là 4 câu ví dụ hoàn chỉnh.
- Câu 36–48 (`mondai`: "m6"): 問題6 Ngữ pháp. `prompt` là câu gốc có chỗ trống `(　)`. `underlined`: "". 4 lựa chọn `options`.

Quy tắc chất lượng:
- Với m4: `vi` dịch câu gốc; `explain` giải thích nghĩa từ gạch chân + nghĩa 4 lựa chọn và vì sao đáp án chính thức sát nghĩa nhất.
- Với m5: `vi` dịch câu ĐÚNG (đáp án chính thức); `explain` nêu rõ nghĩa/cách dùng từ khóa và chỉ ra cụ thể vì sao 3 câu còn lại dùng sai (1 dòng ngắn mỗi câu nhiễu).
- Với m6: `vi` dịch câu hoàn chỉnh (đã điền đáp án đúng); `explain` gọi tên mẫu ngữ pháp N3, cấu trúc kết nối, ý nghĩa và lý do các phương án còn lại không hợp.
- Không bỏ sót câu nào từ 26 đến 48! Mọi câu có ĐÚNG 4 phần tử trong `options`.

Trả về DUY NHẤT JSON hợp lệ:
{{
  "questions": [
    {{
      "id": 26,
      "mondai": "m4",
      "prompt": "...",
      "underlined": "...",
      "options": ["...", "...", "...", "..."],
      "answer": 2,
      "vi": "...",
      "explain": "..."
    }}
  ]
}}"""

    # Chunk 3: Q49..58 + cloze passage
    subset = {str(i): day_ans[str(i)] for i in range(49, 59)}
    return f"""Bạn là giáo viên JLPT N3 người Việt giàu kinh nghiệm. Hãy OCR chính xác 100% 3 trang ảnh đề thi "20日で合格 N3 - 第{day}日" (Phần 3: Câu 49 đến Câu 58 + đoạn văn 問題8), và bổ sung dịch nghĩa + giải thích chi tiết bằng tiếng Việt.

Đáp án chính thức TỪ SÁCH (BẮT BUỘC tuân theo 100%):
{json.dumps(subset, ensure_ascii=False)}

Cấu trúc:
1. Câu 49–53 (`mondai`: "m7"): 問題7 Sắp xếp câu (Hái sao ★).
   - `prompt`: câu tiếng Nhật có đúng 4 gạch trống với dấu `★` ở vị trí thứ 3, dùng dạng `"＿＿＿ ＿＿＿ ★ ＿＿＿"`.
   - `options`: 4 mảnh ghép sạch (bỏ số thứ tự 1/2/3/4 ở đầu).
   - `starOrder`: mảng 4 số nguyên hoán vị của `[1, 2, 3, 4]` biểu diễn THỨ TỰ ghép đúng từ trái sang phải sao cho `starOrder[2]` (vị trí ★) BẮT BUỘC BẰNG đáp án chính thức!
   - `vi`: câu tiếng Nhật hoàn chỉnh + dịch tiếng Việt tự nhiên.
   - `explain`: giải thích từng bước ghép cụm từ / ngữ pháp (ví dụ: `3 → 1 → 2 → 4`) và lý do vị trí ★ là đáp án chính thức.
2. Đoạn văn 問題8:
   - `passage`: toàn bộ đoạn văn tiếng Nhật ở ảnh 2, giữ nguyên ngắt đoạn bằng `\\n\\n`, thay các ô trống số `54`..`58` thành `[54]`, `[55]`, `[56]`, `[57]`, `[58]` (bỏ furigana nhỏ nếu không cần thiết để text sạch).
   - `passageNotes`: mảng các chú thích `注1...`, `注2...` dưới đoạn văn (nếu không có thì để `[]`).
   - `passageVi`: bản dịch tiếng Việt tự nhiên của toàn bộ đoạn văn (đã điền sẵn đáp án đúng vào 54..58).
3. Câu 54–58 (`mondai`: "m8"): 問題8 Đục lỗ ngữ pháp/văn cảnh.
   - `prompt`: `"Chọn đáp án điền vào chỗ trống [54]"` (thay số tương ứng).
   - `options`: 4 lựa chọn sạch. (Nếu là dạng `a も / b と`, giữ nguyên rõ ràng!)
   - `vi`: dịch câu chứa chỗ trống (đã điền đáp án đúng).
   - `explain`: giải thích chi tiết dựa vào mạch văn đoạn văn trên, mẫu ngữ pháp và vì sao các lựa chọn khác không hợp ngữ cảnh.

Không bỏ sót câu nào từ 49 đến 58! Mọi câu có ĐÚNG 4 phần tử trong `options`.

Trả về DUY NHẤT JSON hợp lệ:
{{
  "passage": "...",
  "passageNotes": ["..."],
  "passageVi": "...",
  "questions": [
    {{
      "id": 49,
      "mondai": "m7",
      "prompt": "... ＿＿＿ ＿＿＿ ★ ＿＿＿ ...",
      "underlined": "",
      "options": ["...", "...", "...", "..."],
      "answer": 4,
      "starOrder": [3, 1, 4, 2],
      "vi": "...",
      "explain": "..."
    }}
  ]
}}"""


def validate_chunk_questions(chunk: int, qs: list[dict[str, Any]], day_ans: dict[str, int]) -> list[dict[str, Any]]:
    expected_ids = {
        1: list(range(1, 26)),
        2: list(range(26, 49)),
        3: list(range(49, 59)),
    }[chunk]
    by_id: dict[int, dict[str, Any]] = {}
    for q in qs:
        if not isinstance(q, dict):
            continue
        try:
            qid = int(q.get("id"))
        except Exception:
            continue
        if qid not in expected_ids:
            continue
        opts = [str(o).strip() for o in (q.get("options") or [])]
        if len(opts) != 4 or any(not o for o in opts):
            raise ValueError(f"Q{qid} options count={len(opts)}")
        official = int(day_ans[str(qid)])
        item: dict[str, Any] = {
            "id": qid,
            "mondai": MONDAI_MAP[qid],
            "prompt": str(q.get("prompt") or "").strip(),
            "underlined": str(q.get("underlined") or "").strip(),
            "options": opts,
            "answer": official,
            "vi": str(q.get("vi") or "").strip(),
            "explain": str(q.get("explain") or "").strip(),
        }
        if not item["underlined"]:
            del item["underlined"]
        if item["mondai"] == "m7":
            so = q.get("starOrder")
            if (
                isinstance(so, list)
                and len(so) == 4
                and sorted(int(x) for x in so) == [1, 2, 3, 4]
                and int(so[2]) == official
            ):
                item["starOrder"] = [int(x) for x in so]
        if not item["prompt"]:
            raise ValueError(f"Q{qid} empty prompt")
        if not item["explain"]:
            raise ValueError(f"Q{qid} empty explain")
        by_id[qid] = item

    missing = [qid for qid in expected_ids if qid not in by_id]
    if missing:
        raise ValueError(f"Chunk {chunk} missing questions: {missing}")
    return [by_id[qid] for qid in expected_ids]


def run_questions_phase(
    api_key: str,
    doc: pymupdf.Document,
    days: list[int],
    model: str,
    workers: int,
    force: bool,
) -> int:
    if not ANSWERS_PATH.exists():
        raise RuntimeError("Missing official answer keys. Run --phase answers first.")
    all_answers: dict[str, dict[str, int]] = json.loads(ANSWERS_PATH.read_text(encoding="utf-8"))
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)

    jobs: list[tuple[int, int]] = []
    for d in days:
        for c in (1, 2, 3):
            out_file = CHUNKS_DIR / f"day{d:02d}_c{c}.json"
            if not force and out_file.exists():
                try:
                    existing = json.loads(out_file.read_text(encoding="utf-8"))
                    validate_chunk_questions(c, existing.get("questions") or [], all_answers[str(d)])
                    if c == 3 and not (existing.get("passage") or "").strip():
                        raise ValueError("empty passage")
                    continue
                except Exception:
                    pass
            jobs.append((d, c))

    log(f"Question chunks: {len(days)*3 - len(jobs)}/{len(days)*3} cached | To extract: {len(jobs)}")
    if not jobs:
        return 0

    def process_job(job: tuple[int, int]) -> tuple[int, int, str]:
        d, c = job
        pnos = day_pages(d)
        slice_pnos = {
            1: pnos[0:4],
            2: pnos[3:7],
            3: pnos[7:10],
        }[c]
        imgs = [render_page_jpg(doc, p, dpi=145, max_width=1100, quality=82) for p in slice_pnos]
        day_ans = all_answers[str(d)]
        prompt = build_chunk_prompt(d, c, day_ans)

        last_err: Exception | None = None
        for attempt in range(3):
            try:
                parsed = call_gemini(api_key, prompt, imgs, model=model, temperature=0.1)
                clean_qs = validate_chunk_questions(c, parsed.get("questions") or [], day_ans)
                record: dict[str, Any] = {"day": d, "chunk": c, "questions": clean_qs}
                if c == 1:
                    record["tongueTwister"] = str(parsed.get("tongueTwister") or "").strip()
                if c == 3:
                    passage = str(parsed.get("passage") or "").strip()
                    if not passage:
                        raise ValueError("Missing passage text in chunk 3")
                    record["passage"] = passage
                    record["passageNotes"] = [
                        str(n).strip() for n in (parsed.get("passageNotes") or []) if str(n).strip()
                    ]
                    record["passageVi"] = str(parsed.get("passageVi") or "").strip()
                write_json_safe(CHUNKS_DIR / f"day{d:02d}_c{c}.json", record)
                return d, c, f"OK ({len(clean_qs)} qs)"
            except Exception as e:
                last_err = e
                time.sleep(2.0 * (attempt + 1))
        assert last_err is not None
        raise last_err

    done = 0
    failed = []
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
        futs = {pool.submit(process_job, j): j for j in jobs}
        for fut in as_completed(futs):
            d, c = futs[fut]
            try:
                _, _, msg = fut.result()
                done += 1
                log(f"[{done}/{len(jobs)}] Day {d:02d} chunk {c}: {msg}")
            except Exception as e:
                failed.append((d, c, str(e)[:200]))
                log(f"[ERR] Day {d:02d} chunk {c}: {str(e)[:200]}")

    log(f"Done in {time.time()-t0:.1f}s | OK={done} | FAILED={len(failed)}")
    if failed:
        for d, c, err in failed:
            log(f"  FAIL day{d:02d}_c{c}: {err}")
        return 1
    return 0


# ===================== PHASE C: ASSEMBLE & VALIDATE =====================

def run_assemble_phase() -> int:
    all_answers: dict[str, dict[str, int]] = json.loads(ANSWERS_PATH.read_text(encoding="utf-8"))
    exams: list[dict[str, Any]] = []
    star_missing = []

    for d in range(1, 21):
        c1 = json.loads((CHUNKS_DIR / f"day{d:02d}_c1.json").read_text(encoding="utf-8"))
        c2 = json.loads((CHUNKS_DIR / f"day{d:02d}_c2.json").read_text(encoding="utf-8"))
        c3 = json.loads((CHUNKS_DIR / f"day{d:02d}_c3.json").read_text(encoding="utf-8"))

        qs = c1["questions"] + c2["questions"] + c3["questions"]
        assert len(qs) == 58, f"Day {d} has {len(qs)} questions"
        for q in qs:
            assert q["id"] >= 1 and q["id"] <= 58
            assert q["mondai"] == MONDAI_MAP[q["id"]]
            assert len(q["options"]) == 4
            assert q["answer"] == int(all_answers[str(d)][str(q["id"])])
            assert q["explain"]
            if q["mondai"] == "m7" and "starOrder" not in q:
                star_missing.append((d, q["id"]))

        assert [q["id"] for q in qs] == list(range(1, 59)), f"Day {d} ids out of order"
        assert c3.get("passage"), f"Day {d} empty passage"

        exams.append(
            {
                "day": d,
                "title": f"Đề {d} (第{d}日)",
                "tongueTwister": c1.get("tongueTwister") or "",
                "passage": c3.get("passage") or "",
                "passageNotes": c3.get("passageNotes") or [],
                "passageVi": c3.get("passageVi") or "",
                "questions": qs,
            }
        )

    write_json_safe(OUT_PATH, exams)
    size_kb = OUT_PATH.stat().st_size / 1024
    total_q = sum(len(e["questions"]) for e in exams)
    log(f"ASSEMBLED: {len(exams)} exams | {total_q} questions | {size_kb:.1f} KB -> {OUT_PATH}")
    if star_missing:
        log(f"WARNING starOrder missing/mismatched on: {star_missing}")
    return 0


def parse_days(spec: str | None) -> list[int]:
    if not spec:
        return list(range(1, 21))
    out: list[int] = []
    for part in spec.split(","):
        part = part.strip()
        if "-" in part:
            a, b = part.split("-", 1)
            out.extend(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return sorted(set(d for d in out if 1 <= d <= 20))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--phase", choices=["answers", "questions", "assemble"], required=True)
    ap.add_argument("--days", help="Days to extract, e.g. '1' or '2-20'")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    if args.phase == "assemble":
        return run_assemble_phase()

    api_key = load_api_key()
    doc = pymupdf.open(str(find_pdf()))
    if args.phase == "answers":
        return run_answers_phase(api_key, doc, args.model, args.workers)
    return run_questions_phase(api_key, doc, parse_days(args.days), args.model, args.workers, args.force)


if __name__ == "__main__":
    raise SystemExit(main())
