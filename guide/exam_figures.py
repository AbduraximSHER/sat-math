"""Questions with a figure for the full practice tests.

Each generator returns a normal question (see guide.exam.q) plus three fields:
the drawing itself (SVG), and a text description in both languages. The
description holds everything needed to answer. The site uses it as the image's
alternative text; the Android app, which shows text only, adds it to the
question.
"""

from __future__ import annotations

import math
import random

import sympy as sp

from guide.bank import MINUS, c_num, c_pi, num, pi_text

NAVY, TEAL, GOLD, INK, GRID, FILL = "#1b3a4b", "#0f6e6b", "#8c6a2f", "#1f2933", "#d5dde0", "#e8f1f0"
FONT = "'Source Sans 3', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"


# --------------------------------------------------------------------------
# Drawing
# --------------------------------------------------------------------------


def n1(value: float) -> str:
    return f"{value:.1f}".rstrip("0").rstrip(".")


class Svg:
    def __init__(self, width: int, height: int):
        self.width, self.height, self.parts = width, height, []

    def line(self, x1, y1, x2, y2, color=NAVY, w=2.0, dash="", arrow=False):
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        extra += ' marker-end="url(#a)" marker-start="url(#a)"' if arrow else ""
        self.parts.append(
            f'<line x1="{n1(x1)}" y1="{n1(y1)}" x2="{n1(x2)}" y2="{n1(y2)}" stroke="{color}" stroke-width="{w}" stroke-linecap="round"{extra}/>'
        )

    def path(self, points, color=NAVY, w=2.4, fill="none", close=False):
        d = "M" + " L".join(f"{n1(x)} {n1(y)}" for x, y in points) + (" Z" if close else "")
        self.parts.append(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{w}" stroke-linejoin="round"/>')

    def arc(self, cx, cy, r, start, end, color=TEAL, w=2.0):
        """Counterclockwise from start to end, in degrees, with y up."""
        a, b = math.radians(start), math.radians(end)
        big = 1 if end - start > 180 else 0
        self.parts.append(
            f'<path d="M{n1(cx + r * math.cos(a))} {n1(cy - r * math.sin(a))} A{n1(r)} {n1(r)} 0 {big} 0 '
            f'{n1(cx + r * math.cos(b))} {n1(cy - r * math.sin(b))}" fill="none" stroke="{color}" stroke-width="{w}"/>'
        )

    def circle(self, cx, cy, r, color=NAVY, w=2.4, fill="none"):
        self.parts.append(f'<circle cx="{n1(cx)}" cy="{n1(cy)}" r="{n1(r)}" fill="{fill}" stroke="{color}" stroke-width="{w}"/>')

    def dot(self, x, y, color=TEAL, r=4.6):
        self.parts.append(f'<circle cx="{n1(x)}" cy="{n1(y)}" r="{r}" fill="{color}"/>')

    def rect(self, x, y, w, h, fill=FILL, color=NAVY, sw=1.6):
        self.parts.append(f'<rect x="{n1(x)}" y="{n1(y)}" width="{n1(w)}" height="{n1(h)}" fill="{fill}" stroke="{color}" stroke-width="{sw}"/>')

    def text(self, x, y, value, size=17, color=INK, anchor="middle", italic=False, bold=False, halo=False):
        style = (' font-style="italic"' if italic else "") + (' font-weight="700"' if bold else "")
        style += ' stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' if halo else ""
        self.parts.append(f'<text x="{n1(x)}" y="{n1(y)}" font-size="{size}" fill="{color}" text-anchor="{anchor}"{style}>{value}</text>')

    def out(self) -> str:
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.width} {self.height}" width="{self.width}" height="{self.height}" font-family="{FONT}">'
            f'<defs><marker id="a" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 Z" fill="{NAVY}"/></marker></defs>'
            f'<rect width="{self.width}" height="{self.height}" fill="#fff"/>{"".join(self.parts)}</svg>\n'
        )


class Plot:
    """Axes with a grid. Lines and curves are clipped to the window."""

    def __init__(self, xs, ys, xstep=1, ystep=1, xname="x", yname="y", width=420, height=380, every=1):
        self.svg = Svg(width, height)
        self.x0, self.x1 = xs
        self.y0, self.y1 = ys
        left = 44 if self.x0 >= 0 else 18
        self.box = (left, 26, width - 24, height - (44 if self.y0 >= 0 else 18))
        s = self.svg
        ax, ay = self.px(max(self.x0, 0)), self.py(max(self.y0, 0))
        count = lambda low, high, step: range(math.ceil(low / step), math.floor(high / step) + 1)  # noqa: E731
        for i in count(self.x0, self.x1, xstep):
            x = i * xstep
            s.line(self.px(x), self.box[1], self.px(x), self.box[3], GRID, 1)
        for i in count(self.y0, self.y1, ystep):
            y = i * ystep
            s.line(self.box[0], self.py(y), self.box[2], self.py(y), GRID, 1)
        s.line(self.box[0], ay, self.box[2] + 8, ay, NAVY, 1.8)
        s.line(ax, self.box[1] - 8, ax, self.box[3], NAVY, 1.8)
        for i in count(self.x0, self.x1, xstep):
            if i and i % every == 0:
                s.text(self.px(i * xstep), ay + 18, num(i * xstep), 14, halo=True)
        for i in count(self.y0, self.y1, ystep):
            if i and i % every == 0:
                s.text(ax - 7, self.py(i * ystep) + 5, num(i * ystep), 14, anchor="end", halo=True)
        if self.x0 >= 0 and self.y0 >= 0:
            s.text(ax - 7, ay + 16, "0", 14, anchor="end")
        if len(xname) == 1:
            s.text(self.box[2] + 14, ay - 6, xname, 17, NAVY, italic=True, halo=True)
            s.text(ax + 14, self.box[1] - 8, yname, 17, NAVY, italic=True, halo=True)
        else:
            s.text((self.box[0] + self.box[2]) / 2, height - 5, xname, 15, NAVY)
            s.text(self.box[0] - 34, 14, yname, 15, NAVY, anchor="start")

    def px(self, x) -> float:
        return self.box[0] + (float(x) - self.x0) / (self.x1 - self.x0) * (self.box[2] - self.box[0])

    def py(self, y) -> float:
        return self.box[3] - (float(y) - self.y0) / (self.y1 - self.y0) * (self.box[3] - self.box[1])

    def curve(self, f, color=TEAL, w=2.8):
        run: list[tuple[float, float]] = []
        steps = 240
        for i in range(steps + 1):
            x = self.x0 + (self.x1 - self.x0) * i / steps
            y = f(x)
            if self.y0 <= y <= self.y1:
                run.append((self.px(x), self.py(y)))
            elif run:
                break
        self.svg.path(run, color, w)

    def dot(self, x, y, label="", dx=9, dy=-9, color=NAVY, anchor="start"):
        self.svg.dot(self.px(x), self.py(y), color)
        if label:
            self.svg.text(self.px(x) + dx, self.py(y) + dy, label, 15, color, anchor=anchor, bold=True, halo=True)

    def out(self) -> str:
        return self.svg.out()


def pt(x, y) -> str:
    return f"({num(x)}, {num(y)})"


def figure(question, drawing, alt_en: str, alt_uz: str):
    question.update(figure=drawing.out(), altEn=alt_en, altUz=alt_uz)
    return question


# --------------------------------------------------------------------------
# Algebra
# --------------------------------------------------------------------------

SLOPES = [sp.Rational(p, d) for p, d in ((1, 1), (2, 1), (3, 1), (1, 2), (3, 2), (2, 3), (-1, 1), (-2, 1), (-3, 1), (-1, 2), (-3, 2), (-2, 3))]


def lattice(m, b, low=-5, high=5, skip=()):
    """Whole-number points of y = mx + b inside the window, left to right."""
    return [(x, int(m * x + b)) for x in range(low, high + 1) if (m * x + b).q == 1 and low <= m * x + b <= high and x not in skip]


