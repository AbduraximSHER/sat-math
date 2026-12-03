"""Tiny slide-video engine: cumulative board elements + Uzbek TTS narration -> MP4."""
from __future__ import annotations

import asyncio
import hashlib
import io
import os
import subprocess
import wave
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw, ImageFont

plt.rcParams["mathtext.fontset"] = "dejavusans"
plt.rcParams["font.family"] = "DejaVu Sans"

W, H = 1920, 1080
BG = (22, 32, 43)
INK = (242, 239, 230)
YEL = (246, 200, 95)
CYA = (111, 208, 224)
PNK = (255, 123, 156)
GRN = (143, 214, 148)
MUT = (140, 156, 170)
PANEL = (32, 45, 59)

HERE = Path(__file__).parent
CACHE = HERE / "cache"
CACHE.mkdir(exist_ok=True)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
VOICE = "uz-UZ-MadinaNeural"
RATE = "-6%"


def hexc(c):
    return "#%02x%02x%02x" % c


_tex_cache: dict = {}


def tex(s: str, size: int, color=INK, bold=False) -> Image.Image:
    key = (s, size, color, bold)
    if key in _tex_cache:
        return _tex_cache[key]
    fig = plt.figure(figsize=(0.1, 0.1), dpi=72)
    fig.text(0, 0, s, fontsize=size, color=hexc(color), fontweight="bold" if bold else "normal")
    buf = io.BytesIO()
    fig.savefig(buf, dpi=72, transparent=True, bbox_inches="tight", pad_inches=0.04)
    plt.close(fig)
    img = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
    _tex_cache[key] = img
    return img


# ---- elements: callables (img, draw) -> None -------------------------------------------

def T(x, y, s, size=46, color=INK, anchor="l", bold=False):
    def f(img, d):
        im = tex(s, size, color, bold)
        xx = x - im.width // 2 if anchor == "c" else (x - im.width if anchor == "r" else x)
        img.alpha_composite(im, (int(xx), int(y)))
    return f


def Box(x, y, w, h, color=YEL, width=4, fill=None, r=18):
    def f(img, d):
        d.rounded_rectangle([x, y, x + w, y + h], radius=r, outline=color, width=width, fill=fill)
    return f


def Line(x1, y1, x2, y2, color=INK, width=4):
    def f(img, d):
        d.line([x1, y1, x2, y2], fill=color, width=width)
    return f


def Arrow(x1, y1, x2, y2, color=YEL, width=5):
    import math
    def f(img, d):
        d.line([x1, y1, x2, y2], fill=color, width=width)
        a = math.atan2(y2 - y1, x2 - x1)
        L = 22
        p1 = (x2 - L * math.cos(a - 0.45), y2 - L * math.sin(a - 0.45))
        p2 = (x2 - L * math.cos(a + 0.45), y2 - L * math.sin(a + 0.45))
        d.polygon([(x2, y2), p1, p2], fill=color)
    return f


def Grid(x, y, n, cell, color=CYA, fill=(40, 70, 90)):
    def f(img, d):
        if fill is not None:
            d.rectangle([x, y, x + n * cell, y + n * cell], fill=fill)
        for i in range(n + 1):
            d.line([x + i * cell, y, x + i * cell, y + n * cell], fill=color, width=3)
            d.line([x, y + i * cell, x + n * cell, y + i * cell], fill=color, width=3)
    return f


def Circle(cx, cy, r, color=PNK, width=4):
    def f(img, d):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=width)
    return f


def Poly(points, color=PNK, width=5, fill=None):
    def f(img, d):
        d.polygon(points, outline=color, fill=fill, width=width)
    return f


def Rect(x, y, w, h, fill=(40, 70, 90), color=None, width=3):
    def f(img, d):
        d.rectangle([x, y, x + w, y + h], fill=fill, outline=color, width=width)
    return f


def Dot(x, y, r=9, color=YEL):
    def f(img, d):
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)
    return f


def Key(x, y, w, h, label, color=YEL):
    """Textbook 'key idea' panel with a coloured tab."""
    def f(img, d):
        d.rounded_rectangle([x, y, x + w, y + h], radius=16, fill=PANEL, outline=color, width=5)
        font = ImageFont.truetype(FONTB, 30)
        tw = d.textlength(label, font=font)
        d.rounded_rectangle([x + 28, y - 26, x + 28 + tw + 40, y + 20], radius=12, fill=color)
        d.text((x + 48, y - 21), label, font=font, fill=(22, 32, 43))
    return f


def Underline(x1, x2, y, color=PNK, width=5):
    return Line(x1, y, x2, y, color, width)


# ---- scenes ------------------------------------------------------------------------------

class Scene:
    def __init__(self, title: str):
        self.title = title
        self.board: list = []
        self.steps: list = []  # (snapshot, sentences, extra_silence)

    def clear(self):
        self.board = []

    def step(self, sentences, *elements, pause=0.0):
        self.board.extend(elements)
        if isinstance(sentences, str):
            sentences = [sentences]
        self.steps.append((list(self.board), list(sentences), pause))


