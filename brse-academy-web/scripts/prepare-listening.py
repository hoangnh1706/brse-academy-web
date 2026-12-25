"""Build the private N3 listening pack from the original Mimi Kara Oboeru files.
Requires Python 3 and Poppler's pdftoppm on PATH. Run from any directory.
Set LISTENING_N3_SOURCE to select another copy of the same PDF and two CDs.
"""
import json
import os
import subprocess
import zipfile
from pathlib import Path

app = Path(__file__).resolve().parents[1]
source = Path(os.getenv("LISTENING_N3_SOURCE", app.parent.parent / "document/N3/nghe"))
dest = app / "private/listening"
dest.mkdir(parents=True, exist_ok=True)

# These CDs use MPEG-1 Layer III, 128 kbps, 44.1 kHz. Count complete frames,
# ignoring metadata, so the displayed times match the recordings.
def duration(data):
    start = data.find(b"\xff\xfb\x92")
    if start < 0:
        raise ValueError("Expected the original N3 CD encoding")
    i = start
    frames = 0
    while i + 4 <= len(data) and data[i:i+2] == b"\xff\xfb":
        if data[i+2] & 0xfc != 0x90:
            raise ValueError("Unexpected MP3 encoding")
        i += 417 + ((data[i+2] >> 1) & 1)
        frames += 1
    if abs(len(data) - i) > 512 or not frames:
        raise ValueError(f"Unexpected audio end {len(data)-i}")
    return round(frames * 1152 / 44100, 3)

times = {}
for cd, count in [(1, 36), (2, 54)]:
    with zipfile.ZipFile(source / f"CD{cd}.zip") as archive:
        for n in range(1, count + 1):
            key = f"{cd}-{n:02}"
            audio = archive.read(f"CD{cd}/{n:02} Track {n}.mp3")
            times[key] = duration(audio)
            (dest / f"{key}.mp3").write_bytes(audio)
print(len(times), "recordings,", sum(times.values()), "seconds", flush=True)
pdf = source / "N3-mimi kara oboeru nghe.pdf"
subprocess.run(["pdftoppm", "-scale-to", "1750", "-gray", "-jpeg", "-jpegopt",
                "quality=88", str(pdf), str(dest / "p")], check=True)
for n in range(1, 169):
    assert (dest / f"p-{n:03}.jpg").stat().st_size > 0
(dest / "times.json").write_text(json.dumps(times), encoding="utf-8")
print("Ready:", dest)
