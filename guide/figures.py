"""Print-clean figures for the lessons that need a picture."""

from __future__ import annotations

import io
import re
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Arc, Ellipse, Polygon, Wedge

NAVY = "#1B3A4B"
TEAL = "#0F6E6B"
GOLD = "#B0893E"
INK = "#243038"
CREAM = "#F4EFE4"
LIGHT = "#E7F2F1"

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "guide" / "assets"


def _style() -> None:
    plt.rcParams.update(
        {
            "font.family": "DejaVu Sans",
            "font.size": 12,
            "text.color": INK,
            "axes.edgecolor": NAVY,
            "axes.labelcolor": NAVY,
            "xtick.color": NAVY,
            "ytick.color": NAVY,
            "axes.titlecolor": NAVY,
            "figure.facecolor": "white",
            "savefig.facecolor": "white",
            "axes.linewidth": 1.1,
            # Text becomes outlines from the font matplotlib ships, and ids come
            # from a fixed salt, so the SVG is byte-identical on every machine.
            "svg.fonttype": "path",
            "svg.hashsalt": "sat-math",
        }
    )


def _short(value: float) -> str:
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return "0" if text in ("", "-0") else text


def _tidy_svg(text: str) -> str:
    """Round coordinates to 0.01 so float noise from one CPU to the next disappears.

    Glyph scale factors such as scale(0.015625) stay exact.
    """
    parts = re.split(r"(scale\([^)]*\))", text)
    for index in range(0, len(parts), 2):
        parts[index] = re.sub(
            r"(?<![\w#.])-?\d+\.\d{3,}",
            lambda match: _short(float(match.group(0))),
            parts[index],
        )
    return "".join(parts)


def _save(fig: plt.Figure, name: str) -> Path:
    """Write a print PNG for the Word book and a vector SVG for the website."""
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    path = ASSET_DIR / f"{name}.png"
    options = dict(bbox_inches="tight", pad_inches=0.18)
    fig.savefig(path, dpi=300, **options)
    svg = io.StringIO()
    fig.savefig(svg, format="svg", metadata={"Date": None}, **options)
    (ASSET_DIR / f"{name}.svg").write_text(_tidy_svg(svg.getvalue()), encoding="utf-8")
    plt.close(fig)
    return path


def _number_line() -> None:
    fig, ax = plt.subplots(figsize=(7.4, 2.8))
    ax.set_xlim(-5.6, 5.6)
    ax.set_ylim(-1.15, 1.55)
    ax.axis("off")
    ax.annotate(
        "",
        xy=(5.35, 0),
        xytext=(-5.35, 0),
        arrowprops=dict(arrowstyle="<->", color=NAVY, lw=1.6),
    )
    for tick in range(-5, 6):
        ax.plot([tick, tick], [-0.08, 0.08], color=NAVY, lw=1.1)
        ax.text(tick, -0.28, str(tick), ha="center", va="top", fontsize=11, color=NAVY)
    ax.plot([-4, 3], [0, 0], color=TEAL, lw=4, solid_capstyle="butt", zorder=2)
    for point, name in ((-4, "A"), (3, "B")):
        ax.scatter([point], [0], s=46, color=TEAL, zorder=3)
        ax.text(point, 0.22, name, ha="center", va="bottom", fontsize=13, color=TEAL)
    ax.annotate(
        "",
        xy=(3, 0.72),
        xytext=(-4, 0.72),
        arrowprops=dict(arrowstyle="<->", color=GOLD, lw=1.3),
    )
    ax.text( -0.5, 0.86, "|3 − (−4)| = 7", ha="center", va="bottom", fontsize=12, color=INK)
    ax.text(0, -0.95, "0", ha="center", color=NAVY, fontsize=11)
    _save(fig, "number_line")