def render(scene_title: str, elements, subtitle: str | None, index: str, progress: float = 0.0) -> Image.Image:
    img = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(img)
    if scene_title:
        d.text((80, 44), scene_title, font=ImageFont.truetype(FONTB, 40), fill=YEL)
        d.line([80, 108, W - 80, 108], fill=(60, 78, 96), width=3)
        d.text((W - 80, 52), "SAT Math · 1.9", font=ImageFont.truetype(FONT, 28), fill=MUT, anchor="ra")
        d.line([80, 108, 80 + int((W - 160) * progress), 108], fill=YEL, width=5)
    for e in elements:
        e(img, d)
    if subtitle:
        d.rectangle([0, 958, W, H], fill=(12, 18, 25))
        font = ImageFont.truetype(FONT, 34)
        words, lines, cur = subtitle.split(), [], ""
        for w_ in words:
            t = (cur + " " + w_).strip()
            if d.textlength(t, font=font) > W - 220:
                lines.append(cur)
                cur = w_
            else:
                cur = t
        lines.append(cur)
        lines = lines[-2:]
        y0 = 1019 - 22 * len(lines)
        for i, ln in enumerate(lines):
            d.text((W // 2, y0 + i * 44), ln, font=font, fill=INK, anchor="ma")
    return img.convert("RGB")


async def _tts_one(text: str, out: Path, sem):
    import edge_tts
    async with sem:
        for attempt in range(5):
            try:
                c = edge_tts.Communicate(text, VOICE, rate=RATE, proxy=os.environ.get("HTTPS_PROXY"))
                await c.save(str(out))
                if out.stat().st_size > 1000:
                    return
            except Exception as exc:  # noqa: BLE001
                print("retry", attempt, exc)
                await asyncio.sleep(2 + attempt * 2)
        raise RuntimeError(f"TTS failed: {text}")


def tts_all(texts):
    sem = asyncio.Semaphore(6)
    jobs = []
    paths = {}
    for t in texts:
        h = hashlib.sha1((VOICE + RATE + t).encode()).hexdigest()[:16]
        p = CACHE / f"{h}.mp3"
        paths[t] = p
        if not p.exists() or p.stat().st_size < 1000:
            jobs.append(_tts_one(t, p, sem))

    async def run():
        await asyncio.gather(*jobs)
    if jobs:
        asyncio.run(run())
    return paths


def to_wav(src: Path, pad: float) -> Path:
    out = src.with_suffix(f".p{int(pad*100)}.wav")
    if not out.exists():
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", f"apad=pad_dur={pad}",
                        "-ar", "48000", "-ac", "1", str(out)], check=True)
    return out


def silence(seconds: float) -> bytes:
    return b"\x00\x00" * int(48000 * seconds)


def build(scenes, out: Path, fps=30):
    frames_dir = HERE / "frames"
    frames_dir.mkdir(exist_ok=True)
    for f in frames_dir.glob("*.png"):
        f.unlink()
    texts = [s for sc in scenes for (_, sents, _) in sc.steps for s in sents]
    paths = tts_all(texts)

    pcm = bytearray()
    concat = []
    k = 0
    total = 0.0
    for si, sc in enumerate(scenes):
        for st, (elements, sents, pause) in enumerate(sc.steps):
            parts = sents or [None]
            for j, s in enumerate(parts):
                k += 1
                img = render(sc.title, elements, s, f"{si}.{st}.{j}", (si + 1) / len(scenes))
                fp = frames_dir / f"{k:04d}.png"
                img.save(fp)
                if s is None:
                    data = silence(pause or 1.5)
                else:
                    pad = 0.45 if j < len(parts) - 1 else 0.75
                    w = to_wav(paths[s], pad)
                    with wave.open(str(w)) as wf:
                        data = wf.readframes(wf.getnframes())
                    if j == len(parts) - 1 and pause:
                        data += silence(pause)
                # keep audio aligned to whole frames
                nframes = round(len(data) / 2 / 48000 * fps)
                need = int(nframes / fps * 48000) * 2
                data = data[:need] + b"\x00" * max(0, need - len(data))
                pcm += data
                dur = nframes / fps
                total += dur
                concat.append(f"file '{fp}'\nduration {dur:.6f}\n")
    concat.append(f"file '{frames_dir / f'{k:04d}.png'}'\n")
    (HERE / "frames.txt").write_text("".join(concat))
    with wave.open(str(HERE / "audio.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(48000)
        wf.writeframes(bytes(pcm))
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(HERE / "frames.txt"),
        "-i", str(HERE / "audio.wav"), "-vf", f"fps={fps},format=yuv420p", "-c:v", "libx264",
        "-preset", "medium", "-crf", "22", "-tune", "stillimage", "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart", "-shortest", str(out)], check=True)
    print(f"{out}  {total/60:.1f} min, {k} segments")