def fig_line(rng: random.Random, level: int):
    from guide.exam import q

    while True:
        m = rng.choice(SLOPES)
        b = rng.choice([-4, -3, -2, -1, 1, 2, 3, 4])
        points = lattice(m, b)
        if len(points) >= 2:
            break
    first, last = (0, b), max(points, key=lambda p: abs(p[0]))
    if first == last:
        last = points[0]
    plot = Plot((-6, 6), (-6, 6), every=2)
    plot.curve(lambda x: float(m) * x + b)
    plot.dot(*first)
    plot.dot(*last)
    alt_en = f"A line in the xy-plane passes through the points {pt(*first)} and {pt(*last)}."
    alt_uz = f"Koordinata tekisligida to'g'ri chiziq {pt(*first)} va {pt(*last)} nuqtalardan o'tadi."
    dy, dx = last[1] - first[1], last[0] - first[0]
    if level == 1:
        item = q(
            skill="2.6",
            en="The graph of a line is shown. What is the slope of the line?",
            uz="Rasmda to'g'ri chiziq grafigi berilgan. Uning burchak koeffitsienti nechaga teng?",
            answer=num(m),
            sen=f"From {pt(*first)} to {pt(*last)}: slope = ({num(dy)})/({num(dx)}) = {num(m)}.",
            suz=f"{pt(*first)} dan {pt(*last)} gacha: burchak koeffitsienti = ({num(dy)})/({num(dx)}) = {num(m)}.",
            wrong=[num(-m), num(1 / m), num(b), num(-1 / m)],
            check=c_num(m),
        )
    elif level == 2:
        x = m.q * rng.randint(8 // m.q + 1, 15 // m.q + 1)
        y = m * x + b
        item = q(
            skill="2.6",
            en=f"The graph of a line is shown. The point ({x}, n) is also on this line. What is the value of n?",
            uz=f"Rasmda to'g'ri chiziq grafigi berilgan. ({x}, n) nuqta ham shu chiziqda yotadi. n ning qiymati nechaga teng?",
            answer=num(y),
            sen=f"The slope is ({num(dy)})/({num(dx)}) = {num(m)} and the y-intercept is {num(b)}. At x = {x}: n = {num(m)} · {x} + ({num(b)}) = {num(y)}.",
            suz=f"Burchak koeffitsienti ({num(dy)})/({num(dx)}) = {num(m)}, y o'qini {num(b)} da kesadi. x = {x} da: n = {num(m)} · {x} + ({num(b)}) = {num(y)}.",
            wrong=[num(m * x), num(m * x - b), num(-m * x + b)],
            check=c_num(y),
        )
    else:
        c = m.q * rng.choice([2, 3, 4, 5, 6])
        x = m * c
        item = q(
            skill="2.6",
            en=f"The graph of line j is shown. Line k is perpendicular to line j and passes through (0, {c}). What is the x-coordinate of the x-intercept of line k?",
            uz=f"Rasmda j to'g'ri chiziq grafigi berilgan. k chiziq j ga perpendikulyar va (0, {c}) nuqtadan o'tadi. k chiziq x o'qini qaysi x da kesadi?",
            answer=num(x),
            sen=f"Line j has slope {num(m)}, so line k has slope {num(-1 / m)}. Set y = 0 in y = ({num(-1 / m)})x + {c}: x = {num(x)}.",
            suz=f"j ning burchak koeffitsienti {num(m)}, demak k niki {num(-1 / m)}. y = ({num(-1 / m)})x + {c} da y = 0 desak, x = {num(x)}.",
            wrong=[num(-x), num(sp.Rational(-c) / m), num(c), num(sp.Rational(c) / m)],
            check=c_num(x),
        )
    return figure(item, plot, alt_en, alt_uz)


def fig_system(rng: random.Random, level: int):
    from guide.exam import q

    while True:
        p, r = rng.randint(-4, 4), rng.randint(-4, 4)
        m1, m2 = rng.sample(SLOPES, 2)
        b1, b2 = r - m1 * p, r - m2 * p
        one, two = lattice(m1, b1, skip=(p,)), lattice(m2, b2, skip=(p,))
        if p != r and p and r and p != -r and len(one) >= 2 and len(two) >= 2 and abs(m1 - m2) >= 1:
            break
    plot = Plot((-6, 6), (-6, 6), every=2)
    plot.curve(lambda x: float(m1) * x + float(b1))
    plot.curve(lambda x: float(m2) * x + float(b2), GOLD)
    a, b, c, d = one[0], one[-1], two[0], two[-1]
    alt_en = f"Two lines in the xy-plane. One passes through {pt(*a)} and {pt(*b)}. The other passes through {pt(*c)} and {pt(*d)}."
    alt_uz = f"Koordinata tekisligida ikki to'g'ri chiziq. Biri {pt(*a)} va {pt(*b)} nuqtalardan, ikkinchisi {pt(*c)} va {pt(*d)} nuqtalardan o'tadi."
    lead_en = "The graphs of the two equations of a system are shown. The solution to the system is (x, y)."
    lead_uz = "Rasmda sistemaning ikki tenglamasi grafiklari berilgan. Sistemaning yechimi (x, y)."
    if level == 1:
        ask, value, wrong = "x", p, [r, -p, p + r]
    elif level == 2:
        ask, value, wrong = "x + y", p + r, [p - r, p * r, p, r]
    else:
        s, t = rng.randint(2, 4), rng.randint(2, 5)
        ask, value, wrong = f"{s}x − {t}y", s * p - t * r, [s * p + t * r, s * r - t * p, p - r]
    working = "" if level == 1 else f" {ask} = {num(value)}."
    item = q(
        skill="2.7",
        en=f"{lead_en} What is the value of {ask}?",
        uz=f"{lead_uz} {ask} ning qiymati nechaga teng?",
        answer=num(value),
        sen=f"The solution is the point where the lines cross: {pt(p, r)}, so x = {num(p)} and y = {num(r)}.{working}",
        suz=f"Yechim — chiziqlar kesishgan nuqta: {pt(p, r)}, demak x = {num(p)} va y = {num(r)}.{working}",
        wrong=[num(w) for w in wrong],
        check=c_num(value),
    )
    return figure(item, plot, alt_en, alt_uz)


COSTS = [
    ("renting a bicycle", "velosiped ijarasi", "hours", "soat"),
    ("renting a boat", "qayiq ijarasi", "hours", "soat"),
    ("using a printing service", "chop etish xizmati", "posters", "plakat"),
    ("a repair visit", "usta xizmati", "hours", "soat"),
    ("renting a hall", "zal ijarasi", "hours", "soat"),
    ("a guided tour", "gid xizmati", "hours", "soat"),
]


def fig_cost(rng: random.Random, level: int):
    from guide.exam import q

    en, uz, unit_en, unit_uz = rng.choice(COSTS)
    step = rng.choice([5, 10, 20])
    rate = step * rng.randint(1, 3)
    # Not too small, or the label of the starting point runs into the axis.
    fee = step * rng.choice([f for f in range(1, 9) if f * step != rate and f * step * 6 >= f * step + 6 * rate])
    x2 = rng.choice([4, 5])
    top = fee + 6 * rate
    ystep = next(s for s in (5, 10, 20, 25, 50, 100) if top / s <= 10)
    high = ystep * math.ceil(top / ystep)
    plot = Plot((0, 6), (0, high), 1, ystep, unit_en, "dollars")
    plot.curve(lambda x: fee + rate * x)
    y2 = fee + rate * x2
    plot.dot(0, fee, pt(0, fee), 10, 20)
    plot.dot(x2, y2, pt(x2, y2), -8, -10, anchor="end")
    alt_en = f"A line on a graph of cost in dollars against {unit_en}. It starts at {pt(0, fee)} and passes through {pt(x2, y2)}."
    alt_uz = f"Narx (dollar) va {unit_uz} soni grafigi, to'g'ri chiziq. U {pt(0, fee)} dan boshlanadi va {pt(x2, y2)} nuqtadan o'tadi."
    lead_en = f"The graph shows the total cost, in dollars, of {en} for x {unit_en}."
    lead_uz = f"Grafik {uz} uchun umumiy narxni (dollarda) x {unit_uz} bo'yicha ko'rsatadi."
    one_en = {"hours": "hour", "posters": "poster"}[unit_en]
    find_en = f"({y2} − {fee})/{x2} = {rate}"
    if level == 1:
        item = q(
            skill="2.6",
            en=f"{lead_en} By how many dollars does the cost increase for each additional {one_en}?",
            uz=f"{lead_uz} Har bir qo'shimcha {unit_uz} uchun narx necha dollarga oshadi?",
            answer=str(rate),
            sen=f"The increase is the slope: {find_en}.",
            suz=f"O'sish — burchak koeffitsienti: {find_en}.",
            wrong=[str(fee), num(sp.Rational(y2, x2)), str(y2 - fee), str(rate + step)],
            check=c_num(rate),
        )
    elif level == 2:
        x = rng.randint(8, 15)
        item = q(
            skill="2.6",
            en=f"{lead_en} At the same rate, what is the total cost, in dollars, for {x} {unit_en}?",
            uz=f"{lead_uz} Narx shunday o'zgarsa, {x} {unit_uz} uchun jami necha dollar bo'ladi?",
            answer=str(fee + rate * x),
            sen=f"Rate: {find_en}. Start: {fee}. Cost = {fee} + {rate} · {x} = {fee + rate * x}.",
            suz=f"Tezlik: {find_en}. Boshlang'ich narx: {fee}. Narx = {fee} + {rate} · {x} = {fee + rate * x}.",
            wrong=[str(rate * x), str(fee * x), str((fee + rate) * x)],
            check=c_num(fee + rate * x),
        )
    else:
        x = rng.randint(9, 20)
        item = q(
            skill="2.6",
            en=f"{lead_en} If the total cost is ${fee + rate * x}, what is the value of x?",
            uz=f"{lead_uz} Umumiy narx {fee + rate * x} dollar bo'lsa, x ning qiymati nechaga teng?",
            answer=str(x),
            sen=f"The rule is y = {rate}x + {fee}, because {find_en}. Solve {rate}x + {fee} = {fee + rate * x}: x = {rate * x}/{rate} = {x}.",
            suz=f"Qoida: y = {rate}x + {fee}, chunki {find_en}. {rate}x + {fee} = {fee + rate * x} dan x = {rate * x}/{rate} = {x}.",
            wrong=[num(sp.Rational(fee + rate * x, rate)), num(sp.Rational(2 * fee + rate * x, rate)), str(x - x2)],
            check=c_num(x),
        )
    return figure(item, plot, alt_en, alt_uz)


# --------------------------------------------------------------------------
# Advanced math
# --------------------------------------------------------------------------


def nice_step(span: float) -> int:
    return next(s for s in (1, 2, 5, 10, 20, 25, 50, 100, 200) if span / s <= 11)


def fig_parabola(rng: random.Random, level: int):
    from guide.exam import q

    if level < 3:
        a = rng.choice([1, -1]) if level == 1 else rng.choice([1, 1, -1, 2])
        while True:
            h, d = rng.randint(-2, 3), rng.randint(1, 3)
            r, s = h - d, h + d
            if r < 0 < s and r != -s:
                break
    else:
        a = rng.choice([sp.Rational(1, 2), 2, 3, -2, sp.Rational(-1, 2), -3])
        while True:
            r, s = -rng.randint(1, 4), rng.randint(1, 5)
            h = sp.Rational(r + s, 2)
            if r != -s and (a * r * s).is_integer:
                break
    f = lambda x: float(a) * (x - r) * (x - s)  # noqa: E731
    k = a * (h - r) * (h - s)
    c = a * r * s
    ends = [0, float(k) * 1.25, float(k) * -0.45]
    span = max(ends) - min(ends)
    step = nice_step(span)
    low, high = step * math.floor(min(ends) / step), step * math.ceil(max(ends) / step)
    plot = Plot((-6, 6), (low, high), 1, step, every=1 if step > 1 else 2)
    plot.curve(f)
    if level == 1:
        plot.dot(r, 0)
        plot.dot(s, 0)
        alt_en = f"A parabola in the xy-plane. It crosses the x-axis at x = {num(r)} and x = {num(s)} and the y-axis at y = {num(c)}."
        alt_uz = f"Koordinata tekisligida parabola. U x o'qini x = {num(r)} va x = {num(s)} da, y o'qini y = {num(c)} da kesadi."
        item = q(
            skill="3.4",
            en="The graph of y = f(x) is shown. What is the positive solution to the equation f(x) = 0?",
            uz="Rasmda y = f(x) grafigi berilgan. f(x) = 0 tenglamaning musbat yechimi nechaga teng?",
            answer=num(s),
            sen=f"f(x) = 0 where the graph crosses the x-axis: x = {num(r)} and x = {num(s)}. The positive one is {num(s)}.",
            suz=f"f(x) = 0 — grafik x o'qini kesgan joylar: x = {num(r)} va x = {num(s)}. Musbati {num(s)}.",
            wrong=[num(c), num(r), num(-r), num(h)],
            check=c_num(s),
        )
    elif level == 2:
        below = 16 if a > 0 else -8
        plot.dot(h, k, pt(h, k), 10 if h > 0 else -10, below, anchor="start" if h > 0 else "end")
        plot.dot(s, 0)
        alt_en = f"A parabola in the xy-plane that opens {'upward' if a > 0 else 'downward'}. Its vertex is {pt(h, k)}, and it passes through {pt(s, 0)}."
        alt_uz = f"Koordinata tekisligida {'yuqoriga' if a > 0 else 'pastga'} ochilgan parabola. Uchi {pt(h, k)}, u {pt(s, 0)} nuqtadan o'tadi."
        item = q(
            skill="3.4",
            en=f"The graph of the quadratic function f is shown, with its vertex at {pt(h, k)}. What is the value of f(0)?" if h != 0 else f"The graph of the quadratic function f is shown, with its vertex at {pt(h, k)}. What is the value of f({num(s + 1)})?",
            uz=f"Rasmda f kvadrat funksiya grafigi berilgan, uchi {pt(h, k)} nuqtada. f(0) ning qiymati nechaga teng?" if h != 0 else f"Rasmda f kvadrat funksiya grafigi berilgan, uchi {pt(h, k)} nuqtada. f({num(s + 1)}) ning qiymati nechaga teng?",
            answer=num(c if h != 0 else a * (s + 1 - r)),
            sen=f"In vertex form f(x) = a(x − ({num(h)}))² + ({num(k)}). From {pt(s, 0)}: a = {num(a)}. Then f({num(0 if h != 0 else s + 1)}) = {num(c if h != 0 else a * (s + 1 - r))}.",
            suz=f"Uchi orqali: f(x) = a(x − ({num(h)}))² + ({num(k)}). {pt(s, 0)} nuqtadan a = {num(a)}. Demak f({num(0 if h != 0 else s + 1)}) = {num(c if h != 0 else a * (s + 1 - r))}.",
            wrong=[num(k), num(-c), num(h * h + k), num(k + a)],
            check=c_num(c if h != 0 else a * (s + 1 - r)),
        )
    else:
        plot.dot(r, 0)
        plot.dot(s, 0)
        # The label goes to the side the curve leaves free just right of the y-axis.
        plot.dot(0, c, pt(0, c), 10, -10 if a * h > 0 or h == 0 else 18)
        alt_en = f"A parabola in the xy-plane. It crosses the x-axis at {pt(r, 0)} and {pt(s, 0)} and the y-axis at {pt(0, c)}."
        alt_uz = f"Koordinata tekisligida parabola. U x o'qini {pt(r, 0)} va {pt(s, 0)} da, y o'qini {pt(0, c)} da kesadi."
        item = q(
            skill="3.4",
            en="The graph of f(x) = a(x − r)(x − s) is shown, where a, r and s are constants. What is the value of a?",
            uz="Rasmda f(x) = a(x − r)(x − s) grafigi berilgan, bunda a, r va s — o'zgarmas sonlar. a ning qiymati nechaga teng?",
            answer=num(a),
            sen=f"The x-intercepts give r and s: {num(r)} and {num(s)}. At x = 0: a · ({num(-r)}) · ({num(-s)}) = {num(c)}, so a = {num(c)}/({num(r * s)}) = {num(a)}.",
            suz=f"x o'qi bilan kesishish r va s ni beradi: {num(r)} va {num(s)}. x = 0 da: a · ({num(-r)}) · ({num(-s)}) = {num(c)}, demak a = {num(c)}/({num(r * s)}) = {num(a)}.",
            wrong=[num(-a), num(c), num(1 / sp.Rational(a)), num(r + s)],
            check=c_num(a),
        )
    return figure(item, plot, alt_en, alt_uz)


def fig_exponential(rng: random.Random, level: int):
    from guide.exam import q

    if level < 3:
        a, b = rng.choice([(1, 3), (2, 2), (3, 2), (4, 2), (5, 2), (2, 3), (3, 3), (4, 3), (1, 4), (2, 4), (6, 2), (5, 3), (1, 5), (2, 5)])
    else:
        b = sp.Rational(1, 2)
        a = rng.choice([32, 48, 64, 80, 96, 112, 160])
    values = [sp.Integer(a) * sp.Rational(b) ** i for i in range(8)]
    top = float(max(values[0], values[2]))
    step = nice_step(top * 1.15)
    high = step * math.ceil(top * 1.15 / step)
    plot = Plot((-1, 5) if level == 3 else (-2, 4), (0, high), 1, step)
    plot.curve(lambda x: a * float(b) ** x)
    for i in (0, 1, 2):
        # Growing curves leave room on the left, except on the y-axis, where the numbers of the scale are.
        right = level == 3 or (i == 0 and float(values[0]) / high > 0.12)
        plot.dot(i, values[i], pt(i, values[i]), 10 if right else -9, 17 if right and level < 3 else -8, anchor="start" if right else "end")
    marks = ", ".join(pt(i, values[i]) for i in (0, 1, 2))
    alt_en = f"An exponential curve in the xy-plane through the points {marks}."
    alt_uz = f"Koordinata tekisligida eksponensial egri chiziq. U {marks} nuqtalardan o'tadi."
    rule_en, rule_uz = "The graph of the exponential function f(x) = a · bˣ is shown.", "Rasmda f(x) = a · bˣ eksponensial funksiya grafigi berilgan."
    if level == 1:
        item = q(
            skill="3.8",
            en=f"{rule_en} What is the value of b?",
            uz=f"{rule_uz} b ning qiymati nechaga teng?",
            answer=num(b),
            sen=f"When x grows by 1, the value is multiplied by b: {num(values[1])}/{num(values[0])} = {num(b)}.",
            suz=f"x 1 ga oshganda qiymat b ga ko'paytiriladi: {num(values[1])}/{num(values[0])} = {num(b)}.",
            wrong=[num(values[1] - values[0]), num(values[0]), num(values[1]), num(values[2])],
            check=c_num(b),
        )
    else:
        x = 4 if level == 2 else rng.choice([4, 5])
        item = q(
            skill="3.8",
            en=f"{rule_en} What is the value of f({x})?",
            uz=f"{rule_uz} f({x}) ning qiymati nechaga teng?",
            answer=num(values[x]),
            sen=f"a = f(0) = {num(values[0])} and b = {num(values[1])}/{num(values[0])} = {num(b)}. So f({x}) = {num(values[0])} · ({num(b)})^{x} = {num(values[x])}.",
            suz=f"a = f(0) = {num(values[0])} va b = {num(values[1])}/{num(values[0])} = {num(b)}. Demak f({x}) = {num(values[0])} · ({num(b)})^{x} = {num(values[x])}.",
            wrong=[num(values[x - 1]), num(values[0] + x * (values[1] - values[0])), num(values[x + 1]), num(values[2] + 2 * (values[2] - values[1]))],
            check=c_num(values[x]),
        )
    return figure(item, plot, alt_en, alt_uz)


def fig_solutions(rng: random.Random, level: int):
    from guide.exam import q

    a = rng.choice([1, -1])
    h = rng.choice([-3, -2, -1, 1, 2, 3])
    k = rng.choice([-4, -3, -2, -1]) if a > 0 else rng.choice([1, 2, 3, 4])
    plot = Plot((-6, 6), (-6, 6), every=2)
    plot.curve(lambda x: a * (x - h) ** 2 + k)
    plot.dot(h, k)
    side = [(h + e, k + a) for e in (-1, 1)]
    word_en, word_uz = ("upward", "yuqoriga") if a > 0 else ("downward", "pastga")
    alt_en = f"A parabola in the xy-plane that opens {word_en}. Its vertex is {pt(h, k)}, and it passes through {pt(*side[0])} and {pt(*side[1])}."
    alt_uz = f"Koordinata tekisligida {word_uz} ochilgan parabola. Uchi {pt(h, k)}, u {pt(*side[0])} va {pt(*side[1])} nuqtalardan o'tadi."
    if level == 1:
        c = k + rng.choice([-2, -1, 0, 1, 2, 3])
        count = 1 if c == k else 2 if (c - k) * a > 0 else 0
        item = q(
            skill="3.4",
            en=f"The graph of y = f(x) is shown. How many real solutions does the equation f(x) = {num(c)} have?",
            uz=f"Rasmda y = f(x) grafigi berilgan. f(x) = {num(c)} tenglamaning nechta haqiqiy yechimi bor?",
            answer=str(count),
            sen=f"Draw the horizontal line y = {num(c)}. The vertex is at y = {num(k)} and the parabola opens {word_en}, so the line meets the graph {count} time{'' if count == 1 else 's'}.",
            suz=f"y = {num(c)} gorizontal chizig'ini tasavvur qiling. Uchi y = {num(k)} da, parabola {word_uz} ochilgan, demak umumiy nuqtalar soni {count}.",
            wrong=[str(v) for v in (0, 1, 2, 3) if v != count],
            check=c_num(count),
        )
    elif level == 2:
        d = rng.choice([1, 2])
        c = k + a * d * d
        item = q(
            skill="3.4",
            en=f"The graph of y = f(x) is shown. The equation f(x) = {num(c)} has two solutions. What is the sum of the solutions?",
            uz=f"Rasmda y = f(x) grafigi berilgan. f(x) = {num(c)} tenglamaning ikki yechimi bor. Ularning yig'indisi nechaga teng?",
            answer=num(2 * h),
            sen=f"The graph has the value {num(c)} at x = {num(h - d)} and x = {num(h + d)}. Their sum is {num(2 * h)}, twice the x-coordinate of the vertex.",
            suz=f"Grafik {num(c)} qiymatni x = {num(h - d)} va x = {num(h + d)} da oladi. Yig'indi {num(2 * h)}, ya'ni uch x koordinatasining ikki baravari.",
            wrong=[num(h), num((h - d) * (h + d)), num(-2 * h), num(2 * d)],
            check=c_num(2 * h),
        )
    else:
        p, t = rng.randint(1, 5), rng.randint(1, 6)
        total = h + p + k + t
        item = q(
            skill="3.5",
            en=f"The graph of y = f(x) is shown. The function g is defined by g(x) = f(x − {p}) + {t}. The vertex of the graph of y = g(x) is (m, n). What is the value of m + n?",
            uz=f"Rasmda y = f(x) grafigi berilgan. g funksiya g(x) = f(x − {p}) + {t} bilan berilgan. y = g(x) grafigining uchi (m, n). m + n ning qiymati nechaga teng?",
            answer=num(total),
            sen=f"The vertex of f is {pt(h, k)}. f(x − {p}) moves it {p} to the right and + {t} moves it up {t}: {pt(h + p, k + t)}. The sum is {num(total)}.",
            suz=f"f ning uchi {pt(h, k)}. f(x − {p}) uni {p} birlik o'ngga, + {t} esa {t} birlik yuqoriga suradi: {pt(h + p, k + t)}. Yig'indi {num(total)}.",
            wrong=[num(h - p + k + t), num(h + k), num(h + p + k - t), num(p + t)],
            check=c_num(total),
        )
    return figure(item, plot, alt_en, alt_uz)


# --------------------------------------------------------------------------
# Data
# --------------------------------------------------------------------------


def fig_scatter(rng: random.Random, level: int):
    from guide.exam import q

    m, b = rng.randint(2, 4), rng.randint(3, 9)
    xs = list(range(1, 10))
    above = rng.randint(3, 6)
    signs = [1] * above + [-1] * (9 - above)
    rng.shuffle(signs)
    points = [(x, m * x + b + s * rng.randint(2, 5)) for x, s in zip(xs, signs)]
    points = [(x, max(y, 1)) for x, y in points]
    above = sum(1 for x, y in points if y > m * x + b)
    top = 5 * math.ceil((m * 10 + b + 5) / 5)
    plot = Plot((0, 10), (0, top), 1, 5)
    plot.curve(lambda x: m * x + b, NAVY, 2.2)
    for x, y in points:
        plot.dot(x, y, color=TEAL)
    end = (10, 10 * m + b)
    listed = ", ".join(pt(x, y) for x, y in points)
    alt_en = f"A scatterplot with a line of best fit from {pt(0, b)} to {pt(*end)}. The data points are {listed}."
    alt_uz = f"Nuqtali diagramma va {pt(0, b)} dan {pt(*end)} gacha eng mos chiziq. Nuqtalar: {listed}."
    if level == 1:
        item = q(
            skill="4.4",
            en="The scatterplot shows 9 data points and a line of best fit. How many of the points are above the line?",
            uz="Diagrammada 9 ta nuqta va eng mos chiziq berilgan. Nechta nuqta chiziqdan yuqorida joylashgan?",
            answer=str(above),
            sen=f"Compare each point with the line at the same x. {above} points are above it and {9 - above} are below.",
            suz=f"Har bir nuqtani shu x dagi chiziq bilan solishtiring. {above} tasi yuqorida, {9 - above} tasi pastda.",
            wrong=[str(9 - above), str(above + 1), str(above - 1), "9"],
            check=c_num(above),
        )
    elif level == 2:
        x = rng.randint(12, 20)
        item = q(
            skill="4.4",
            en=f"The scatterplot shows a line of best fit that passes through {pt(0, b)} and {pt(*end)}. What y-value does the line predict for x = {x}?",
            uz=f"Diagrammada {pt(0, b)} va {pt(*end)} nuqtalardan o'tgan eng mos chiziq berilgan. x = {x} uchun chiziq y ning qanday qiymatini bashorat qiladi?",
            answer=str(m * x + b),
            sen=f"Slope = ({end[1]} − {b})/10 = {m}, so y = {m}x + {b}. At x = {x}: {m} · {x} + {b} = {m * x + b}.",
            suz=f"Burchak koeffitsienti = ({end[1]} − {b})/10 = {m}, demak y = {m}x + {b}. x = {x} da: {m} · {x} + {b} = {m * x + b}.",
            wrong=[str(m * x), str(end[1] + x), str((m + b) * x), str(m * x - b)],
            check=c_num(m * x + b),
        )
    else:
        x, y = rng.choice(points[2:])
        fit = m * x + b
        item = q(
            skill="4.4",
            en=f"The line of best fit in the scatterplot is y = {m}x + {b}. The data point at x = {x} is ({x}, {y}). What is the residual, actual minus predicted, for this point?",
            uz=f"Diagrammadagi eng mos chiziq y = {m}x + {b}. x = {x} dagi nuqta ({x}, {y}). Shu nuqta uchun qoldiq (haqiqiy minus bashorat) nechaga teng?",
            answer=num(y - fit),
            sen=f"Predicted: {m} · {x} + {b} = {fit}. Residual = {y} − {fit} = {num(y - fit)}.",
            suz=f"Bashorat: {m} · {x} + {b} = {fit}. Qoldiq = {y} − {fit} = {num(y - fit)}.",
            wrong=[num(fit - y), str(fit), num(y - m * x), str(y)],
            check=c_num(y - fit),
        )
    return figure(item, plot, alt_en, alt_uz)


DAYS = [("Mon", "dushanba"), ("Tue", "seshanba"), ("Wed", "chorshanba"), ("Thu", "payshanba"), ("Fri", "juma")]
DAY_EN = {"Mon": "Monday", "Tue": "Tuesday", "Wed": "Wednesday", "Thu": "Thursday", "Fri": "Friday"}
BARS = [("books sold at a shop", "do'konda sotilgan kitoblar soni"), ("visitors to a museum", "muzeyga kelganlar soni"), ("tickets sold at a cinema", "kinoteatrda sotilgan chiptalar soni"), ("meals served in a cafe", "kafeda berilgan taomlar soni")]


def fig_bars(rng: random.Random, level: int):
    from guide.exam import q

    en, uz = rng.choice(BARS)
    while True:
        values = [5 * rng.randint(3, 12) for _ in DAYS]
        i, j = sorted(rng.sample(range(5), 2))
        change = sp.Rational(100 * (values[j] - values[i]), values[i])
        if len(set(values)) >= 4 and values[j] > values[i] and change.q == 1 and change != 100 and sum(values) % 25 == 0:
            break
    s = Svg(420, 350)
    base, top, left = 306, 26, 46
    height = lambda v: (base - top) * v / 60  # noqa: E731
    for v in range(0, 61, 10):
        s.line(left, base - height(v), 408, base - height(v), GRID if v else NAVY, 1 if v else 1.8)
        s.text(left - 8, base - height(v) + 5, str(v), 14, anchor="end")
    for index, ((day, _), v) in enumerate(zip(DAYS, values)):
        x = left + 14 + index * 70
        s.rect(x, base - height(v), 46, height(v), FILL, TEAL)
        s.text(x + 23, base + 20, day, 15)
    listed_en = ", ".join(f"{DAY_EN[d]} {v}" for (d, _), v in zip(DAYS, values))
    listed_uz = ", ".join(f"{d} {v}" for (_, d), v in zip(DAYS, values))
    alt_en = f"A bar graph of the number of {en}: {listed_en}."
    alt_uz = f"Ustunli diagramma, {uz}: {listed_uz}."
    lead_en, lead_uz = f"The bar graph shows the number of {en} on five days.", f"Ustunli diagrammada besh kun davomida {uz} ko'rsatilgan."
    a, b = DAYS[i], DAYS[j]
    if level == 1:
        item = q(
            skill="4.2",
            en=f"{lead_en} How many more were there on {DAY_EN[b[0]]} than on {DAY_EN[a[0]]}?",
            uz=f"{lead_uz} {b[1].capitalize()} kungi son {a[1]} kungidan nechta ko'p?",
            answer=str(values[j] - values[i]),
            sen=f"{DAY_EN[b[0]]}: {values[j]}. {DAY_EN[a[0]]}: {values[i]}. Difference: {values[j]} − {values[i]} = {values[j] - values[i]}.",
            suz=f"{b[1].capitalize()}: {values[j]}. {a[1].capitalize()}: {values[i]}. Farq: {values[j]} − {values[i]} = {values[j] - values[i]}.",
            wrong=[str(values[j]), str(values[j] + values[i]), str(values[j] - values[i] + 5), str(values[i])],
            check=c_num(values[j] - values[i]),
        )
    elif level == 2:
        item = q(
            skill="1.5",
            en=f"{lead_en} The number on {DAY_EN[b[0]]} was p% greater than the number on {DAY_EN[a[0]]}. What is the value of p?",
            uz=f"{lead_uz} {b[1].capitalize()} kungi son {a[1]} kungidan p% ko'p. p ning qiymati nechaga teng?",
            answer=num(change),
            sen=f"Change: {values[j]} − {values[i]} = {values[j] - values[i]}. Divide by the {DAY_EN[a[0]]} value: {values[j] - values[i]}/{values[i]} = {num(change)}%.",
            suz=f"O'zgarish: {values[j]} − {values[i]} = {values[j] - values[i]}. {a[1].capitalize()} kungi songa bo'ling: {values[j] - values[i]}/{values[i]} = {num(change)}%.",
            wrong=[str(values[j] - values[i]), num(change + 100), num(sp.Rational(100 * values[i], values[j])) if (100 * values[i]) % values[j] == 0 else num(change + 10), num(change - 5)],
            check=c_num(change),
        )
    else:
        mean = sum(values) // 5
        target = mean + rng.choice([-2, 1, 2, 3])
        need = 6 * target - sum(values)
        item = q(
            skill="4.3",
            en=f"{lead_en} What number on Saturday would make the mean for the six days equal to {target}?",
            uz=f"{lead_uz} Olti kunlik o'rta arifmetik {target} bo'lishi uchun shanba kungi son nechaga teng bo'lishi kerak?",
            answer=str(need),
            sen=f"Sum of five days: {sum(values)}. Needed sum: 6 · {target} = {6 * target}. Saturday: {6 * target} − {sum(values)} = {need}.",
            suz=f"Besh kun yig'indisi: {sum(values)}. Kerakli yig'indi: 6 · {target} = {6 * target}. Shanba: {6 * target} − {sum(values)} = {need}.",
            wrong=[str(target), str(mean), str(2 * target - mean), str(need + 6)],
            check=c_num(need),
        )
    return figure(item, s, alt_en, alt_uz)


def fig_table(rng: random.Random, level: int):
    from guide.exam import q

    while True:
        ten = [rng.randint(4, 20) for _ in range(3)]
        eleven = [rng.randint(4, 20) for _ in range(3)]
        col = [a + b for a, b in zip(ten, eleven)]
        total = sum(col)
        if len({*ten, *eleven}) == 6 and sp.gcd(ten[0], col[0]) > 1 and sp.gcd(sum(ten), total) > 1:
            break
    s = Svg(440, 212)
    widths = [104, 80, 80, 80, 84]
    rows = [["", "Bus", "Walk", "Car", "Total"], ["Grade 10", *map(str, ten), str(sum(ten))], ["Grade 11", *map(str, eleven), str(sum(eleven))], ["Total", *map(str, col), str(total)]]
    y = 8
    for r, row in enumerate(rows):
        x = 6
        for c, cell in enumerate(row):
            s.rect(x, y, widths[c], 48, FILL if r == 0 or c == 0 else "#fff", NAVY, 1.2)
            s.text(x + widths[c] / 2, y + 30, cell, 17, bold=r == 0 or c == 0)
            x += widths[c]
        y += 49
    alt_en = f"A table of how students get to school. Grade 10: bus {ten[0]}, walk {ten[1]}, car {ten[2]}, total {sum(ten)}. Grade 11: bus {eleven[0]}, walk {eleven[1]}, car {eleven[2]}, total {sum(eleven)}."
    alt_uz = f"O'quvchilar maktabga qanday kelishi jadvali. 10-sinf: avtobus {ten[0]}, piyoda {ten[1]}, mashina {ten[2]}, jami {sum(ten)}. 11-sinf: avtobus {eleven[0]}, piyoda {eleven[1]}, mashina {eleven[2]}, jami {sum(eleven)}."
    lead_en = "The table shows how the students in two grades get to school."
    lead_uz = "Jadvalda ikki sinf o'quvchilari maktabga qanday kelishi ko'rsatilgan (Bus — avtobus, Walk — piyoda, Car — mashina)."
    if level == 1:
        value, top, bottom = sp.Rational(sum(ten), total), sum(ten), total
        ask_en = "One of the students is chosen at random. What is the probability that the student is in grade 10?"
        ask_uz = "O'quvchilardan biri tasodifan tanlanadi. Uning 10-sinfda o'qish ehtimoli qancha?"
        wrong = [sp.Rational(sum(eleven), total), sp.Rational(ten[0], total), sp.Rational(ten[0], sum(ten))]
    elif level == 2:
        value, top, bottom = sp.Rational(ten[0], col[0]), ten[0], col[0]
        ask_en = "One of the students who take the bus is chosen at random. What is the probability that the student is in grade 10?"
        ask_uz = "Avtobusda keladigan o'quvchilardan biri tasodifan tanlanadi. Uning 10-sinfda o'qish ehtimoli qancha?"
        wrong = [sp.Rational(ten[0], total), sp.Rational(ten[0], sum(ten)), sp.Rational(col[0], total)]
    else:
        value, top, bottom = sp.Rational(eleven[0] + eleven[2], sum(eleven)), eleven[0] + eleven[2], sum(eleven)
        ask_en = "One of the grade 11 students is chosen at random. What is the probability that the student does not walk to school?"
        ask_uz = "11-sinf o'quvchilaridan biri tasodifan tanlanadi. Uning maktabga piyoda kelmaslik ehtimoli qancha?"
        wrong = [sp.Rational(eleven[1], sum(eleven)), sp.Rational(eleven[0] + eleven[2], total), sp.Rational(col[0] + col[2], total)]
    item = q(
        skill="4.5",
        en=f"{lead_en} {ask_en}",
        uz=f"{lead_uz} {ask_uz}",
        answer=num(value),
        sen=f"The group in the question has {bottom} students, and {top} of them fit. Probability = {top}/{bottom} = {num(value)}.",
        suz=f"Savoldagi guruhda {bottom} o'quvchi bor, ulardan {top} tasi mos keladi. Ehtimol = {top}/{bottom} = {num(value)}.",
        wrong=[num(w) for w in wrong] + [num(1 - value)],
        check=c_num(value),
    )
    return figure(item, s, alt_en, alt_uz)


def fig_dots(rng: random.Random, level: int):
    from guide.exam import dnum, q

    while True:
        start = rng.randint(0, 4)
        counts = [rng.randint(1, 5) for _ in range(6)]
        data = [start + i for i, c in enumerate(counts) for _ in range(c)]
        n = len(data)
        median, mean = data[n // 2], sp.Rational(sum(data), n)
        mode = [start + i for i, c in enumerate(counts) if c == max(counts)]
        if n % 2 and 13 <= n <= 19 and len(mode) == 1 and (level != 3 or (mean.q in (1, 2, 5) and mean != median)) and (level != 2 or median != mode[0]):
            break
        if level == 3 and n % 2 and n == 15 and len(mode) == 1 and mean.q in (1, 5) and mean != median:
            break
    s = Svg(420, 230)
    left, gap, base = 50, 64, 168
    s.line(left - 24, base, left + 5 * gap + 24, base, NAVY, 1.8)
    for i, c in enumerate(counts):
        x = left + i * gap
        s.line(x, base - 5, x, base + 5, NAVY, 1.6)
        s.text(x, base + 24, str(start + i), 16)
        for k in range(c):
            s.dot(x, base - 18 - 26 * k, TEAL, 9)
    s.text(210, 222, "Number of books read", 15, NAVY)
    listed_en = ", ".join(f"{start + i}: {c}" for i, c in enumerate(counts))
    alt_en = f"A dot plot of the number of books read by {n} students. Number of dots above each value: {listed_en}."
    alt_uz = f"{n} o'quvchi o'qigan kitoblar soni nuqtali grafigi. Har bir qiymat ustidagi nuqtalar soni: {listed_en}."
    lead_en, lead_uz = f"The dot plot shows the number of books read by each of {n} students.", f"Nuqtali grafikda {n} o'quvchining har biri nechta kitob o'qigani ko'rsatilgan."
    if level == 1:
        x = start + rng.randint(2, 4)
        value = sum(1 for v in data if v >= x)
        item = q(
            skill="4.2",
            en=f"{lead_en} How many students read at least {x} books?",
            uz=f"{lead_uz} Nechta o'quvchi kamida {x} ta kitob o'qigan?",
            answer=str(value),
            sen=f"'At least {x}' includes {x}. Count the dots at {x} and above: {value}.",
            suz=f"'Kamida {x}' ga {x} ham kiradi. {x} va undan katta qiymatlardagi nuqtalar soni: {value}.",
            wrong=[str(sum(1 for v in data if v > x)), str(n - value), str(counts[x - start]), str(sum(1 for v in data if v <= x))],
            check=c_num(value),
        )
    elif level == 2:
        item = q(
            skill="4.3",
            en=f"{lead_en} What is the median number of books?",
            uz=f"{lead_uz} Kitoblar sonining medianasi nechaga teng?",
            answer=str(median),
            sen=f"There are {n} values, so the median is number {n // 2 + 1} in order. Counting the dots from the left gives {median}.",
            suz=f"Qiymatlar {n} ta, demak mediana tartibda {n // 2 + 1}-o'rinda. Nuqtalarni chapdan sanasak, {median} chiqadi.",
            wrong=[str(mode[0]), str(max(counts)), str(median + 1), str(median - 1)],
            check=c_num(median),
        )
    else:
        item = q(
            skill="4.3",
            en=f"{lead_en} What is the mean number of books per student?",
            uz=f"{lead_uz} Bir o'quvchiga o'rtacha nechta kitob to'g'ri keladi (o'rta arifmetik)?",
            answer=dnum(mean),
            sen=f"Multiply each value by its number of dots and add: {sum(data)}. Divide by {n} students: {sum(data)}/{n} = {dnum(mean)}.",
            suz=f"Har bir qiymatni nuqtalari soniga ko'paytirib qo'shing: {sum(data)}. {n} o'quvchiga bo'ling: {sum(data)}/{n} = {dnum(mean)}.",
            wrong=[str(median), dnum(sp.Rational(sum(range(start, start + 6)), 6)), dnum(sp.Rational(n, 6)), str(mode[0])],
            check=c_num(mean),
        )
    return figure(item, s, alt_en, alt_uz)


# --------------------------------------------------------------------------
# Geometry
# --------------------------------------------------------------------------


def fig_parallel(rng: random.Random, level: int):
    from guide.exam import q

    while True:
        if level < 3:
            a = rng.randint(48, 76)
            p, x = rng.randint(2, 6), rng.randint(8, 25)
            shift = a - p * x
            if 2 <= abs(shift) <= 30 and a != 60:
                break
        else:
            p, r, x = rng.randint(2, 6), rng.randint(2, 5), rng.randint(8, 22)
            a = rng.randint(48, 76)
            shift, other = 180 - a - p * x, a - r * x
            if 2 <= abs(shift) <= 40 and 2 <= abs(other) <= 40 and p != r:
                break
    term = lambda k, c: f"{k}x {'+' if c > 0 else MINUS} {abs(c)}"  # noqa: E731
    s = Svg(420, 300)
    top, bottom, cx = 92, 208, 210
    slope = math.tan(math.radians(a))
    at = lambda y: cx + (150 - y) / slope  # noqa: E731
    s.line(28, top, 392, top, arrow=True)
    s.line(28, bottom, 392, bottom, arrow=True)
    s.line(at(18), 18, at(282), 282, TEAL, arrow=False)
    s.text(18, top - 10, "m", 18, NAVY, italic=True)
    s.text(18, bottom - 10, "n", 18, NAVY, italic=True)
    s.text(at(18) + 12, 24, "t", 18, TEAL, anchor="start", italic=True)
    upper, lower = (at(top), top), (at(bottom), bottom)
    s.arc(*lower, 26, 0, a, GOLD)
    half = math.radians(a / 2)
    low_label = (lower[0] + 38 * math.cos(half), lower[1] - 38 * math.sin(half) + 9)
    if level == 2:
        s.arc(*upper, 26, 0, a, GOLD)
        s.text(upper[0] + 38 * math.cos(half), top - 38 * math.sin(half) + 9, f"{a}°", 17, INK, "start", halo=True)
        s.text(*low_label, f"({term(p, shift)})°", 17, INK, "start", halo=True)
        value = x
        skill_en = f"The two marked angles are corresponding angles, so they are equal: {term(p, shift)} = {a}. Then {p}x = {p * x} and x = {x}."
        skill_uz = f"Belgilangan ikki burchak mos burchaklar, ular teng: {term(p, shift)} = {a}. Demak {p}x = {p * x}, x = {x}."
        wrong = [num(sp.Rational(180 - a - shift, p)), str(a), num(sp.Rational(a, p)), str(p * x)]
        detail_en = f"the angle above line m and to the right of line t is {a}°, and the angle in the same position at line n is ({term(p, shift)})°"
        detail_uz = f"m chiziqdan yuqorida, t dan o'ngdagi burchak {a}°, n chiziqda xuddi shu joydagi burchak ({term(p, shift)})°"
    else:
        s.arc(*upper, 26, a - 180, 0, GOLD)
        turn = math.radians((180 - a) / 2)
        spot = (upper[0] + 36 * math.cos(turn), top + 36 * math.sin(turn) + 9)
        if level == 1:
            s.text(*spot, "x°", 18, INK, "start", italic=False, halo=True)
            s.text(*low_label, f"{a}°", 17, INK, "start", halo=True)
            value = 180 - a
            skill_en = f"The two marked angles are on the same side of line t, between the parallel lines, so they add to 180°: x = 180 − {a} = {value}."
            skill_uz = f"Belgilangan ikki burchak parallel chiziqlar orasida, t ning bir tomonida, yig'indisi 180°: x = 180 − {a} = {value}."
            wrong = [str(a), str(90 - a if a < 90 else a - 90), str(360 - a), str(2 * a)]
            mark_up, mark_low = "x°", f"{a}°"
        else:
            s.text(*spot, f"({term(p, shift)})°", 17, INK, "start", halo=True)
            s.text(*low_label, f"({term(r, other)})°", 17, INK, "start", halo=True)
            value = x
            skill_en = f"The angles are on the same side of line t, between the parallel lines, so they add to 180: {p + r}x {'+' if shift + other >= 0 else MINUS} {abs(shift + other)} = 180, and x = {x}."
            skill_uz = f"Burchaklar parallel chiziqlar orasida, t ning bir tomonida, yig'indisi 180: {p + r}x {'+' if shift + other >= 0 else MINUS} {abs(shift + other)} = 180, demak x = {x}."
            same = sp.Rational(other - shift, p - r)
            wrong = [num(same) if same > 0 else str(x + 3), num(sp.Rational(90 - shift - other, p + r)), num(sp.Rational(180, p + r)), str(x + 5)]
            mark_up, mark_low = f"({term(p, shift)})°", f"({term(r, other)})°"
        detail_en = f"to the right of line t, the angle below line m is {mark_up} and the angle above line n is {mark_low}"
        detail_uz = f"t chiziqning o'ng tomonida m dan pastdagi burchak {mark_up}, n dan yuqoridagi burchak {mark_low}"
    item = q(
        skill="5.1",
        en="In the figure, lines m and n are parallel, and line t crosses both. What is the value of x?",
        uz="Rasmda m va n to'g'ri chiziqlar parallel, t chiziq ikkalasini kesadi. x ning qiymati nechaga teng?",
        answer=str(value),
        sen=skill_en,
        suz=skill_uz,
        wrong=wrong,
        check=c_num(value),
    )
    return figure(item, s, f"Parallel lines m (above) and n (below) are crossed by line t: {detail_en}.", f"Parallel m (yuqorida) va n (pastda) chiziqlarni t chiziq kesadi: {detail_uz}.")


def right_triangle(s: Svg, a: float, b: float, scale: float, left=60, bottom=250):
    """Right angle at C (bottom left), leg b along the base, leg a upward."""
    c_, a_, b_ = (left, bottom), (left + b * scale, bottom), (left, bottom - a * scale)
    s.path([c_, a_, b_], NAVY, 2.4, "#f7faf9", True)
    s.path([(left + 16, bottom), (left + 16, bottom - 16), (left, bottom - 16)], NAVY, 1.6)
    return c_, a_, b_


def fig_right(rng: random.Random, level: int):
    from guide.exam import TRIPLES, q

    s = Svg(420, 300)
    if level < 3:
        a, b, c = rng.choice(TRIPLES)
        k = rng.randint(1, 3) if c < 20 else 1
        a, b, c = a * k, b * k, c * k
        if rng.random() < 0.4 and b < 2.2 * a:
            a, b = b, a
        scale = min(290 / b, 205 / a)
        c_, a_, b_ = right_triangle(s, a, b, scale)
        s.text(c_[0] - 6, c_[1] + 22, "C", 18, NAVY, bold=True)
        s.text(a_[0] + 8, a_[1] + 22, "A", 18, NAVY, bold=True)
        s.text(b_[0] - 4, b_[1] - 8, "B", 18, NAVY, bold=True)
        s.text(c_[0] - 12, (c_[1] + b_[1]) / 2 + 6, str(a), 18, INK, "end")
        middle = ((a_[0] + b_[0]) / 2 + 12, (a_[1] + b_[1]) / 2 - 8)
    if level == 1:
        s.text((c_[0] + a_[0]) / 2, c_[1] + 24, str(b), 18)
        s.text(*middle, "x", 19, GOLD, "start", italic=True)
        value, wrong = c, [a + b, a * a + b * b, abs(b - a) + c, c + 1]
        item = q(
            skill="5.3",
            en="In the right triangle shown, angle C is the right angle. What is the value of x?",
            uz="Rasmdagi uchburchakda C burchagi to'g'ri. x ning qiymati nechaga teng?",
            answer=str(value),
            sen=f"x is the hypotenuse: x² = {a}² + {b}² = {c * c}, so x = {c}.",
            suz=f"x — gipotenuza: x² = {a}² + {b}² = {c * c}, demak x = {c}.",
            wrong=[str(w) for w in wrong],
            check=c_num(value),
        )
        alt_en = f"Right triangle ABC with the right angle at C. BC = {a}, AC = {b}, AB = x."
        alt_uz = f"ABC to'g'ri burchakli uchburchak, to'g'ri burchak C da. BC = {a}, AC = {b}, AB = x."
    elif level == 2:
        s.text(*middle, str(c), 18, INK, "start")
        name = rng.choice(["cos", "tan"])
        value = sp.Rational(b, c) if name == "cos" else sp.Rational(a, b)
        item = q(
            skill="5.4",
            en=f"In the right triangle shown, angle C is the right angle. What is the value of {name} A?",
            uz=f"Rasmdagi uchburchakda C burchagi to'g'ri. {name} A ning qiymati nechaga teng?",
            answer=num(value),
            sen=f"First find AC: AC² = {c}² − {a}² = {b * b}, so AC = {b}. Then {name} A = " + (f"AC/AB = {b}/{c}" if name == "cos" else f"BC/AC = {a}/{b}") + f" = {num(value)}.",
            suz=f"Avval AC ni toping: AC² = {c}² − {a}² = {b * b}, demak AC = {b}. {name} A = " + (f"AC/AB = {b}/{c}" if name == "cos" else f"BC/AC = {a}/{b}") + f" = {num(value)}.",
            wrong=[num(sp.Rational(a, c)), num(1 / value), num(sp.Rational(b, a)), num(sp.Rational(a, b)), num(sp.Rational(b, c))],
            check=c_num(value),
        )
        alt_en = f"Right triangle ABC with the right angle at C. BC = {a} and AB = {c}. Side AC is not labeled."
        alt_uz = f"ABC to'g'ri burchakli uchburchak, to'g'ri burchak C da. BC = {a}, AB = {c}. AC tomon belgilanmagan."
    else:
        a, b, c = rng.choice([(15, 20, 25), (30, 40, 50), (45, 60, 75), (60, 80, 100), (65, 156, 169), (75, 100, 125), (20, 15, 25), (40, 30, 50)])
        scale = 320 / c
        foot = a * a / c
        A, B = (50, 240), (50 + c * scale, 240)
        F = (B[0] - foot * scale, 240)
        C = (F[0], 240 - a * b / c * scale)
        s.path([A, B, C], NAVY, 2.4, "#f7faf9", True)
        s.line(*C, *F, GOLD, 2.2, "6 5")
        s.path([(F[0] - 13, 240), (F[0] - 13, 227), (F[0], 227)], NAVY, 1.4)
        for point, name, dx, dy in ((A, "A", -8, 22), (B, "B", 8, 22), (C, "C", 0, -10), (F, "D", 0, 24)):
            s.text(point[0] + dx, point[1] + dy, name, 18, NAVY, bold=True)
        s.text((A[0] + C[0]) / 2 - 10, (A[1] + C[1]) / 2 - 8, str(b), 18, INK, "end")
        s.text((B[0] + C[0]) / 2 + 10, (B[1] + C[1]) / 2 - 8, str(a), 18, INK, "start")
        value = sp.Rational(a * b, c)
        item = q(
            skill="5.3",
            en="In triangle ABC, angle C is a right angle and CD is perpendicular to AB. What is the length of CD?",
            uz="ABC uchburchakda C burchagi to'g'ri, CD esa AB ga perpendikulyar. CD ning uzunligi nechaga teng?",
            answer=num(value),
            sen=f"AB = √({a}² + {b}²) = {c}. The area is {a} · {b}/2 and also {c} · CD/2, so CD = {a} · {b}/{c} = {num(value)}.",
            suz=f"AB = √({a}² + {b}²) = {c}. Yuza {a} · {b}/2 ga ham, {c} · CD/2 ga ham teng, demak CD = {a} · {b}/{c} = {num(value)}.",
            wrong=[num(sp.Rational(c, 2)), num(sp.Rational(a + b, 2)), num(sp.Rational(a * a, c)), num(sp.Rational(b * b, c))],
            check=c_num(value),
        )
        alt_en = f"Triangle ABC with a right angle at C. AC = {b} and BC = {a}. D is on side AB, and CD is perpendicular to AB."
        alt_uz = f"ABC uchburchak, C burchagi to'g'ri. AC = {b}, BC = {a}. D nuqta AB tomonda, CD esa AB ga perpendikulyar."
    return figure(item, s, alt_en, alt_uz)


def fig_similar(rng: random.Random, level: int):
    from guide.exam import q

    while True:
        ad, db = rng.randint(3, 12), rng.randint(2, 12)
        ratio = sp.Rational(ad + db, ad)
        de = rng.randint(4, 15)
        bc = ratio * de
        if bc.q == 1 and ad != db and sp.Rational(13, 10) <= ratio <= 3 and (level < 3 or ratio in (2, 3, sp.Rational(3, 2), sp.Rational(5, 2)) or ratio.q <= 2):
            break
        if level == 3 and rng.random() < 0.2:
            ad = rng.choice([4, 6])
            db = ad * rng.choice([1, 2])
            ratio = sp.Rational(ad + db, ad)
            break
    s = Svg(420, 300)
    A, B, C = (170, 34), (40, 256), (380, 256)
    t = float(1 / ratio)
    D = (A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)
    E = (A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t)
    s.path([A, B, C], NAVY, 2.4, "#f7faf9", True)
    s.line(*D, *E, TEAL, 2.6)
    for point, name, dx, dy in ((A, "A", 0, -10), (B, "B", -10, 22), (C, "C", 10, 22), (D, "D", -16, 4), (E, "E", 16, 4)):
        s.text(point[0] + dx, point[1] + dy, name, 18, NAVY, bold=True)
    left = lambda u, v, text: s.text((u[0] + v[0]) / 2 - 12, (u[1] + v[1]) / 2 - 2, text, 17, INK, "end")  # noqa: E731
    lead_en, lead_uz = "In triangle ABC, segment DE is parallel to side BC.", "ABC uchburchakda DE kesma BC tomonga parallel."
    base_en, base_uz = "Triangle ABC with D on side AB and E on side AC. DE is parallel to BC.", "ABC uchburchak, D nuqta AB tomonda, E nuqta AC tomonda. DE va BC parallel."
    if level < 3:
        left(A, D, str(ad))
    if level == 1:
        left(D, B, str(db))
        s.text((D[0] + E[0]) / 2, D[1] - 9, str(de), 17)
        value, wrong = bc, [sp.Rational(de * db, ad), de + db, de + ad, bc + de]
        ask, extra = "BC", f"AD = {ad}, DB = {db}, DE = {de}."
        sen = f"Triangles ADE and ABC are similar. AB = {ad} + {db} = {ad + db}, so BC = {de} · {ad + db}/{ad} = {num(bc)}."
        suz = f"ADE va ABC uchburchaklar o'xshash. AB = {ad} + {db} = {ad + db}, demak BC = {de} · {ad + db}/{ad} = {num(bc)}."
    elif level == 2:
        s.text((D[0] + E[0]) / 2, D[1] - 9, str(de), 17)
        s.text((B[0] + C[0]) / 2, 280, str(bc), 17)
        value, wrong = sp.Integer(db), [ad + db, bc - de, sp.Rational(ad * de, bc), db + 2]
        ask, extra = "DB", f"AD = {ad}, DE = {de}, BC = {num(bc)}."
        sen = f"AB/AD = BC/DE = {num(bc)}/{de} = {num(ratio)}, so AB = {ad} · {num(ratio)} = {ad + db} and DB = {ad + db} − {ad} = {db}."
        suz = f"AB/AD = BC/DE = {num(bc)}/{de} = {num(ratio)}, demak AB = {ad} · {num(ratio)} = {ad + db} va DB = {ad + db} − {ad} = {db}."
    if level < 3:
        item = q(
            skill="5.2",
            en=f"{lead_en} What is the length of {ask}?",
            uz=f"{lead_uz} {ask} ning uzunligi nechaga teng?",
            answer=num(value),
            sen=sen,
            suz=suz,
            wrong=[num(w) for w in wrong],
            check=c_num(value),
        )
    else:
        left(A, D, str(ad))
        left(D, B, str(db))
        area = ratio.q**2 * rng.randint(2, 6)
        whole = area * ratio**2
        value = whole - area
        extra = f"AD = {ad}, DB = {db}."
        item = q(
            skill="5.2",
            en=f"{lead_en} The area of triangle ADE is {area}. What is the area of quadrilateral DBCE?",
            uz=f"{lead_uz} ADE uchburchakning yuzi {area}. DBCE to'rtburchakning yuzi nechaga teng?",
            answer=num(value),
            sen=f"The sides are in the ratio {ad + db}/{ad} = {num(ratio)}, so the areas are in the ratio {num(ratio**2)}. Area of ABC = {num(whole)}, and DBCE = {num(whole)} − {area} = {num(value)}.",
            suz=f"Tomonlar nisbati {ad + db}/{ad} = {num(ratio)}, demak yuzalar nisbati {num(ratio**2)}. ABC yuzi = {num(whole)}, DBCE = {num(whole)} − {area} = {num(value)}.",
            wrong=[num(whole), num(area * (ratio - 1)), num(area * ratio), num(value + area * 2)],
            check=c_num(value),
        )
    return figure(item, s, f"{base_en} {extra}", f"{base_uz} {extra}")


def fig_circle(rng: random.Random, level: int):
    from guide.exam import TRIPLES, q

    s = Svg(420, 320)
    cx, cy, r = 200, 165, 128
    on = lambda deg, k=1.0, x=cx, y=cy: (x + r * k * math.cos(math.radians(deg)), y - r * k * math.sin(math.radians(deg)))  # noqa: E731
    if level == 1:
        central = 2 * rng.randint(28, 68)
        start = 270 - central / 2
        A, B, P = on(start), on(start + central), on(96)
        s.circle(cx, cy, r)
        s.line(cx, cy, *A, TEAL)
        s.line(cx, cy, *B, TEAL)
        s.line(*P, *A, GOLD)
        s.line(*P, *B, GOLD)
        s.dot(cx, cy, NAVY, 4)
        s.arc(cx, cy, 26, start, start + central, TEAL)
        s.text(cx, cy + 48, f"{central}°", 17, halo=True)
        s.text(P[0] + 2, P[1] + 74, "x°", 18, halo=True)
        for spot, name in ((on(start, 1.13), "A"), (on(start + central, 1.13), "B"), (on(96, 1.1), "P")):
            s.text(spot[0], spot[1] + 6, name, 18, NAVY, bold=True)
        s.text(cx + 16, cy - 6, "O", 18, NAVY, bold=True, halo=True)
        value = central // 2
        item = q(
            skill="5.7",
            en="In the figure, O is the center of the circle, and A, B and P are points on the circle. What is the value of x?",
            uz="Rasmda O — aylana markazi, A, B va P nuqtalar aylanada yotadi. x ning qiymati nechaga teng?",
            answer=str(value),
            sen=f"An inscribed angle is half of the central angle on the same arc: x = {central}/2 = {value}.",
            suz=f"Aylanaga ichki chizilgan burchak shu yoyga tiralgan markaziy burchakning yarmiga teng: x = {central}/2 = {value}.",
            wrong=[str(central), str(180 - central), str(90 - value), str(360 - central)],
            check=c_num(value),
        )
        alt_en = f"A circle with center O. Points A, B and P are on the circle. The central angle AOB is {central}°, and the inscribed angle APB on the same arc is x°."
        alt_uz = f"Markazi O bo'lgan aylana. A, B va P nuqtalar aylanada. Markaziy AOB burchak {central}°, shu yoyga tiralgan APB burchak x°."
    elif level == 2:
        angle = rng.choice([30, 45, 60, 72, 90, 120, 135, 150])
        while True:
            radius = rng.randint(3, 18)
            arc = sp.Rational(angle * radius, 180)
            if arc.q == 1:
                break
        A, B = on(20), on(20 + angle)
        s.circle(cx, cy, r)
        s.line(cx, cy, *A, TEAL)
        s.line(cx, cy, *B, TEAL)
        s.arc(cx, cy, r, 20, 20 + angle, GOLD, 5)
        s.arc(cx, cy, 26, 20, 20 + angle, TEAL)
        s.dot(cx, cy, NAVY, 4)
        lab = on(20 + angle / 2, 0.4)
        s.text(lab[0], lab[1] + 6, f"{angle}°", 17, halo=True)
        side = on(20, 0.62)
        s.text(side[0] + 6, side[1] + 22, str(radius), 17, halo=True)
        for spot, name in ((on(20, 1.14), "A"), (on(20 + angle, 1.14), "B"), ((cx - 14, cy + 18), "O")):
            s.text(spot[0], spot[1] + 6, name, 18, NAVY, bold=True)
        item = q(
            skill="5.7",
            en=f"In the figure, O is the center of the circle and OA = {radius}. What is the length of arc AB that is marked on the circle?",
            uz=f"Rasmda O — aylana markazi, OA = {radius}. Aylanada belgilangan AB yoyning uzunligi nechaga teng?",
            answer=pi_text(arc),
            sen=f"The arc is {angle}/360 of the circumference: {angle}/360 · 2π · {radius} = {pi_text(arc)}.",
            suz=f"Yoy aylana uzunligining {angle}/360 qismi: {angle}/360 · 2π · {radius} = {pi_text(arc)}.",
            wrong=[pi_text(sp.Rational(angle * radius * radius, 360)), pi_text(2 * radius), pi_text(arc / 2), pi_text(2 * arc)],
            check=c_pi(arc),
        )
        alt_en = f"A circle with center O and radius OA = {radius}. The central angle AOB is {angle}°, and arc AB of this angle is marked."
        alt_uz = f"Markazi O, radiusi OA = {radius} bo'lgan aylana. Markaziy AOB burchak {angle}°, shu burchak yoyi AB belgilangan."
    else:
        a, b, c = rng.choice([t for t in TRIPLES if t[2] < 26])
        k = rng.randint(1, 3) if c < 14 else 1
        rad, tangent, far = (a * k, b * k, c * k) if rng.random() < 0.6 and a * 3 > b else (b * k, a * k, c * k)
        scale = min(300 / (far + rad), 135 / rad)
        ox, oy, rr = 20 + rad * scale, 160, rad * scale
        px = ox + far * scale
        ang = math.acos(rad / far)
        T = (ox + rr * math.cos(ang), oy - rr * math.sin(ang))
        s.circle(ox, oy, rr)
        s.line(ox, oy, *T, TEAL)
        s.line(*T, px, oy, GOLD)
        s.line(ox, oy, px, oy, NAVY, 1.8, "6 5")
        s.dot(ox, oy, NAVY, 4)
        s.dot(*T, NAVY, 4)
        s.dot(px, oy, NAVY, 4)
        s.text(ox - 12, oy + 20, "O", 18, NAVY, bold=True)
        s.text(T[0] + 2, T[1] - 12, "T", 18, NAVY, bold=True, halo=True)
        s.text(px + 4, oy + 24, "P", 18, NAVY, bold=True)
        s.text((ox + T[0]) / 2 - 8, (oy + T[1]) / 2 - 6, str(rad), 17, INK, "end", halo=True)
        s.text((px + T[0]) / 2 + 10, (oy + T[1]) / 2 - 8, str(tangent), 17, INK, "start", halo=True)
        value = far
        item = q(
            skill="5.7",
            en="In the figure, line PT is tangent to the circle with center O at the point T. What is the length of OP?",
            uz="Rasmda PT to'g'ri chiziq markazi O bo'lgan aylanaga T nuqtada urinadi. OP ning uzunligi nechaga teng?",
            answer=str(value),
            sen=f"A tangent is perpendicular to the radius at T, so OTP is a right triangle: OP² = {rad}² + {tangent}² = {far * far}, OP = {far}.",
            suz=f"Urinma T nuqtadagi radiusga perpendikulyar, demak OTP to'g'ri burchakli: OP² = {rad}² + {tangent}² = {far * far}, OP = {far}.",
            wrong=[str(rad + tangent), str(far - rad), str(far + rad), str(far * far)],
            check=c_num(value),
        )
        alt_en = f"A circle with center O. Line PT touches the circle at T. OT = {rad}, PT = {tangent}, and OP is drawn as a dashed segment."
        alt_uz = f"Markazi O bo'lgan aylana. PT to'g'ri chiziq aylanaga T nuqtada urinadi. OT = {rad}, PT = {tangent}, OP uzuq chiziq bilan chizilgan."
    return figure(item, s, alt_en, alt_uz)


FIGURE_POOLS = {
    "algebra": [fig_line, fig_system, fig_cost],
    "advanced": [fig_parabola, fig_exponential, fig_solutions],
    "data": [fig_scatter, fig_bars, fig_table, fig_dots],
    "geometry": [fig_parallel, fig_right, fig_similar, fig_circle],
}