def _line_slope() -> None:
    fig, ax = plt.subplots(figsize=(7.2, 4.6))
    ax.axhline(0, color="#9AABA3", lw=1)
    ax.axvline(0, color="#9AABA3", lw=1)
    xs = [-1, 4]
    ax.plot(xs, [2 * x + 1 for x in xs], color=NAVY, lw=2.2, zorder=2)
    ax.plot([0, 2, 2], [1, 1, 5], color=GOLD, lw=1.5, zorder=3)
    ax.scatter([0, 2], [1, 5], s=42, color=TEAL, zorder=4)
    ax.annotate("(0, 1)", (0, 1), textcoords="offset points", xytext=(-44, 4), color=INK, fontsize=11)
    ax.annotate("(2, 5)", (2, 5), textcoords="offset points", xytext=(-44, 4), color=INK, fontsize=11)
    ax.text(1, 0.72, "Δx = 2", ha="center", va="top", color=GOLD, fontsize=11)
    ax.text(2.12, 3, "Δy = 4", ha="left", va="center", color=GOLD, fontsize=11)
    ax.text(3.2, 6.4, "y = 2x + 1", color=NAVY, fontsize=13)
    ax.set_xlim(-1.4, 4.4)
    ax.set_ylim(-1.2, 8.2)
    ax.set_xlabel("x")
    ax.set_ylabel("y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    _save(fig, "line_slope")


def _parabola() -> None:
    fig, axes = plt.subplots(1, 2, figsize=(7.6, 3.8))
    left, right = axes
    import numpy as np

    x_left = np.linspace(-0.2, 4.2, 200)
    left.plot(x_left, x_left**2 - 4 * x_left + 3, color=NAVY, lw=2.2)
    left.scatter([1, 3, 2], [0, 0, -1], color=TEAL, s=36, zorder=3)
    left.annotate("root", (1, 0), textcoords="offset points", xytext=(-18, 8), fontsize=10, color=TEAL)
    left.annotate("root", (3, 0), textcoords="offset points", xytext=(4, 8), fontsize=10, color=TEAL)
    left.annotate("vertex (2, −1)", (2, -1), textcoords="offset points", xytext=(-20, -16), fontsize=10, color=INK)
    left.axhline(0, color="#9AABA3", lw=1)
    left.axvline(0, color="#9AABA3", lw=1)
    left.set_title("y = x² − 4x + 3", fontsize=12, color=NAVY, pad=8)
    left.set_xlim(-0.6, 4.6)
    left.set_ylim(-2.2, 4.2)

    x_right = np.linspace(-1.2, 3.2, 200)
    y_right = -((x_right - 1) ** 2) + 4
    right.plot(x_right, y_right, color=NAVY, lw=2.2)
    right.scatter([1], [4], color=TEAL, s=36, zorder=3)
    right.annotate("maximum (1, 4)", (1, 4), textcoords="offset points", xytext=(-18, 8), fontsize=10, color=INK)
    right.axhline(0, color="#9AABA3", lw=1)
    right.axvline(0, color="#9AABA3", lw=1)
    right.set_title("y = −(x − 1)² + 4", fontsize=12, color=NAVY, pad=8)
    right.set_xlim(-1.5, 3.5)
    right.set_ylim(-1.5, 5.3)

    for ax in axes:
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        ax.set_xlabel("x")
        ax.set_ylabel("y")
    fig.tight_layout()
    _save(fig, "parabola")


def _triangle() -> None:
    fig, ax = plt.subplots(figsize=(6.4, 4.8))
    ax.set_aspect("equal")
    ax.axis("off")
    points = [(0, 0), (4, 0), (0, 3)]
    poly = Polygon(points, closed=True, fill=True, facecolor=LIGHT, edgecolor=NAVY, lw=2.2)
    ax.add_patch(poly)
    square = Polygon([(0, 0.28), (0.28, 0.28), (0.28, 0)], closed=False, fill=False, edgecolor=GOLD, lw=1.3)
    ax.add_patch(square)
    ax.text(2, -0.28, "4", ha="center", va="top", fontsize=14, color=NAVY)
    ax.text(-0.22, 1.5, "3", ha="right", va="center", fontsize=14, color=NAVY)
    ax.text(2.15, 1.7, "5", ha="left", va="center", fontsize=14, color=TEAL)
    ax.set_xlim(-0.9, 4.8)
    ax.set_ylim(-0.7, 3.55)
    _save(fig, "triangle")


def _circle() -> None:
    fig, ax = plt.subplots(figsize=(5.6, 5.6))
    ax.set_aspect("equal")
    ax.axis("off")
    wedge = Wedge((0, 0), 1, 0, 72, facecolor=CREAM, edgecolor=GOLD, lw=1.4)
    ax.add_patch(wedge)
    circle = plt.Circle((0, 0), 1, fill=False, edgecolor=NAVY, lw=2.1)
    ax.add_patch(circle)
    ax.plot([0, 1], [0, 0], color=TEAL, lw=1.6)
    import math

    ax.plot([0, math.cos(math.radians(72))], [0, math.sin(math.radians(72))], color=TEAL, lw=1.6)
    ax.scatter([0], [0], s=28, color=NAVY, zorder=3)
    ax.text(-0.08, -0.1, "O", ha="right", va="top", fontsize=12, color=NAVY)
    ax.text(0.48, -0.12, "r", color=TEAL, fontsize=13)
    ax.text(0.3, 0.2, "72°", color=GOLD, fontsize=13)
    ax.annotate(
        "yoy / arc",
        xy=(math.cos(math.radians(36)) * 1.02, math.sin(math.radians(36)) * 1.02),
        xytext=(1.25, 0.85),
        fontsize=12,
        color=NAVY,
        arrowprops=dict(arrowstyle="->", color=NAVY, lw=0.8),
    )
    ax.set_xlim(-1.35, 1.7)
    ax.set_ylim(-1.35, 1.45)
    _save(fig, "circle")


def _scatter() -> None:
    fig, ax = plt.subplots(figsize=(7.2, 4.6))
    points = [(1, 1.6), (2, 3.9), (3, 4.6), (4, 6.9), (5, 8)]
    xs, ys = zip(*points)
    ax.scatter(xs, ys, s=48, color=TEAL, zorder=3)
    line_x = [0.4, 6]
    ax.plot(line_x, [1.5 * x + 0.5 for x in line_x], color=NAVY, lw=2)
    ax.text(3.9, 7.6, "y = 1.5x + 0.5", ha="right", fontsize=13, color=NAVY)
    ax.set_xlim(0, 6.4)
    ax.set_ylim(0, 10.5)
    ax.set_xlabel("x")
    ax.set_ylabel("y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    _save(fig, "scatter")


def _area_model() -> None:
    fig, ax = plt.subplots(figsize=(6.0, 4.2))
    ax.set_aspect("equal")
    ax.axis("off")
    wide, tall, five, two = 4.0, 2.6, 2.6, 1.2
    parts = (
        (0, two, wide, tall, LIGHT, "x²"),
        (wide, two, five, tall, CREAM, "5x"),
        (0, 0, wide, two, CREAM, "2x"),
        (wide, 0, five, two, "white", "10"),
    )
    for x, y, w, h, color, label in parts:
        ax.add_patch(plt.Rectangle((x, y), w, h, facecolor=color, edgecolor=NAVY, lw=1.8))
        ax.text(x + w / 2, y + h / 2, label, ha="center", va="center", fontsize=17, color=NAVY)
    top = two + tall + 0.2
    ax.text(wide / 2, top, "x", ha="center", va="bottom", fontsize=15, color=TEAL)
    ax.text(wide + five / 2, top, "5", ha="center", va="bottom", fontsize=15, color=TEAL)
    ax.text(-0.25, two + tall / 2, "x", ha="right", va="center", fontsize=15, color=TEAL)
    ax.text(-0.25, two / 2, "2", ha="right", va="center", fontsize=15, color=TEAL)
    ax.set_xlim(-0.8, wide + five + 0.2)
    ax.set_ylim(-0.2, top + 0.6)
    _save(fig, "area_model")


def _plain_axes(ax: plt.Axes) -> None:
    ax.axhline(0, color="#9AABA3", lw=1)
    ax.axvline(0, color="#9AABA3", lw=1)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.set_xlabel("x")
    ax.set_ylabel("y")


def _discriminant() -> None:
    import numpy as np

    fig, axes = plt.subplots(1, 3, figsize=(8.6, 3.3), sharey=True)
    xs = np.linspace(-0.3, 4.3, 200)
    cases = ((3, "D = 4 > 0", (1, 3)), (4, "D = 0", (2,)), (5, "D = −4 < 0", ()))
    for ax, (c, title, zeros) in zip(axes, cases):
        ax.plot(xs, xs**2 - 4 * xs + c, color=NAVY, lw=2.2)
        ax.scatter(zeros, [0] * len(zeros), color=TEAL, s=42, zorder=3)
        ax.set_title(f"y = x² − 4x + {c}\n{title}", fontsize=12, pad=8)
        _plain_axes(ax)
        ax.set_xlim(-0.6, 4.6)
        ax.set_ylim(-1.6, 5.2)
        ax.set_xticks(range(5))
    for ax in axes[1:]:
        ax.set_ylabel("")
    fig.tight_layout()
    _save(fig, "discriminant")


def _extraneous_root() -> None:
    import numpy as np

    fig, ax = plt.subplots(figsize=(6.6, 4.8))
    xs = -1.5 + np.linspace(0, 2.5, 200) ** 2
    root = np.sqrt(2 * xs + 3)
    ax.plot(xs, root, color=NAVY, lw=2.2)
    ax.plot(xs, -root, color=NAVY, lw=1.4, ls="--")
    ax.plot([-2.4, 4.4], [-2.4, 4.4], color=GOLD, lw=1.8)
    ax.scatter([3], [3], color=TEAL, s=52, zorder=4)
    ax.scatter([-1], [-1], facecolor="white", edgecolor=TEAL, lw=1.8, s=52, zorder=4)
    ax.annotate("(3, 3)", (3, 3), textcoords="offset points", xytext=(10, -16), fontsize=12)
    ax.annotate("(−1, −1)", (-1, -1), textcoords="offset points", xytext=(-66, -4), fontsize=12)
    ax.text(-0.15, 2.35, "y = √(2x + 3)", ha="right", color=NAVY, fontsize=12)
    ax.text(2.3, -2.35, "y = −√(2x + 3)", ha="left", color=NAVY, fontsize=12)
    ax.text(4.0, 4.25, "y = x", ha="right", color=GOLD, fontsize=12)
    _plain_axes(ax)
    ax.set_xlim(-3, 4.9)
    ax.set_ylim(-3.6, 4.8)
    fig.tight_layout()
    _save(fig, "extraneous_root")


def _nonlinear() -> None:
    import numpy as np

    fig, (left, right) = plt.subplots(1, 2, figsize=(8.4, 4.0))
    ts = np.linspace(0, 3.2, 200)
    left.plot(ts, 100 * 2**ts, color=NAVY, lw=2.2)
    left.plot(ts, 100 + 100 * ts, color=GOLD, lw=1.8)
    steps = np.arange(4)
    left.scatter(steps, 100 * 2**steps, color=TEAL, s=36, zorder=3)
    left.scatter(steps, 100 + 100 * steps, color=GOLD, s=28, zorder=3)
    left.text(2.75, 780, "y = 100 × 2ˣ", ha="right", fontsize=12, color=NAVY)
    left.text(3.3, 215, "y = 100 + 100x", ha="right", fontsize=12, color=GOLD)
    _plain_axes(left)
    left.set_xlim(-0.15, 3.4)
    left.set_ylim(0, 950)
    left.set_xticks(range(4))

    xs = np.linspace(-2.4, 5.6, 200)
    right.plot(xs, xs**2 - 2 * xs - 1, color=NAVY, lw=2.2)
    right.plot([-2.6, 5.8], [2 * x + 4 for x in (-2.6, 5.8)], color=GOLD, lw=1.8)
    right.scatter([-1, 5], [2, 14], color=TEAL, s=44, zorder=3)
    right.annotate("(−1, 2)", (-1, 2), textcoords="offset points", xytext=(8, -12), fontsize=11)
    right.annotate("(5, 14)", (5, 14), textcoords="offset points", xytext=(-52, 4), fontsize=11)
    right.text(1.9, 9.2, "y = 2x + 4", ha="right", fontsize=12, color=GOLD)
    right.text(3.0, -2.6, "y = x² − 2x − 1", ha="left", fontsize=12, color=NAVY)
    _plain_axes(right)
    right.set_xlim(-3, 6.4)
    right.set_ylim(-3.6, 17)
    right.set_yticks(range(-2, 17, 4))
    fig.tight_layout()
    _save(fig, "nonlinear")


def _blank(width: float, height: float, panels: int = 1):
    fig, axes = plt.subplots(1, panels, figsize=(width, height))
    for ax in [axes] if panels == 1 else axes:
        ax.set_aspect("equal")
        ax.axis("off")
    return fig, axes


def _parallel_lines() -> None:
    import math

    fig, ax = _blank(6.6, 4.6)
    slope = math.tan(math.radians(60))
    low, high = 0.0, 2.6
    for y, name in ((low, "n"), (high, "m")):
        ax.plot([-1.6, 4.6], [y, y], color=NAVY, lw=2.2)
        ax.text(4.75, y, name, fontsize=15, color=NAVY, va="center", style="italic")
        ax.plot([3.6, 3.8, 3.6], [y + 0.12, y, y - 0.12], color=NAVY, lw=1.6)
    ax.plot([-0.75, 2.25], [-0.75 * slope, 2.25 * slope], color=TEAL, lw=2.0)
    for y in (low, high):
        x = y / slope
        for dx, dy, label, color in (
            (0.52, 0.3, "60°", TEAL),
            (-0.4, 0.3, "120°", GOLD),
            (-0.62, -0.32, "60°", TEAL),
            (0.4, -0.32, "120°", GOLD),
        ):
            ax.text(x + dx, y + dy, label, ha="center", va="center", fontsize=13, color=color)
    ax.set_xlim(-1.8, 5.1)
    ax.set_ylim(-1.4, 4.0)
    _save(fig, "parallel_lines")


def _similar_triangles() -> None:
    fig, ax = _blank(6.0, 4.6)
    a, b, c = (2.6, 4.6), (0.0, 0.0), (6.4, 0.0)
    d = tuple(p + (r - p) * 2 / 3 for p, r in zip(a, b))
    e = tuple(p + (r - p) * 2 / 3 for p, r in zip(a, c))
    ax.add_patch(Polygon([a, b, c], closed=True, facecolor=CREAM, edgecolor=NAVY, lw=2.2))
    ax.add_patch(Polygon([a, d, e], closed=True, facecolor=LIGHT, edgecolor=TEAL, lw=2.0))
    for (x, y), name, dx, dy in (
        (a, "A", 0, 0.28),
        (b, "B", -0.28, -0.1),
        (c, "C", 0.28, -0.1),
        (d, "D", -0.3, 0.08),
        (e, "E", 0.3, 0.08),
    ):
        ax.text(x + dx, y + dy, name, ha="center", va="center", fontsize=14, color=NAVY)
    ax.text((a[0] + d[0]) / 2 - 0.3, (a[1] + d[1]) / 2 + 0.05, "4", fontsize=14, color=TEAL, ha="center")
    ax.text((d[0] + b[0]) / 2 - 0.3, (d[1] + b[1]) / 2 + 0.05, "2", fontsize=14, color=NAVY, ha="center")
    ax.text((d[0] + e[0]) / 2, d[1] - 0.15, "6", fontsize=14, color=TEAL, ha="center", va="top")
    ax.text((b[0] + c[0]) / 2, -0.15, "9", fontsize=14, color=NAVY, ha="center", va="top")
    ax.set_xlim(-0.7, 7.1)
    ax.set_ylim(-0.7, 5.2)
    _save(fig, "similar_triangles")


def _corner(ax: plt.Axes, x: float, y: float, size: float = 0.26, left: bool = False) -> None:
    step = -size if left else size
    ax.plot([x + step, x + step, x], [y, y + size, y + size], color=GOLD, lw=1.4)


def _right_triangles() -> None:
    fig, axes = _blank(7.8, 3.2, 3)
    root3 = 3**0.5
    cases = (
        (4.0, 3.0, "4", "3", "5", "", ""),
        (3.0, 3.0, "x", "x", "x√2", "45°", "45°"),
        (3.2 / root3, 3.2, "x", "x√3", "2x", "60°", "30°"),
    )
    for ax, (w, h, base, side, hyp, right, top) in zip(axes, cases):
        ax.add_patch(Polygon([(0, 0), (w, 0), (0, h)], closed=True, facecolor=LIGHT, edgecolor=NAVY, lw=2.2))
        _corner(ax, 0, 0)
        ax.text(w / 2, -0.15, base, ha="center", va="top", fontsize=15, color=NAVY)
        ax.text(-0.15, h / 2, side, ha="right", va="center", fontsize=15, color=NAVY)
        ax.text(w / 2 + 0.15, h / 2 + 0.12, hyp, ha="left", va="bottom", fontsize=15, color=TEAL)
        ax.text(w - 0.55, 0.08, right, ha="right", va="bottom", fontsize=11, color=GOLD)
        ax.text(0.07, h - 1.4, top, ha="left", va="top", fontsize=11, color=GOLD)
        ax.set_xlim(-1.0, 4.4)
        ax.set_ylim(-0.7, 3.5)
    fig.tight_layout()
    _save(fig, "right_triangles")


def _area_heights() -> None:
    fig, axes = _blank(7.8, 2.6, 3)
    shapes = (
        ([(0, 0), (4, 0), (1.3, 2.4)], 1.3),
        ([(0, 0), (3.2, 0), (4.3, 2.4), (1.1, 2.4)], 1.1),
        ([(0, 0), (4.4, 0), (3.2, 2.4), (1.0, 2.4)], 1.0),
    )
    labels = (((2, "b"), None), ((1.6, "b"), None), ((2.2, "b₂"), (2.1, "b₁")))
    for ax, (points, foot), (low, up) in zip(axes, shapes, labels):
        ax.add_patch(Polygon(points, closed=True, facecolor=LIGHT, edgecolor=NAVY, lw=2.2))
        ax.plot([foot, foot], [0, 2.4], color=TEAL, lw=1.8, ls="--")
        _corner(ax, foot, 0)
        ax.text(foot + 0.18, 1.2, "h", fontsize=15, color=TEAL, va="center")
        ax.text(low[0], -0.15, low[1], ha="center", va="top", fontsize=15, color=NAVY)
        if up:
            ax.text(up[0], 2.5, up[1], ha="center", va="bottom", fontsize=15, color=NAVY)
        ax.set_xlim(-0.3, 4.7)
        ax.set_ylim(-0.7, 3.1)
    fig.tight_layout()
    _save(fig, "area_heights")


def _solids() -> None:
    fig, axes = _blank(7.8, 3.6, 3)
    r, h, flat = 1.3, 3.0, 0.36

    def base(ax: plt.Axes, y: float) -> None:
        ax.add_patch(Arc((0, y), 2 * r, 2 * flat, theta1=180, theta2=360, color=NAVY, lw=2.2))
        ax.add_patch(Arc((0, y), 2 * r, 2 * flat, theta1=0, theta2=180, color=NAVY, lw=1.2, ls="--"))
        ax.plot([0, r], [y, y], color=TEAL, lw=1.8)
        ax.text(r / 2, y - 0.03, "r", fontsize=13, color=TEAL, ha="center", va="top")

    cylinder, cone, sphere = axes
    base(cylinder, 0)
    cylinder.add_patch(Ellipse((0, h), 2 * r, 2 * flat, facecolor=LIGHT, edgecolor=NAVY, lw=2.2))
    for x in (-r, r):
        cylinder.plot([x, x], [0, h], color=NAVY, lw=2.2)
    cylinder.text(r + 0.15, h / 2, "h", fontsize=15, color=GOLD, va="center")
    cylinder.set_title("V = πr²h", fontsize=14, color=NAVY)

    base(cone, 0)
    cone.plot([-r, 0, r], [0, h, 0], color=NAVY, lw=2.2)
    cone.plot([0, 0], [0, h], color=GOLD, lw=1.6, ls="--")
    cone.text(-0.12, h * 0.42, "h", fontsize=15, color=GOLD, ha="right", va="center")
    cone.set_title("V = (1/3)πr²h", fontsize=14, color=NAVY)

    sphere.add_patch(plt.Circle((0, h / 2), r, facecolor=LIGHT, edgecolor=NAVY, lw=2.2))
    base(sphere, h / 2)
    sphere.set_title("V = (4/3)πr³", fontsize=14, color=NAVY)
    for ax in axes:
        ax.set_xlim(-1.8, 1.9)
        ax.set_ylim(-0.6, 3.6)
    fig.tight_layout()
    _save(fig, "solids")


def _fraction_bar() -> None:
    fig, ax = _blank(7.6, 2.1)
    groups = ((0, 4, LIGHT, "1/3"), (4, 7, CREAM, "1/4"), (7, 12, "white", "50"))
    for start, end, color, label in groups:
        for x in range(start, end):
            ax.add_patch(plt.Rectangle((x, 0), 1, 1.3, facecolor=color, edgecolor=NAVY, lw=1.4))
        ax.plot([start + 0.1, end - 0.1], [-0.28, -0.28], color=TEAL, lw=1.8)
        ax.text((start + end) / 2, -0.45, label, ha="center", va="top", fontsize=16, color=NAVY)
    ax.add_patch(plt.Rectangle((0, 0), 12, 1.3, fill=False, edgecolor=NAVY, lw=2.4))
    ax.text(6, 1.45, "x", ha="center", va="bottom", fontsize=16, color=TEAL)
    ax.set_xlim(-0.2, 12.2)
    ax.set_ylim(-1.3, 2.2)
    _save(fig, "fraction_bar")


def _inequality_lines() -> None:
    fig, ax = _blank(7.0, 3.9)
    rows = ((3.4, "x > 4", 4, 6.6, False, None), (1.7, "x ≤ 2", 2, -4.6, True, None), (0, "−2 < x ≤ 4", -2, 4, False, True))
    for y, label, start, end, closed, other in rows:
        ax.annotate("", xy=(6.8, y), xytext=(-4.8, y), arrowprops=dict(arrowstyle="<->", color=NAVY, lw=1.3))
        for x in range(-4, 7):
            ax.plot([x, x], [y - 0.09, y + 0.09], color=NAVY, lw=1)
            ax.text(x, y - 0.2, str(x).replace("-", "−"), ha="center", va="top", fontsize=11, color=INK)
        ax.plot([start, end], [y, y], color=TEAL, lw=5, solid_capstyle="butt", zorder=2)
        for x, filled in ((start, closed), (end, other)):
            if filled is not None:
                ax.scatter([x], [y], s=95, facecolor=TEAL if filled else "white", edgecolor=TEAL, lw=2.2, zorder=3)
        ax.text(-4.8, y + 0.32, label, fontsize=14, color=NAVY, va="bottom")
    ax.set_xlim(-5, 7)
    ax.set_ylim(-0.8, 4.5)
    _save(fig, "inequality_lines")


def _system_lines() -> None:
    fig, axes = plt.subplots(1, 3, figsize=(8.0, 3.0), sharey=True)
    xs = [-0.6, 4.6]
    cases = (((-1, 4), (1, 0)), ((1, 1.6), (1, -0.8)), ((0.5, 1), (0.5, 1)))
    for ax, (one, two) in zip(axes, cases):
        _plain_axes(ax)
        ax.plot(xs, [one[0] * x + one[1] for x in xs], color=NAVY, lw=3.4 if one == two else 2.2)
        ax.plot(xs, [two[0] * x + two[1] for x in xs], color=GOLD, lw=2.0, ls="--" if one == two else "-")
        ax.set_xlim(-0.8, 4.8)
        ax.set_ylim(-0.9, 4.8)
        ax.set_xticks([])
        ax.set_yticks([])
    axes[0].scatter([2], [2], color=TEAL, s=60, zorder=4)
    axes[0].annotate("(x, y)", (2, 2), textcoords="offset points", xytext=(12, -5), fontsize=12)
    for ax in axes[1:]:
        ax.set_ylabel("")
    fig.tight_layout()
    _save(fig, "system_lines")


def _decimal_line() -> None:
    fig, ax = _blank(7.4, 2.0)
    ax.plot([0, 1], [0, 0], color=NAVY, lw=1.8)
    points = ((0, "0", "0"), (0.125, "1/8", "0.125"), (0.25, "1/4", "0.25"), (0.375, "3/8", "0.375"))
    points += ((0.5, "1/2", "0.5"), (0.75, "3/4", "0.75"), (1, "1", "1"))
    for x, fraction, decimal in points:
        ax.plot([x, x], [-0.05, 0.05], color=NAVY, lw=1.4)
        ax.scatter([x], [0], s=40, color=TEAL, zorder=3)
        ax.text(x, 0.12, fraction, ha="center", va="bottom", fontsize=14, color=TEAL)
        ax.text(x, -0.12, decimal, ha="center", va="top", fontsize=12, color=NAVY)
    ax.set_xlim(-0.06, 1.06)
    ax.set_ylim(-0.4, 0.42)
    ax.set_aspect("auto")
    _save(fig, "decimal_line")


def _percent_bar() -> None:
    fig, ax = _blank(7.4, 2.3)
    for i in range(4):
        ax.add_patch(plt.Rectangle((i, 0), 1, 0.9, facecolor=CREAM if i == 3 else LIGHT, edgecolor=NAVY, lw=1.6))
    for i in range(5):
        ax.text(i, 1.02, f"{25 * i}%", ha="center", va="bottom", fontsize=13, color=TEAL)
        ax.text(i, -0.12, f"${10 * i}", ha="center", va="top", fontsize=13, color=NAVY)
    ax.text(1.5, 0.45, "$30", ha="center", va="center", fontsize=16, color=NAVY)
    ax.text(3.5, 0.45, "−$10", ha="center", va="center", fontsize=16, color=GOLD)
    ax.set_xlim(-0.3, 4.3)
    ax.set_ylim(-0.6, 1.5)
    _save(fig, "percent_bar")


def _percent_steps() -> None:
    fig, ax = _blank(6.2, 3.6)
    for x, height, color in ((0, 100, LIGHT), (2, 120, CREAM), (4, 96, LIGHT)):
        ax.add_patch(plt.Rectangle((x, 0), 1.1, height, facecolor=color, edgecolor=NAVY, lw=1.8))
        ax.text(x + 0.55, height / 2, str(height), ha="center", va="center", fontsize=17, color=NAVY)
    for x, change, factor in ((1.55, "+20", "× 1.2"), (3.55, "−24", "× 0.8")):
        ax.annotate("", xy=(x + 0.36, 60), xytext=(x - 0.36, 60), arrowprops=dict(arrowstyle="->", color=TEAL, lw=2))
        ax.text(x, 67, factor, ha="center", va="bottom", fontsize=12, color=TEAL)
        ax.text(x, 53, change, ha="center", va="top", fontsize=13, color=GOLD)
    ax.plot([-0.2, 5.3], [0, 0], color=NAVY, lw=1.6)
    ax.set_xlim(-0.3, 5.4)
    ax.set_ylim(-6, 126)
    ax.set_aspect("auto")
    _save(fig, "percent_steps")


def _radical_square() -> None:
    fig, ax = _blank(4.4, 4.2)
    for i in range(3):
        for j in range(3):
            ax.add_patch(plt.Rectangle((i, j), 1, 1, facecolor=LIGHT if (i + j) % 2 else "white", edgecolor=NAVY, lw=1.4))
            ax.text(i + 0.5, j + 0.5, "2", ha="center", va="center", fontsize=17, color=NAVY)
        ax.text(i + 0.5, -0.12, "√2", ha="center", va="top", fontsize=15, color=TEAL)
        ax.text(-0.12, i + 0.5, "√2", ha="right", va="center", fontsize=15, color=TEAL)
    ax.text(1.5, 3.12, "√18 = 3√2", ha="center", va="bottom", fontsize=16, color=NAVY)
    ax.set_xlim(-0.6, 3.3)
    ax.set_ylim(-0.6, 3.6)
    ax.set_aspect("equal")
    _save(fig, "radical_square")


def _ratio_bars() -> None:
    fig, ax = _blank(7.4, 2.8)
    for y, count, color in ((1.35, 3, LIGHT), (0, 5, CREAM)):
        for i in range(count):
            ax.add_patch(plt.Rectangle((1.45 * i, y), 1.45, 0.9, facecolor=color, edgecolor=NAVY, lw=1.6))
            ax.text(1.45 * i + 0.725, y + 0.45, "k", ha="center", va="center", fontsize=15, color=NAVY)
        ax.text(-0.2, y + 0.45, f"{count}k", ha="right", va="center", fontsize=16, color=TEAL)
    ax.annotate("", xy=(4.38, 1.55), xytext=(7.22, 1.55), arrowprops=dict(arrowstyle="<->", color=GOLD, lw=1.8))
    ax.text(5.8, 1.68, "2k = 16", ha="center", va="bottom", fontsize=15, color=GOLD)
    ax.set_xlim(-1.0, 7.5)
    ax.set_ylim(-0.2, 2.5)
    _save(fig, "ratio_bars")


def _table_graph() -> None:
    fig, (left, ax) = plt.subplots(1, 2, figsize=(7.8, 3.7), gridspec_kw=dict(width_ratios=(1, 2)))
    left.axis("off")
    rows = (("x", "y"), ("2", "7"), ("5", "16"), ("8", "25"))
    for i, row in enumerate(rows):
        for j, cell in enumerate(row):
            left.add_patch(plt.Rectangle((j, 3 - i), 1, 1, facecolor=LIGHT if i == 0 else "white", edgecolor=NAVY, lw=1.4))
            left.text(j + 0.5, 3.5 - i, cell, ha="center", va="center", fontsize=15, color=NAVY)
    left.set_xlim(-0.1, 2.1)
    left.set_ylim(-0.7, 4.7)
    ax.plot([0, 9], [1, 28], color=NAVY, lw=2)
    ax.scatter([2, 5, 8], [7, 16, 25], s=60, color=TEAL, zorder=3)
    ax.scatter([0], [1], s=60, facecolor="white", edgecolor=GOLD, lw=2.2, zorder=4, clip_on=False)
    for x, y in ((2, 7), (5, 16), (8, 25)):
        ax.annotate(f"({x}, {y})", (x, y), textcoords="offset points", xytext=(9, -14), fontsize=12, color=INK)
    ax.annotate("1", (0, 1), textcoords="offset points", xytext=(10, -5), fontsize=13, color=GOLD)
    ax.text(3.7, 20, "y = 3x + 1", ha="right", fontsize=14, color=NAVY)
    ax.set_xlim(0, 9.8)
    ax.set_ylim(0, 30)
    ax.set_xticks(range(0, 10))
    ax.set_xlabel("x")
    ax.set_ylabel("y")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    _save(fig, "table_graph")


def _mean_median() -> None:
    fig, ax = _blank(7.6, 3.6)
    for y, last, mean in ((2, 11, 7), (0, 31, 11)):
        ax.plot([2, 32], [y, y], color=NAVY, lw=1.6)
        for x, height in ((4, 0.2), (4, 0.5), (7, 0.2), (9, 0.2), (last, 0.2)):
            ax.scatter([x], [y + height], s=95, color=NAVY, zorder=3)
        for x in (4, 9, last):
            if x != mean:
                ax.text(x, y - 0.12, str(x), ha="center", va="top", fontsize=12, color=INK)
        shift = 0.35 if mean == 7 else 0
        ax.scatter([7 - shift], [y - 0.17], marker="^", s=130, color=TEAL, zorder=4)
        ax.scatter([mean + shift], [y - 0.17], marker="^", s=130, color=GOLD, zorder=4)
        ax.text(7, y - 0.36, "7", ha="center", va="top", fontsize=14, color=TEAL)
        if mean != 7:
            ax.text(mean, y - 0.36, str(mean), ha="center", va="top", fontsize=14, color=GOLD)
    ax.text(11, 1.88, "11", ha="center", va="top", fontsize=12, color=INK)
    ax.set_xlim(1.5, 32.5)
    ax.set_ylim(-0.9, 2.8)
    ax.set_aspect("auto")
    _save(fig, "mean_median")


def _two_way_table() -> None:
    fig, ax = _blank(5.6, 3.6)
    rows = (("", "✓", "✗", "Σ"), ("9-A", "18", "6", "24"), ("9-B", "12", "12", "24"), ("Σ", "30", "18", "48"))
    for i, row in enumerate(rows):
        for j, cell in enumerate(row):
            fill = CREAM if j == 1 and i else LIGHT if not i or not j else "white"
            ax.add_patch(plt.Rectangle((1.5 * j, 3 - i), 1.5, 1, facecolor=fill, edgecolor=NAVY, lw=1.2))
            ax.text(1.5 * j + 0.75, 3.5 - i, cell, ha="center", va="center", fontsize=16, color=NAVY)
    ax.add_patch(plt.Rectangle((1.5, 0), 1.5, 3, fill=False, edgecolor=GOLD, lw=3, zorder=4))
    ax.set_xlim(-0.1, 6.1)
    ax.set_ylim(-0.1, 4.1)
    _save(fig, "two_way_table")


def _margin_interval() -> None:
    fig, ax = _blank(7.4, 2.3)
    ax.annotate("", xy=(74, 0), xytext=(46, 0), arrowprops=dict(arrowstyle="<->", color=NAVY, lw=1.5))
    ax.plot([58, 66], [0, 0], color=TEAL, lw=7, solid_capstyle="butt", zorder=2)
    for x in (50, 58, 62, 66, 70):
        inside = 58 <= x <= 66
        ax.plot([x, x], [-0.12, 0.12], color=NAVY, lw=1.6, zorder=3)
        ax.text(x, -0.22, f"{x}%", ha="center", va="top", fontsize=14, color=TEAL if inside else INK)
    for x, end, label in ((60, 58, "−4"), (64, 66, "+4")):
        ax.annotate("", xy=(end, 0.42), xytext=(62, 0.42), arrowprops=dict(arrowstyle="->", color=GOLD, lw=1.8))
        ax.text(x, 0.5, label, ha="center", va="bottom", fontsize=14, color=GOLD)
    ax.set_xlim(45, 75)
    ax.set_ylim(-0.7, 1.0)
    ax.set_aspect("auto")
    _save(fig, "margin_interval")


def _fraction_grid() -> None:
    fig, ax = _blank(5.6, 4.2)
    for x in range(5):
        for y in range(4):
            color = LIGHT if x < 2 else CREAM if y == 3 else "white"
            ax.add_patch(plt.Rectangle((x, y), 1, 1, facecolor=color, edgecolor=NAVY, lw=1.3))
    for x, y, label, color in ((1, 2, "2/5", TEAL), (3.5, 3.5, "3/20", GOLD), (3.5, 1.5, "9/20", NAVY)):
        ax.text(x, y, label, ha="center", va="center", fontsize=20, color=color, bbox=dict(facecolor="white", edgecolor="none", pad=3))
    ax.add_patch(plt.Rectangle((0, 0), 5, 4, fill=False, edgecolor=NAVY, lw=2.6))
    ax.set_xlim(-0.1, 5.1)
    ax.set_ylim(-0.1, 4.1)
    _save(fig, "fraction_grid")


def _module_plan() -> None:
    fig, ax = _blank(7.4, 1.9)
    for start, end, color, label in ((0, 25, LIGHT, "1"), (25, 33, CREAM, "2"), (33, 35, GOLD, "3")):
        ax.add_patch(plt.Rectangle((start, 0), end - start, 1, facecolor=color, edgecolor=NAVY, lw=1.6))
        ax.text((start + end) / 2, 0.5, label, ha="center", va="center", fontsize=17, color="white" if color == GOLD else NAVY)
    for x in (0, 25, 33, 35):
        ax.text(x + (0.35 if x == 35 else -0.35 if x == 33 else 0), -0.15, str(x), ha="center", va="top", fontsize=13, color=TEAL)
    ax.set_xlim(-0.8, 36)
    ax.set_ylim(-0.7, 1.15)
    ax.set_aspect("auto")
    _save(fig, "module_plan")


def _vertex_line() -> None:
    fig, ax = plt.subplots(figsize=(5.6, 4.4))
    _plain_axes(ax)
    xs = [i / 20 for i in range(-10, 91)]
    ax.plot(xs, [x * x - 4 * x + 7 for x in xs], color=NAVY, lw=2.4)
    for k, color, style in ((5, INK, "--"), (3, TEAL, "-"), (1.5, INK, "--")):
        ax.plot([-0.7, 4.7], [k, k], color=color, lw=1.4 if style == "--" else 2.4, ls=style, zorder=1)
    ax.text(4.75, 3, "k = 3", va="center", fontsize=13, color=TEAL)
    ax.scatter([2], [3], s=70, color=TEAL, zorder=4)
    ax.annotate("(2, 3)", (2, 3), textcoords="offset points", xytext=(0, -20), ha="center", fontsize=13, color=TEAL)
    root = 2 ** 0.5
    ax.scatter([2 - root, 2 + root], [5, 5], s=36, color=INK, zorder=4)
    ax.set_xlim(-0.8, 5.6)
    ax.set_ylim(-0.4, 9)
    fig.tight_layout()
    _save(fig, "vertex_line")


def _radius_trap() -> None:
    fig, ax = _blank(5.0, 4.9)
    ax.add_patch(plt.Circle((0, 0), 10, facecolor="white", edgecolor=GOLD, lw=2, ls="--"))
    ax.add_patch(plt.Circle((0, 0), 5, facecolor=LIGHT, edgecolor=TEAL, lw=2.4))
    ax.plot([0, 5], [0, 0], color=TEAL, lw=2.4)
    ax.scatter([0], [0], s=36, color=NAVY, zorder=4)
    ax.text(2.5, 0.35, "5", ha="center", va="bottom", fontsize=15, color=TEAL)
    ax.text(0, -2.6, "25π", ha="center", va="center", fontsize=18, color=NAVY)
    ax.text(0, 7.3, "100π", ha="center", va="center", fontsize=18, color=GOLD)
    ax.plot([0, -7.07], [0, 7.07], color=GOLD, lw=1.6, ls="--")
    ax.text(-5.2, 6.1, "10", ha="center", va="bottom", fontsize=15, color=GOLD)
    ax.set_xlim(-10.4, 10.4)
    ax.set_ylim(-10.4, 10.4)
    _save(fig, "radius_trap")


def make_figures() -> dict[str, Path]:
    _style()
    _number_line()
    _line_slope()
    _parabola()
    _triangle()
    _circle()
    _scatter()
    _area_model()
    _discriminant()
    _extraneous_root()
    _nonlinear()
    _parallel_lines()
    _similar_triangles()
    _right_triangles()
    _area_heights()
    _solids()
    _fraction_bar()
    _inequality_lines()
    _system_lines()
    _decimal_line()
    _percent_bar()
    _percent_steps()
    _radical_square()
    _ratio_bars()
    _table_graph()
    _mean_median()
    _two_way_table()
    _margin_interval()
    _fraction_grid()
    _module_plan()
    _vertex_line()
    _radius_trap()
    names = (
        "number_line",
        "line_slope",
        "parabola",
        "triangle",
        "circle",
        "scatter",
        "area_model",
        "discriminant",
        "extraneous_root",
        "nonlinear",
        "parallel_lines",
        "similar_triangles",
        "right_triangles",
        "area_heights",
        "solids",
        "fraction_bar",
        "inequality_lines",
        "system_lines",
        "decimal_line",
        "percent_bar",
        "percent_steps",
        "radical_square",
        "ratio_bars",
        "table_graph",
        "mean_median",
        "two_way_table",
        "margin_interval",
        "fraction_grid",
        "module_plan",
        "vertex_line",
        "radius_trap",
    )
    return {name: ASSET_DIR / f"{name}.png" for name in names}


if __name__ == "__main__":
    paths = make_figures()
    for name, path in paths.items():
        print(f"{name}: {path} ({path.stat().st_size} bytes)")
