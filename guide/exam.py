"""Full-length practice tests shaped like the digital SAT Math section.

Each form has three modules of 22 questions: module 1, then a harder or an
easier module 2 depending on the module 1 result. About three quarters are
multiple choice, the rest are typed answers (student-produced responses).

Every answer is computed with SymPy inside its generator, and every
multiple-choice question is checked to have exactly one correct option.

    python3 -m guide.exam        # writes site/data/exams.json and exams-keys.json
"""

from __future__ import annotations

import hashlib
import json
import random
import re
from pathlib import Path

import sympy as sp

from guide.bank import MINUS, X, c_num, c_pi, num, par, pi_text, poly
from guide.exam_figures import FIGURE_POOLS, fig_circle, fig_exponential, fig_line, fig_parallel, fig_right, fig_scatter, fig_table

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_PATH = ROOT / "site" / "data" / "exams.json"
KEYS_PATH = ROOT / "site" / "data" / "exams-keys.json"
FIGURES_DIR = ROOT / "site" / "public" / "figures" / "exam"
DIAGNOSTIC_PATH = ROOT / "site" / "data" / "diagnostic.json"
DIAGNOSTIC_KEYS_PATH = ROOT / "site" / "data" / "diagnostic-keys.json"
PRACTICE_PATH = ROOT / "site" / "data" / "sat-practice.json"
PRACTICE_KEYS_PATH = ROOT / "site" / "data" / "sat-practice-keys.json"

FORMS = 6
MODULE_SIZE = 22
SPR_PER_MODULE = 6
MODULE_MINUTES = 35
# Module 1 correct answers needed for the harder module 2.
HARD_THRESHOLD = 13

DOMAINS = {
    "algebra": ("Algebra", "Algebra"),
    "advanced": ("Advanced Math", "Yuqori matematika"),
    "data": ("Problem-Solving and Data Analysis", "Masala yechish va ma'lumot tahlili"),
    "geometry": ("Geometry and Trigonometry", "Geometriya va trigonometriya"),
}

# Questions per module and domain, close to the real test's 35/35/15/15 split.
DOMAIN_SLOTS = {"algebra": 8, "advanced": 8, "data": 3, "geometry": 3}

# Difficulty levels per module, lowest first.
LEVELS = {
    "m1": [1] * 7 + [2] * 9 + [3] * 6,
    "m2-hard": [1] * 2 + [2] * 8 + [3] * 12,
    "m2-easy": [1] * 10 + [2] * 9 + [3] * 3,
}


class Q(dict):
    """One generated question before it is turned into multiple choice or a typed answer."""


def q(
    *,
    skill: str,
    en: str,
    uz: str,
    answer: str,
    sen: str,
    suz: str,
    wrong: list[str],
    check: dict | None = None,
    choices_uz: dict[str, str] | None = None,
) -> Q:
    return Q(
        skill=skill,
        promptEn=tidy(en),
        promptUz=tidy(uz),
        answer=answer,
        solutionEn=tidy(sen),
        solutionUz=tidy(suz),
        wrong=wrong,
        check=check,
        choicesUz=choices_uz or {},
    )


def tidy(text: str) -> str:
    """Remove the gaps a zero term leaves: "(x )" -> "(x)", double spaces, trailing spaces."""
    text = re.sub(r"[ ]+\)", ")", text)
    text = re.sub(r"[ ]+\n", "\n", text)
    text = re.sub(r"[ ]{2,}", " ", text)
    return text.strip()


def nz(rng: random.Random, low: int, high: int) -> int:
    """A random nonzero integer."""
    while True:
        value = rng.randint(low, high)
        if value:
            return value


def lin(a, b) -> str:
    return poly(a * X + b)


def eq_num(a) -> str:
    """A signed term after a plus: + 5, − 5, and nothing for 0 (tidy() closes the gap)."""
    a = sp.Rational(a)
    if a == 0:
        return ""
    return f"{MINUS} {num(-a)}" if a < 0 else f"+ {num(a)}"


def axby(a: int, b: int) -> str:
    """ax + by with clean coefficients: 2x − y, x + 3y."""
    x_part = poly(a * X)
    size = "" if abs(b) == 1 else str(abs(b))
    return f"{x_part} {MINUS if b < 0 else '+'} {size}y"


def dnum(value) -> str:
    """Money, scores and measurements read as decimals when they terminate: 86.4, not 432/5."""
    value = sp.Rational(value)
    q_ = value.q
    while q_ % 2 == 0:
        q_ //= 2
    while q_ % 5 == 0:
        q_ //= 5
    if value.q == 1 or q_ != 1:
        return num(value)
    text = format(sp.Float(value, 30), "f").rstrip("0").rstrip(".")
    return text.replace("-", MINUS)


# --------------------------------------------------------------------------
# Algebra
# --------------------------------------------------------------------------


def g_lin_eq(rng: random.Random, level: int) -> Q:
    x = nz(rng, -6, 12)
    if level == 1:
        a, b = rng.randint(2, 9), nz(rng, -15, 15)
        c = a * x + b
        eq = f"{lin(a, b)} = {num(c)}"
        assert sp.solve(sp.Eq(a * X + b, c), X) == [x]
        return q(
            skill="2.2",
            en=f"If {eq}, what is the value of x?",
            uz=f"Agar {eq} bo'lsa, x ning qiymati nechaga teng?",
            answer=num(x),
            sen=f"Undo the {num(abs(b))} first: {a}x = {num(c - b)}. Then divide by {a}: x = {num(x)}.",
            suz=f"Avval {num(abs(b))} ni olib tashlang: {a}x = {num(c - b)}. Keyin {a} ga bo'ling: x = {num(x)}.",
            wrong=[num(sp.Rational(c + b, a)), num(c - b), num(sp.Rational(c, a) - b)],
            check=c_num(x),
        )
    if level == 2:
        a = rng.randint(2, 6)
        c = rng.choice([k for k in range(1, 8) if k != a])
        b = nz(rng, -6, 6)
        d = a * (x + b) - c * x
        left, right = f"{a}({lin(1, b)})", lin(c, d)
        assert sp.solve(sp.Eq(a * (X + b), c * X + d), X) == [x]
        return q(
            skill="2.2",
            en=f"What value of x satisfies the equation {left} = {right}?",
            uz=f"x ning qaysi qiymati {left} = {right} tenglamani qanoatlantiradi?",
            answer=num(x),
            sen=f"Distribute: {lin(a, a * b)} = {right}. Collect x: {poly((a - c) * X)} = {num(d - a * b)}, so x = {num(x)}.",
            suz=f"Qavsni oching: {lin(a, a * b)} = {right}. x larni bir tomonga yig'ing: {poly((a - c) * X)} = {num(d - a * b)}, demak x = {num(x)}.",
            wrong=[num(sp.Rational(d - b, a - c)), num(sp.Rational(d + a * b, a - c)), num(-x)],
            check=c_num(x),
        )
    a = rng.randint(2, 5)
    b = nz(rng, -9, 9)
    k = rng.randint(2, 4)
    c = a * x + b
    eq = f"{lin(a, b)} = {num(c)}"
    target = k * (a * X + b) + 1
    value = target.subs(X, x)
    return q(
        skill="2.2",
        en=f"If {eq}, what is the value of {poly(sp.expand(target))}?",
        uz=f"Agar {eq} bo'lsa, {poly(sp.expand(target))} ifodaning qiymati nechaga teng?",
        answer=num(value),
        sen=f"{poly(sp.expand(target))} = {k}({lin(a, b)}) + 1 = {k} · {num(c)} + 1 = {num(value)}. There is no need to find x.",
        suz=f"{poly(sp.expand(target))} = {k}({lin(a, b)}) + 1 = {k} · {num(c)} + 1 = {num(value)}. x ni topish shart emas.",
        wrong=[num(x), num(k * c), num(k * x + 1)],
        check=c_num(value),
    )


CONTEXTS = [
    # (en object, uz object, fee en, fee uz, rate en, rate uz, unit en, unit uz)
    ("gym membership", "sport zali a'zoligi", "a one-time sign-up fee of", "bir martalik ro'yxat to'lovi", "per month", "har oy uchun", "months", "oy"),
    ("bike rental", "velosiped ijarasi", "a fixed fee of", "doimiy to'lov", "per hour", "har soat uchun", "hours", "soat"),
    ("phone plan", "telefon tarifi", "a connection fee of", "ulanish to'lovi", "per month", "har oy uchun", "months", "oy"),
    ("music course", "musiqa kursi", "a registration fee of", "ro'yxatdan o'tish to'lovi", "per lesson", "har dars uchun", "lessons", "dars"),
]


def g_lin_word(rng: random.Random, level: int) -> Q:
    obj, obj_uz, fee_en, fee_uz, rate_en, rate_uz, unit, unit_uz = rng.choice(CONTEXTS)
    if level < 3:
        fee = rng.choice([15, 20, 25, 30, 40, 45, 50, 60])
        rate = rng.choice([6, 8, 9, 12, 14, 15, 18, 25])
        n = rng.randint(4, 14)
        total = fee + rate * n
        return q(
            skill="2.5",
            en=f"A {obj} costs {fee_en} ${fee} plus ${rate} {rate_en}. Ali paid ${total} in total. For how many {unit} did he pay?",
            uz=f"{obj_uz.capitalize()}: {fee_uz} ${fee} va {rate_uz} ${rate}. Ali jami ${total} to'ladi. U necha {unit_uz} uchun to'lagan?",
            answer=str(n),
            sen=f"{fee} + {rate}n = {total}, so {rate}n = {total - fee} and n = {n}.",
            suz=f"{fee} + {rate}n = {total}, demak {rate}n = {total - fee} va n = {n}.",
            wrong=[num(sp.Rational(total, rate)), num(sp.Rational(total + fee, rate)), str(total - fee)],
            check=c_num(n),
        )
    fee1, fee2 = sorted(rng.sample([10, 20, 30, 40, 50, 60, 80], 2), reverse=True)
    n = rng.randint(3, 10)
    while (fee1 - fee2) % n:
        n = rng.randint(3, 10)
    rate1 = rng.randint(2, 9)
    rate2 = rate1 + (fee1 - fee2) // n
    assert fee1 + rate1 * n == fee2 + rate2 * n
    return q(
        skill="2.5",
        en=f"Plan A for a {obj} costs ${fee1} plus ${rate1} {rate_en}. Plan B costs ${fee2} plus ${rate2} {rate_en}. After how many {unit} do the two plans cost the same?",
        uz=f"{obj_uz.capitalize()} uchun A reja: ${fee1} va {rate_uz} ${rate1}. B reja: ${fee2} va {rate_uz} ${rate2}. Necha {unit_uz}dan keyin ikki reja narxi teng bo'ladi?",
        answer=str(n),
        sen=f"{fee1} + {rate1}n = {fee2} + {rate2}n, so {fee1 - fee2} = {rate2 - rate1}n and n = {n}.",
        suz=f"{fee1} + {rate1}n = {fee2} + {rate2}n, demak {fee1 - fee2} = {rate2 - rate1}n va n = {n}.",
        wrong=[num(sp.Rational(fee1 + fee2, rate1 + rate2)), num(sp.Rational(fee1 - fee2, rate1)), str(fee1 - fee2)],
        check=c_num(n),
    )


def g_slope(rng: random.Random, level: int) -> Q:
    if level < 3:
        x1, y1 = rng.randint(-5, 4), rng.randint(-6, 6)
        run = rng.randint(1, 5) if level == 1 else rng.choice([2, 3, 4, 5])
        if level == 1:
            rise = nz(rng, -4, 4) * run
        else:
            rise = rng.choice([v for v in range(-9, 10) if v and v % run])
        x2, y2 = x1 + run, y1 + rise
        m = sp.Rational(y2 - y1, x2 - x1)
        wrong = [num(1 / m), num(-m), num(sp.Rational(y2 + y1, x2 + x1)) if x2 + x1 else num(m + 1)]
        return q(
            skill="2.6",
            en=f"A line in the xy-plane passes through the points ({num(x1)}, {num(y1)}) and ({num(x2)}, {num(y2)}). What is the slope of the line?",
            uz=f"xy-tekislikdagi to'g'ri chiziq ({num(x1)}, {num(y1)}) va ({num(x2)}, {num(y2)}) nuqtalardan o'tadi. Chiziqning burchak koeffitsienti (slope) nechaga teng?",
            answer=num(m),
            sen=f"Slope = (change in y)/(change in x) = ({num(y2)} − {par(y1)})/({num(x2)} − {par(x1)}) = {num(rise)}/{run}{'' if num(m) == f'{num(rise)}/{run}' else f' = {num(m)}'}.",
            suz=f"Burchak koeffitsienti = (y o'zgarishi)/(x o'zgarishi) = ({num(y2)} − {par(y1)})/({num(x2)} − {par(x1)}) = {num(rise)}/{run}{'' if num(m) == f'{num(rise)}/{run}' else f' = {num(m)}'}.",
            wrong=wrong,
            check=c_num(m),
        )
    m = nz(rng, -4, 5)
    b0 = nz(rng, -8, 8)
    px, py = rng.randint(1, 5), rng.randint(-6, 9)
    perpendicular = rng.random() < 0.5
    slope = sp.Rational(-1, m) if perpendicular else sp.Integer(m)
    b = py - slope * px
    relation, relation_uz = ("perpendicular", "perpendikulyar") if perpendicular else ("parallel", "parallel")
    return q(
        skill="2.6",
        en=f"Line ℓ passes through the point ({px}, {num(py)}) and is {relation} to the line y = {lin(m, b0)}. What is the y-intercept of line ℓ?",
        uz=f"ℓ chiziq ({px}, {num(py)}) nuqtadan o'tadi va y = {lin(m, b0)} chiziqqa {relation_uz}. ℓ chiziqning y o'qini kesish nuqtasi (y-intercept) nechaga teng?",
        answer=num(b),
        sen=f"A {relation} line has slope {num(slope)}. Then {num(py)} = {num(slope)} · {px} + b, so b = {num(b)}.",
        suz=f"{relation_uz.capitalize()} chiziqning burchak koeffitsienti {num(slope)}. {num(py)} = {num(slope)} · {px} + b, demak b = {num(b)}.",
        wrong=[num(b0), num(py - (-slope) * px), num(py + slope * px)],
        check=c_num(b),
    )


def g_line_choice(rng: random.Random, level: int) -> Q:
    m = nz(rng, -5, 6)
    b = nz(rng, -9, 9)
    x1 = rng.randint(1, 3)
    x2 = x1 + rng.randint(2, 4)
    f1, f2 = m * x1 + b, m * x2 + b
    right = f"f(x) = {lin(m, b)}"
    wrong = [
        f"f(x) = {lin(m * (x2 - x1), f1 - m * (x2 - x1) * x1)}",
        f"f(x) = {lin(m, f1)}",
        f"f(x) = {lin(b, m)}",
        f"f(x) = {lin(-m, b)}",
        f"f(x) = {lin(m, -b)}",
        f"f(x) = {lin(m + 1, b - x1)}",
    ]
    return q(
        skill="2.8",
        en=f"For the linear function f, f({x1}) = {num(f1)} and f({x2}) = {num(f2)}. Which equation defines f?",
        uz=f"f chiziqli funksiya uchun f({x1}) = {num(f1)} va f({x2}) = {num(f2)}. f qaysi tenglama bilan berilgan?",
        answer=right,
        sen=f"Slope = ({num(f2)} − {par(f1)})/({x2} − {x1}) = {num(m)}. Then {num(f1)} = {num(m)} · {x1} + b gives b = {num(b)}.",
        suz=f"Burchak koeffitsienti = ({num(f2)} − {par(f1)})/({x2} − {x1}) = {num(m)}. {num(f1)} = {num(m)} · {x1} + b dan b = {num(b)}.",
        wrong=wrong,
    )


def g_system(rng: random.Random, level: int) -> Q:
    x, y = nz(rng, -6, 9), nz(rng, -6, 9)
    if level == 1:
        s, d = x + y, x - y
        return q(
            skill="2.7",
            en=f"x + y = {num(s)}\nx − y = {num(d)}\nWhat is the value of x in the solution to the system of equations above?",
            uz=f"x + y = {num(s)}\nx − y = {num(d)}\nYuqoridagi tenglamalar sistemasi yechimida x nechaga teng?",
            answer=num(x),
            sen=f"Add the equations: 2x = {num(s + d)}, so x = {num(x)}.",
            suz=f"Tenglamalarni qo'shing: 2x = {num(s + d)}, demak x = {num(x)}.",
            wrong=[num(y), num(s + d), num(s - d)],
            check=c_num(x),
        )
    if level == 2:
        a, b = rng.randint(2, 5), nz(rng, -4, 4)
        c, d = rng.randint(1, 4), nz(rng, -5, 5)
        if a * d - b * c == 0:
            d += 1
        e1, e2 = a * x + b * y, c * x + d * y
        sol = sp.solve([a * X + b * sp.Symbol("y") - e1, c * X + d * sp.Symbol("y") - e2], [X, sp.Symbol("y")])
        assert sol[X] == x and sol[sp.Symbol("y")] == y
        return q(
            skill="2.7",
            en=f"{axby(a, b)} = {num(e1)}\n{axby(c, d)} = {num(e2)}\nIf (x, y) is the solution to the system above, what is the value of x + y?",
            uz=f"{axby(a, b)} = {num(e1)}\n{axby(c, d)} = {num(e2)}\nAgar (x, y) yuqoridagi sistemaning yechimi bo'lsa, x + y nechaga teng?",
            answer=num(x + y),
            sen=f"Solve by elimination or substitution: x = {num(x)}, y = {num(y)}, so x + y = {num(x + y)}.",
            suz=f"Qo'shish yoki o'rniga qo'yish usuli bilan: x = {num(x)}, y = {num(y)}, demak x + y = {num(x + y)}.",
            wrong=[num(x), num(y), num(x - y)],
            check=c_num(x + y),
        )
    a, b = rng.randint(2, 6), rng.randint(2, 7)
    n = rng.randint(2, 4)
    c = rng.randint(3, 15)
    infinite = rng.random() < 0.5
    k = b
    c2 = n * c if infinite else n * c + rng.choice([1, 2, 3, -1, -2])
    kind_en, kind_uz = ("infinitely many solutions", "cheksiz ko'p yechimga ega bo'lsa") if infinite else ("no solution", "yechimga ega bo'lmasa")
    return q(
        skill="2.7",
        en=f"{a}x + ky = {c}\n{n * a}x + {n * b}y = {c2}\nIn the system of equations above, k is a constant. If the system has {kind_en}, what is the value of k?",
        uz=f"{a}x + ky = {c}\n{n * a}x + {n * b}y = {c2}\nYuqoridagi sistemada k — o'zgarmas son. Agar sistema {kind_uz}, k nechaga teng?",
        answer=str(k),
        sen=f"The lines must have the same slope: the second equation is {n} times the first on the left, so {n}k = {n * b} and k = {k}.",
        suz=f"Chiziqlar burchak koeffitsienti bir xil bo'lishi kerak: ikkinchi tenglamaning chap tomoni birinchisidan {n} marta katta, demak {n}k = {n * b} va k = {k}.",
        wrong=[str(n * b), num(sp.Rational(b, n)), str(a)],
        check=c_num(k),
    )


def g_ineq(rng: random.Random, level: int) -> Q:
    if level == 1:
        a, b = rng.randint(2, 7), nz(rng, -10, 10)
        bound = rng.randint(-3, 8)
        c = a * bound + b
        text = f"{lin(a, b)} > {num(c)}"
        ok = lambda v: a * v + b > c  # noqa: E731
        solution_en = f"{a}x > {num(c - b)}, so x > {num(bound)}."
        solution_uz = f"{a}x > {num(c - b)}, demak x > {num(bound)}."
    elif level == 2:
        a, b = rng.randint(2, 6), rng.randint(5, 20)
        bound = rng.randint(-2, 6)
        c = b - a * bound
        text = f"{b} − {a}x ≤ {num(c)}"
        ok = lambda v: b - a * v <= c  # noqa: E731
        solution_en = f"−{a}x ≤ {num(c - b)}. Dividing by a negative number flips the sign: x ≥ {num(bound)}."
        solution_uz = f"−{a}x ≤ {num(c - b)}. Manfiy songa bo'linganda belgi teskari bo'ladi: x ≥ {num(bound)}."
    else:
        low, high = sorted(rng.sample(range(-4, 9), 2))
        a, b = rng.randint(2, 4), nz(rng, -5, 5)
        text = f"{num(a * low + b)} < {lin(a, b)} ≤ {num(a * high + b)}"
        ok = lambda v: a * low + b < a * v + b <= a * high + b  # noqa: E731
        solution_en = f"Subtract {par(b)} and divide by {a} in all three parts: {num(low)} < x ≤ {num(high)}."
        solution_uz = f"Uchala qismdan {par(b)} ni ayiring va {a} ga bo'ling: {num(low)} < x ≤ {num(high)}."
    pool = list(range(-12, 16))
    good = [v for v in pool if ok(v)]
    bad = [v for v in pool if not ok(v)]
    edge = min(bad, key=lambda v: min(abs(v - g) for g in good))
    near_good = sorted(good, key=lambda v: abs(v - edge))[:5]
    right = rng.choice(near_good)
    wrong = rng.sample(sorted(bad, key=lambda v: abs(v - right))[:6], 3)
    return q(
        skill="2.4",
        en=f"Which of the following values of x is a solution to the inequality {text}?",
        uz=f"Quyidagi x qiymatlaridan qaysi biri {text} tengsizlikning yechimi?",
        answer=num(right),
        sen=solution_en + f" Of the choices, only {num(right)} works.",
        suz=solution_uz + f" Variantlardan faqat {num(right)} mos keladi.",
        wrong=[num(v) for v in wrong],
    )


def g_func(rng: random.Random, level: int) -> Q:
    if level == 1:
        a, b = nz(rng, -6, 7), nz(rng, -10, 10)
        k = nz(rng, -5, 6)
        value = a * k + b
        return q(
            skill="2.8",
            en=f"The function f is defined by f(x) = {lin(a, b)}. What is the value of f({num(k)})?",
            uz=f"f funksiya f(x) = {lin(a, b)} ko'rinishida berilgan. f({num(k)}) nechaga teng?",
            answer=num(value),
            sen=f"f({num(k)}) = {num(a)} · {par(k)} {eq_num(b)} = {num(value)}.",
            suz=f"f({num(k)}) = {num(a)} · {par(k)} {eq_num(b)} = {num(value)}.",
            wrong=[num(a * k - b), num(a + k + b), num(-value)],
            check=c_num(value),
        )
    if level == 2:
        m, b = nz(rng, -5, 6), nz(rng, -9, 12)
        p, r = rng.randint(1, 3), rng.randint(4, 8)
        return q(
            skill="2.8",
            en=f"For a linear function f, f({p}) = {num(m * p + b)} and f({r}) = {num(m * r + b)}. What is the value of f(0)?",
            uz=f"f chiziqli funksiya uchun f({p}) = {num(m * p + b)} va f({r}) = {num(m * r + b)}. f(0) nechaga teng?",
            answer=num(b),
            sen=f"Slope = ({num(m * r + b)} − {par(m * p + b)})/({r} − {p}) = {num(m)}. Going back {p} steps from x = {p}: f(0) = {num(m * p + b)} − {par(m)} · {p} = {num(b)}.",
            suz=f"Burchak koeffitsienti = ({num(m * r + b)} − {par(m * p + b)})/({r} − {p}) = {num(m)}. x = {p} dan {p} qadam orqaga: f(0) = {num(m * p + b)} − {par(m)} · {p} = {num(b)}.",
            wrong=[num(m), num(m * p + b), num(b + m)],
            check=c_num(b),
        )
    c = rng.randint(1, 6)
    shift, lift = rng.randint(1, 4), nz(rng, -6, 6)
    k = rng.randint(-2, 3)
    f = X**2 - c
    g_value = (f.subs(X, k + shift)) * 2 + lift
    return q(
        skill="2.8",
        en=f"The function f is defined by f(x) = x² − {c}. The function g is defined by g(x) = 2f(x + {shift}) {eq_num(lift)}. What is the value of g({num(k)})?",
        uz=f"f(x) = x² − {c}. g funksiya g(x) = 2f(x + {shift}) {eq_num(lift)} ko'rinishida berilgan. g({num(k)}) nechaga teng?",
        answer=num(g_value),
        sen=f"g({num(k)}) = 2f({num(k + shift)}) {eq_num(lift)} = 2({num(k + shift)}² − {c}) {eq_num(lift)} = 2 · {par(f.subs(X, k + shift))} {eq_num(lift)} = {num(g_value)}.",
        suz=f"g({num(k)}) = 2f({num(k + shift)}) {eq_num(lift)} = 2({num(k + shift)}² − {c}) {eq_num(lift)} = 2 · {par(f.subs(X, k + shift))} {eq_num(lift)} = {num(g_value)}.",
        wrong=[num(2 * f.subs(X, k) + lift), num(f.subs(X, k + shift) + lift), num(2 * f.subs(X, k + shift) - lift)],
        check=c_num(g_value),
    )


MODELS = [
    # en sentence, uz sentence, variable, unit en, unit uz, slope meaning, intercept meaning
    (
        "The total cost C, in dollars, of renting a boat for h hours is given by C = {b} + {m}h.",
        "Qayiqni h soatga ijaraga olishning umumiy narxi C (dollar) C = {b} + {m}h formula bilan beriladi.",
        ("The cost per hour of renting the boat", "Qayiq ijarasining bir soatlik narxi"),
        ("The fixed cost of renting the boat, before any hours", "Soatlardan oldingi doimiy ijara narxi"),
        ("The total cost of renting the boat for {m} hours", "Qayiqni {m} soat ijaraga olishning umumiy narxi"),
        ("The number of hours the boat is rented", "Qayiq ijaraga olingan soatlar soni"),
    ),
    (
        "A plant was {b} centimeters tall when it was measured first. Its height H, in centimeters, w weeks later is H = {b} + {m}w.",
        "O'simlik birinchi o'lchanganda {b} santimetr edi. w haftadan keyingi bo'yi H (santimetr) H = {b} + {m}w.",
        ("The number of centimeters the plant grows each week", "O'simlikning har hafta necha santimetr o'sishi"),
        ("The height of the plant when it was first measured", "O'simlikning birinchi o'lchangandagi bo'yi"),
        ("The height of the plant after {m} weeks", "O'simlikning {m} haftadan keyingi bo'yi"),
        ("The number of weeks the plant has grown", "O'simlik o'sgan haftalar soni"),
    ),
    (
        "A taxi ride of d miles costs T dollars, where T = {b} + {m}d.",
        "d mil taksi yo'li T dollar turadi, bunda T = {b} + {m}d.",
        ("The cost for each mile of the ride", "Yo'lning har bir mili uchun narx"),
        ("The cost of the ride before any miles are driven", "Hech qancha yurmasdan oldingi narx"),
        ("The cost of a ride of {m} miles", "{m} millik yo'l narxi"),
        ("The number of miles driven", "Yurilgan millar soni"),
    ),
]


def g_interpret(rng: random.Random, level: int) -> Q:
    sentence, sentence_uz, slope, intercept, plug, variable = rng.choice(MODELS)
    b = rng.choice([3, 4, 5, 12, 15, 20, 35, 40])
    m = rng.choice([2, 3, 6, 8, 12, 18])
    while m == b:
        m += 1
    ask_slope = level != 1
    target = m if ask_slope else b
    right, wrongs = (slope, [intercept, plug, variable]) if ask_slope else (intercept, [slope, plug, variable])
    fill = lambda pair: (pair[0].format(m=m, b=b), pair[1].format(m=m, b=b))  # noqa: E731
    right_en, right_uz = fill(right)
    wrong_pairs = [fill(pair) for pair in wrongs]
    return q(
        skill="2.5",
        en=sentence.format(b=b, m=m) + f" What is the best interpretation of {target} in this context?",
        uz=sentence_uz.format(b=b, m=m) + f" Bu vaziyatda {target} sonining eng to'g'ri ma'nosi qaysi?",
        answer=right_en,
        sen=(
            f"{m} multiplies the variable, so it is the change for each one unit: a rate."
            if ask_slope
            else f"{b} is the value when the variable is 0: the starting or fixed amount."
        ),
        suz=(
            f"{m} o'zgaruvchiga ko'paytiriladi, demak u har bir birlik uchun o'zgarish, ya'ni tezlik."
            if ask_slope
            else f"{b} — o'zgaruvchi 0 bo'lgandagi qiymat: boshlang'ich yoki doimiy miqdor."
        ),
        wrong=[en for en, _ in wrong_pairs],
        choices_uz={right_en: right_uz, **{en: uz for en, uz in wrong_pairs}},
    )


# --------------------------------------------------------------------------
# Advanced math
# --------------------------------------------------------------------------


def g_quad(rng: random.Random, level: int) -> Q:
    if level == 1:
        r1, r2 = rng.randint(2, 9), -rng.randint(1, 8)
        if r1 == -r2:
            r2 -= 1
        expr = sp.expand((X - r1) * (X - r2))
        assert set(sp.solve(expr, X)) == {r1, r2}
        return q(
            skill="3.3",
            en=f"What is the positive solution to the equation {poly(expr)} = 0?",
            uz=f"{poly(expr)} = 0 tenglamaning musbat yechimi nechaga teng?",
            answer=str(r1),
            sen=f"Factor: (x − {r1})(x + {-r2}) = 0, so x = {r1} or x = {num(r2)}. The positive one is {r1}.",
            suz=f"Ko'paytuvchilarga ajrating: (x − {r1})(x + {-r2}) = 0, demak x = {r1} yoki x = {num(r2)}. Musbati {r1}.",
            wrong=[str(-r2), num(r1 + r2), num(r1 * r2)],
            check=c_num(r1),
        )
    if level == 2:
        a = rng.choice([2, 3, 5])
        p = rng.choice([k for k in range(1, 8) if k % a])
        r2 = -rng.randint(1, 6)
        expr = sp.expand((a * X - p) * (X - r2))
        root = sp.Rational(p, a)
        assert root in sp.solve(expr, X)
        return q(
            skill="3.3",
            en=f"What is the positive solution to the equation {poly(expr)} = 0?",
            uz=f"{poly(expr)} = 0 tenglamaning musbat yechimi nechaga teng?",
            answer=num(root),
            sen=f"Factor: ({lin(a, -p)})(x + {-r2}) = 0. So {a}x − {p} = 0 gives x = {num(root)}; the other solution, {num(r2)}, is negative.",
            suz=f"Ko'paytuvchilarga ajrating: ({lin(a, -p)})(x + {-r2}) = 0. {a}x − {p} = 0 dan x = {num(root)}; ikkinchi yechim {num(r2)} manfiy.",
            wrong=[str(p), num(-r2), num(sp.Rational(a, p))],
            check=c_num(root),
        )
    if rng.random() < 0.5:
        a = rng.randint(2, 5)
        s = nz(rng, -6, 7)
        c = rng.randint(1, 9)
        b = -a * s
        expr = a * X**2 + b * X + c
        return q(
            skill="3.3",
            en=f"What is the sum of the solutions to the equation {poly(expr)} = 0?",
            uz=f"{poly(expr)} = 0 tenglama yechimlarining yig'indisi nechaga teng?",
            answer=num(s),
            sen=f"For ax² + bx + c = 0 the solutions add up to −b/a = {num(-b)}/{a} = {num(s)}.",
            suz=f"ax² + bx + c = 0 tenglama yechimlari yig'indisi −b/a = {num(-b)}/{a} = {num(s)}.",
            wrong=[num(-s), num(sp.Rational(c, a)), num(b)],
            check=c_num(s),
        )
    h = rng.randint(2, 9)
    c = h * h
    return q(
        skill="3.3",
        en=f"In the equation x² − {2 * h}x + c = 0, c is a constant. For what value of c does the equation have exactly one real solution?",
        uz=f"x² − {2 * h}x + c = 0 tenglamada c — o'zgarmas son. c ning qaysi qiymatida tenglama aynan bitta haqiqiy yechimga ega?",
        answer=str(c),
        sen=f"One solution means the discriminant is 0: ({2 * h})² − 4c = 0, so c = {c}. Then x² − {2 * h}x + {c} = (x − {h})².",
        suz=f"Bitta yechim — diskriminant 0: ({2 * h})² − 4c = 0, demak c = {c}. Shunda x² − {2 * h}x + {c} = (x − {h})².",
        wrong=[str(h), str(2 * h), str(4 * c)],
        check=c_num(c),
    )


def g_vertex(rng: random.Random, level: int) -> Q:
    h, k = nz(rng, -6, 7), nz(rng, -9, 9)
    if level == 1:
        return q(
            skill="3.4",
            en=f"The function f is defined by f(x) = (x {eq_num(-h)})² {eq_num(k)}. What is the minimum value of f(x)?",
            uz=f"f(x) = (x {eq_num(-h)})² {eq_num(k)}. f(x) ning eng kichik qiymati nechaga teng?",
            answer=num(k),
            sen=f"A square is never negative, so the least value happens when x = {num(h)} and equals {num(k)}.",
            suz=f"Kvadrat hech qachon manfiy emas, shuning uchun eng kichik qiymat x = {num(h)} da bo'ladi va {num(k)} ga teng.",
            wrong=[num(h), num(-k), num(h * h + k)],
            check=c_num(k),
        )
    if level == 2:
        expr = sp.expand((X - h) ** 2 + k)
        return q(
            skill="3.4",
            en=f"The graph of y = {poly(expr)} in the xy-plane is a parabola. What is the x-coordinate of its vertex?",
            uz=f"xy-tekislikda y = {poly(expr)} grafigi — parabola. Uning uchining x koordinatasi nechaga teng?",
            answer=num(h),
            sen=f"x = −b/(2a) = {num(2 * h)}/2 = {num(h)}.",
            suz=f"x = −b/(2a) = {num(2 * h)}/2 = {num(h)}.",
            wrong=[num(-h), num(2 * h), num(expr.subs(X, 0))],
            check=c_num(h),
        )
    r1, r2 = rng.randint(-5, 2), rng.randint(3, 9)
    if (r1 + r2) % 2:
        r2 += 1
    a = rng.choice([-2, -1, 1, 2])
    mid = sp.Rational(r1 + r2, 2)
    value = a * (mid - r1) * (mid - r2)
    word, word_uz = ("minimum", "eng kichik") if a > 0 else ("maximum", "eng katta")
    lead = "" if a == 1 else (MINUS if a == -1 else num(a))
    return q(
        skill="3.4",
        en=f"The function g is defined by g(x) = {lead}(x {eq_num(-r1)})(x {eq_num(-r2)}). What is the {word} value of g(x)?",
        uz=f"g(x) = {lead}(x {eq_num(-r1)})(x {eq_num(-r2)}). g(x) ning {word_uz} qiymati nechaga teng?",
        answer=num(value),
        sen=f"The zeros are {num(r1)} and {r2}; the vertex is halfway, at x = {num(mid)}. g({num(mid)}) = {num(value)}.",
        suz=f"Nollari {num(r1)} va {r2}; uchi ularning o'rtasida, x = {num(mid)} da. g({num(mid)}) = {num(value)}.",
        wrong=[num(mid), num(-value), num(a * r1 * r2)],
        check=c_num(value),
    )


def g_factor(rng: random.Random, level: int) -> Q:
    if level == 1:
        n = rng.randint(2, 9)
        expr = X**2 - n * n
        right = f"(x − {n})(x + {n})"
        wrong = [f"(x − {n})²", f"(x + {n})²", f"(x − {n * n})(x + 1)"]
        sen, suz = f"x² − {n * n} = x² − {n}² is a difference of squares.", f"x² − {n * n} = x² − {n}² — kvadratlar ayirmasi."
    elif level == 2:
        p, r = nz(rng, -7, 7), nz(rng, -7, 7)
        while p == r or p == -r:
            r = nz(rng, -7, 7)
        expr = sp.expand((X + p) * (X + r))
        right = f"{binomial_text(1, p)}{binomial_text(1, r)}"
        wrong = [f"{binomial_text(1, -p)}{binomial_text(1, -r)}", f"{binomial_text(1, p)}{binomial_text(1, -r)}", f"{binomial_text(1, p + r)}{binomial_text(1, 1)}"]
        sen = f"Find two numbers with product {num(p * r)} and sum {num(p + r)}: {num(p)} and {num(r)}."
        suz = f"Ko'paytmasi {num(p * r)} va yig'indisi {num(p + r)} bo'lgan ikki son: {num(p)} va {num(r)}."
    else:
        a, b = rng.randint(2, 4), nz(rng, -5, 5)
        expr = sp.expand((a * X + b) ** 2)
        right = poly(expr)
        wrong = [poly(a * a * X**2 + b * b), poly(a * a * X**2 + a * b * X + b * b), poly(a * X**2 + 2 * a * b * X + b * b)]
        sen = f"(a + b)² = a² + 2ab + b²: ({lin(a, b)})² = {poly(expr)}. The middle term 2 · {a}x · {par(b)} is easy to forget."
        suz = f"(a + b)² = a² + 2ab + b²: ({lin(a, b)})² = {poly(expr)}. O'rtadagi 2 · {a}x · {par(b)} hadni unutish oson."
        return q(
            skill="3.5",
            en=f"Which expression is equivalent to ({lin(a, b)})²?",
            uz=f"Qaysi ifoda ({lin(a, b)})² ga teng kuchli?",
            answer=right,
            sen=sen,
            suz=suz,
            wrong=wrong,
        )
    return q(
        skill="3.2",
        en=f"Which expression is equivalent to {poly(expr)}?",
        uz=f"Qaysi ifoda {poly(expr)} ga teng kuchli?",
        answer=right,
        sen=sen,
        suz=suz,
        wrong=wrong,
    )


def binomial_text(a: int, b: int) -> str:
    return f"({lin(a, b)})"


def g_exponent(rng: random.Random, level: int) -> Q:
    if level < 3:
        a, b, c = rng.randint(2, 9), rng.randint(2, 6), rng.randint(1, 8)
        if level == 1:
            n = a + b - c
            text = f"(x^{a} · x^{b})/x^{c}"
            sen = f"Multiply: add exponents, {a} + {b} = {a + b}. Divide: subtract, {a + b} − {c} = {num(n)}."
            suz = f"Ko'paytirishda darajalar qo'shiladi: {a} + {b} = {a + b}. Bo'lishda ayriladi: {a + b} − {c} = {num(n)}."
            wrong = [num(a * b - c), num(sp.Rational(a * b, c)), num(a + b + c)]
        else:
            n = a * b - c
            text = f"(x^{a})^{b} · x^(−{c})"
            sen = f"Power of a power: multiply, {a} · {b} = {a * b}. Then {a * b} + ({MINUS}{c}) = {num(n)}."
            suz = f"Darajaning darajasi: ko'paytiring, {a} · {b} = {a * b}. Keyin {a * b} + ({MINUS}{c}) = {num(n)}."
            wrong = [num(a + b - c), num(a * b + c), num(a ** b - c)]
        return q(
            skill="1.8",
            en=f"For x > 0, the expression {text} is equivalent to x^n. What is the value of n?",
            uz=f"x > 0 bo'lganda {text} ifoda x^n ga teng. n nechaga teng?",
            answer=num(n),
            sen=sen,
            suz=suz,
            wrong=wrong,
            check=c_num(n),
        )
    m, k = rng.choice([(3, 4), (2, 3), (5, 2), (3, 2), (4, 3), (5, 3)])
    radical = {2: "√", 3: "∛", 4: "∜", 5: "⁵√"}
    root = lambda index, inside: f"{radical[index]}({inside})"  # noqa: E731
    right = root(k, f"x^{m}")
    wrong = [root(m, f"x^{k}"), f"x^{m}/{k}", f"{k}x^{m}"]
    sen = f"x^(m/k) is the k-th root of x^m: the denominator {k} is the root, the numerator {m} is the power."
    suz = f"x^(m/k) — x^m ning k-darajali ildizi: maxraj {k} — ildiz, surat {m} — daraja."
    return q(
        skill="3.7",
        en=f"For x > 0, which expression is equivalent to x^({m}/{k})?",
        uz=f"x > 0 bo'lganda qaysi ifoda x^({m}/{k}) ga teng?",
        answer=right,
        sen=sen,
        suz=suz,
        wrong=wrong,
    )


def g_exp_model(rng: random.Random, level: int) -> Q:
    if level == 1 or level == 3:
        grow = rng.random() < 0.5
        pct_ = rng.choice([4, 6, 8, 12, 15, 20, 25])
        base = sp.Rational(100 + pct_, 100) if grow else sp.Rational(100 - pct_, 100)
        start = rng.choice([500, 800, 1200, 2400, 5000])
        model = f"{start}({format(float(base), 'g')})^t"
        what, what_uz = ("The number of members of a club t years after 2020", "Klub a'zolari soni 2020-yildan t yil o'tgach") if grow else (
            "The value, in dollars, of a car t years after it was bought",
            "Avtomobilning sotib olingandan t yil keyingi qiymati (dollar)",
        )
        right = (f"It increases by {pct_}% each year", f"Har yili {pct_}% ga oshadi") if grow else (f"It decreases by {pct_}% each year", f"Har yili {pct_}% ga kamayadi")
        other = 100 - pct_ if not grow else 100 + pct_
        wrong = [
            ((f"It decreases by {pct_}% each year", f"Har yili {pct_}% ga kamayadi") if grow else (f"It increases by {pct_}% each year", f"Har yili {pct_}% ga oshadi")),
            ((f"It increases by {other}% each year", f"Har yili {other}% ga oshadi") if grow else (f"It decreases by {other}% each year", f"Har yili {other}% ga kamayadi")),
            (f"It changes by {format(float(base), 'g')} each year", f"Har yili {format(float(base), 'g')} ga o'zgaradi"),
        ]
        return q(
            skill="3.8",
            en=f"{what} is modeled by f(t) = {model}. Which statement best describes how f(t) changes?",
            uz=f"{what_uz} f(t) = {model} modeli bilan ifodalanadi. f(t) qanday o'zgarishini eng to'g'ri tasvirlovchi gap qaysi?",
            answer=right[0],
            sen=f"The base {format(float(base), 'g')} = 1 {'+' if grow else '−'} {format(pct_ / 100, 'g')}: each year the amount is multiplied by it, a {pct_}% {'increase' if grow else 'decrease'}.",
            suz=f"Asos {format(float(base), 'g')} = 1 {'+' if grow else '−'} {format(pct_ / 100, 'g')}: har yili miqdor shu songa ko'paytiriladi, ya'ni {pct_}% {'oshish' if grow else 'kamayish'}.",
            wrong=[w[0] for w in wrong],
            choices_uz={right[0]: right[1], **{w[0]: w[1] for w in wrong}},
        )
    start, rate = rng.choice([(1000, 10), (2000, 5), (500, 20), (1600, 25), (400, 50), (10000, 10)])
    t = 2
    value = start * sp.Rational(100 + rate, 100) ** t
    assert value.q == 1
    return q(
        skill="3.8",
        en=f"A savings account starts with ${start} and grows by {rate}% each year. No money is added or removed. How many dollars are in the account after {t} years?",
        uz=f"Omonat hisobida ${start} bor va u har yili {rate}% ga o'sadi. Pul qo'shilmaydi va olinmaydi. {t} yildan keyin hisobda necha dollar bo'ladi?",
        answer=dnum(value),
        sen=f"{start} · {format(1 + rate / 100, 'g')}² = {dnum(value)}.",
        suz=f"{start} · {format(1 + rate / 100, 'g')}² = {dnum(value)}.",
        wrong=[dnum(start + sp.Rational(start * rate * t, 100)), dnum(start * sp.Rational(100 + rate, 100)), dnum(start * sp.Rational(100 + rate, 100) ** 3)],
        check=c_num(value),
    )


def g_poly_ops(rng: random.Random, level: int) -> Q:
    if level < 3:
        a1, b1, c1 = rng.randint(2, 7), nz(rng, -8, 8), nz(rng, -9, 9)
        a2, b2, c2 = rng.randint(1, 5), nz(rng, -8, 8), nz(rng, -9, 9)
        if a1 == a2:
            a1 += 1
        p1, p2 = a1 * X**2 + b1 * X + c1, a2 * X**2 + b2 * X + c2
        result = sp.expand(p1 - p2)
        wrong = [poly(p1 - a2 * X**2 + b2 * X + c2), poly(p1 + p2), poly(p1 - a2 * X**2 - b2 * X + c2)]
        return q(
            skill="3.1",
            en=f"Which expression is equivalent to ({poly(p1)}) − ({poly(p2)})?",
            uz=f"Qaysi ifoda ({poly(p1)}) − ({poly(p2)}) ga teng kuchli?",
            answer=poly(result),
            sen=f"The minus applies to every term of the second polynomial. Subtract like terms: ({a1} − {a2})x² + ({num(b1)} − {par(b2)})x + ({num(c1)} − {par(c2)}) = {poly(result)}.",
            suz=f"Minus ikkinchi ko'phadning har bir hadiga tegishli. O'xshash hadlarni ayiring: ({a1} − {a2})x² + ({num(b1)} − {par(b2)})x + ({num(c1)} − {par(c2)}) = {poly(result)}.",
            wrong=wrong,
        )
    a, b = rng.randint(2, 4), nz(rng, -5, 5)
    c, d, e = rng.randint(1, 3), nz(rng, -6, 6), nz(rng, -6, 6)
    product = sp.expand((a * X + b) * (c * X**2 + d * X + e))
    coef = sp.Poly(product, X).coeff_monomial(X)
    return q(
        skill="3.1",
        en=f"When ({lin(a, b)})({poly(c * X**2 + d * X + e)}) is written in the form px³ + qx² + rx + s, what is the value of r?",
        uz=f"({lin(a, b)})({poly(c * X**2 + d * X + e)}) ko'paytma px³ + qx² + rx + s ko'rinishida yozilsa, r nechaga teng?",
        answer=num(coef),
        sen=f"Only two products give an x term: {a}x · {par(e)} and {par(b)} · {num(d)}x. r = {num(a * e)} + {par(b * d)} = {num(coef)}.",
        suz=f"x li had faqat ikki ko'paytmadan chiqadi: {a}x · {par(e)} va {par(b)} · {num(d)}x. r = {num(a * e)} + {par(b * d)} = {num(coef)}.",
        wrong=[num(a * e), num(b * d), num(a * d + b * c)],
        check=c_num(coef),
    )


def g_rational_eq(rng: random.Random, level: int) -> Q:
    if level == 1:
        x = rng.randint(-3, 9)
        b = rng.randint(1, 6)
        c = rng.randint(2, 5)
        a = c * (x + b)
        if a == 0:
            return g_rational_eq(rng, level)
        text = f"{a}/(x + {b}) = {c}"
        sen, suz = f"Multiply both sides by x + {b}: {a} = {c}(x + {b}), so x + {b} = {num(sp.Rational(a, c))} and x = {num(x)}.", f"Ikkala tomonni x + {b} ga ko'paytiring: {a} = {c}(x + {b}), demak x + {b} = {num(sp.Rational(a, c))} va x = {num(x)}."
        wrong = [num(sp.Rational(a, c)), num(sp.Rational(a, c) + b), num(a - c - b)]
    elif level == 2:
        x = rng.choice([2, 3, 4, 5, 6, 8])
        c = rng.randint(1, 4)
        a = rng.randint(1, c * x - 1)
        b = c * x - a
        c = sp.Integer(c)
        text = f"{a}/x + {b}/x = {num(c)}"
        sen, suz = f"Same denominator: {a + b}/x = {num(c)}, so x = {a + b}/{num(c)} = {x}.", f"Maxraj bir xil: {a + b}/x = {num(c)}, demak x = {a + b}/{num(c)} = {x}."
        wrong = [num(sp.Rational(a + b, 1) * c), num(sp.Rational(a, c)), num(c)]
    else:
        while True:
            a, b = rng.randint(2, 7), rng.randint(1, 6)
            p, r = rng.randint(-4, 4), rng.randint(-4, 4)
            if a == b or p == r:
                continue
            x = sp.Rational(a * r - b * p, a - b)
            if x.q == 1 and x not in (p, r):
                break
        text = f"{a}/(x {eq_num(-p)}) = {b}/(x {eq_num(-r)})"
        sen = f"Cross-multiply: {a}(x {eq_num(-r)}) = {b}(x {eq_num(-p)}), so {poly((a - b) * X)} = {num(a * r - b * p)} and x = {num(x)}. It does not make a denominator zero."
        suz = f"Ayqash ko'paytiring: {a}(x {eq_num(-r)}) = {b}(x {eq_num(-p)}), demak {poly((a - b) * X)} = {num(a * r - b * p)} va x = {num(x)}. U maxrajni nolga aylantirmaydi."
        wrong = [num(-x), num(sp.Rational(a * p - b * r, a - b)), num(p + r)]
        assert sp.solve(sp.Eq(sp.Rational(a) / (X - p), sp.Rational(b) / (X - r)), X) == [x]
    return q(
        skill="3.6",
        en=f"What is the solution to the equation {text}?",
        uz=f"{text} tenglamaning yechimi nechaga teng?",
        answer=num(x),
        sen=sen,
        suz=suz,
        wrong=wrong,
        check=c_num(x),
    )


def g_radical_eq(rng: random.Random, level: int) -> Q:
    if level == 1:
        a, b = nz(rng, -9, 12), rng.randint(2, 9)
        x = b * b - a
        return q(
            skill="3.7",
            en=f"If √(x {eq_num(a)}) = {b}, what is the value of x?",
            uz=f"Agar √(x {eq_num(a)}) = {b} bo'lsa, x nechaga teng?",
            answer=num(x),
            sen=f"Square both sides: x {eq_num(a)} = {b * b}, so x = {num(x)}.",
            suz=f"Ikkala tomonni kvadratga oshiring: x {eq_num(a)} = {b * b}, demak x = {num(x)}.",
            wrong=[num(b - a), num(b * b + a), num(2 * b - a)],
            check=c_num(x),
        )
    if level == 2:
        c, t = rng.randint(2, 5), rng.randint(2, 7)
        d = rng.randint(1, 9)
        e = c * t - d
        x = t * t
        return q(
            skill="3.7",
            en=f"What value of x satisfies {c}√x − {d} = {e}?",
            uz=f"x ning qaysi qiymati {c}√x − {d} = {e} tenglikni qanoatlantiradi?",
            answer=str(x),
            sen=f"{c}√x = {e + d}, so √x = {t} and x = {x}.",
            suz=f"{c}√x = {e + d}, demak √x = {t} va x = {x}.",
            wrong=[str(t), str((e + d) ** 2), str(e * e)],
            check=c_num(x),
        )
    m = rng.randint(0, 4)
    r = rng.randint(m + 2, m + 7)
    s = 2 * m + 1 - r
    k = m * m - r * s
    roots = sp.solve(sp.Eq((X - m) ** 2, X + k), X)
    assert set(roots) == {r, s}
    assert sp.sqrt(r + k) == r - m and s - m < 0
    rhs = "x" if m == 0 else f"x − {m}"
    return q(
        skill="3.7",
        en=f"What is the solution to the equation √(x {eq_num(k)}) = {rhs}?",
        uz=f"√(x {eq_num(k)}) = {rhs} tenglamaning yechimi nechaga teng?",
        answer=str(r),
        sen=f"Squaring gives {poly((X - m) ** 2 - X - k)} = 0, so x = {r} or x = {num(s)}. Check: x = {num(s)} makes the right side {num(s - m)}, negative, but a square root is never negative. Only x = {r} works.",
        suz=f"Kvadratga oshirsak {poly((X - m) ** 2 - X - k)} = 0, demak x = {r} yoki x = {num(s)}. Tekshiruv: x = {num(s)} da o'ng tomon {num(s - m)}, manfiy, ildiz esa manfiy bo'lmaydi. Faqat x = {r} mos.",
        wrong=[num(s), num(r + s), str(r * r)],
        check=c_num(r),
    )


def g_nonlinear(rng: random.Random, level: int) -> Q:
    c = rng.randint(-4, 6)
    m = nz(rng, -5, 6)
    count_target = rng.choice([0, 1, 2]) if level == 3 else 2
    if level == 3 and m % 2:
        m += 1 if m != -1 else -1
    # x² + c = mx + b  ->  x² − mx + (c − b) = 0; discriminant m² − 4(c − b)
    if count_target == 1:
        b = c - sp.Rational(m * m, 4)
    elif count_target == 0:
        b = c - sp.Rational(m * m, 4) - rng.randint(1, 5)
    else:
        b = c - sp.Rational(m * m, 4) + rng.choice([1, 4, 9, 16]) if level == 3 else c + rng.randint(1, 9)
    disc = m * m - 4 * (c - b)
    count = 0 if disc < 0 else (1 if disc == 0 else 2)
    assert count == count_target or level != 3
    if level < 3:
        return q(
            skill="3.8",
            en=f"y = x² {eq_num(c)}\ny = {lin(m, b)}\nThe graphs of the equations above intersect at two points. What is the sum of the x-coordinates of the two points?",
            uz=f"y = x² {eq_num(c)}\ny = {lin(m, b)}\nYuqoridagi tenglamalar grafiklari ikki nuqtada kesishadi. Shu ikki nuqta x koordinatalarining yig'indisi nechaga teng?",
            answer=num(m),
            sen=f"Set them equal: {poly(X**2 - m * X + c - b)} = 0. The solutions add up to −b/a = {num(m)}.",
            suz=f"Tenglashtiring: {poly(X**2 - m * X + c - b)} = 0. Yechimlar yig'indisi −b/a = {num(m)}.",
            wrong=[num(-m), num(c - b), num(b)],
            check=c_num(m),
        )
    names = {0: ("Zero", "Yechim yo'q"), 1: ("Exactly one", "Aynan bitta"), 2: ("Exactly two", "Aynan ikkita"), 3: ("Infinitely many", "Cheksiz ko'p")}
    right = names[count]
    wrong = [names[k] for k in names if k != count]
    return q(
        skill="3.8",
        en=f"y = x² {eq_num(c)}\ny = {lin(m, b)}\nHow many solutions does the system of equations above have?",
        uz=f"y = x² {eq_num(c)}\ny = {lin(m, b)}\nYuqoridagi tenglamalar sistemasi nechta yechimga ega?",
        answer=right[0],
        sen=f"x² {eq_num(c)} = {lin(m, b)} gives {poly(X**2 - m * X + c - b)} = 0. Discriminant: {num(m * m)} − 4 · {par(c - b)} = {num(disc)}, so the system has {right[0].lower()} {'solution' if count == 1 else 'solutions'}.",
        suz=f"x² {eq_num(c)} = {lin(m, b)} dan {poly(X**2 - m * X + c - b)} = 0. Diskriminant: {num(m * m)} − 4 · {par(c - b)} = {num(disc)}, demak sistema {'yechimga ega emas' if count == 0 else right[1].lower() + ' yechimga ega'}.",
        wrong=[w[0] for w in wrong],
        choices_uz={right[0]: right[1], **{w[0]: w[1] for w in wrong}},
    )


# --------------------------------------------------------------------------
# Problem solving and data analysis
# --------------------------------------------------------------------------


def g_percent(rng: random.Random, level: int) -> Q:
    if level == 1:
        p = rng.choice([5, 12, 15, 25, 30, 40, 60, 75])
        n = rng.choice([40, 60, 80, 120, 160, 200, 240, 360])
        value = sp.Rational(p * n, 100)
        return q(
            skill="1.4",
            en=f"What is {p}% of {n}?",
            uz=f"{n} ning {p}% i nechaga teng?",
            answer=dnum(value),
            sen=f"{p}% = {p}/100, and {p}/100 · {n} = {dnum(value)}.",
            suz=f"{p}% = {p}/100, va {p}/100 · {n} = {dnum(value)}.",
            wrong=[dnum(sp.Rational(n * 100, p)), dnum(n - p), dnum(value * 10)],
            check=c_num(value),
        )
    if level == 2:
        price = rng.choice([40, 80, 120, 200, 250, 400, 500])
        up, down = rng.choice([(20, 10), (25, 20), (10, 10), (50, 20), (20, 25), (30, 10)])
        final = price * sp.Rational(100 + up, 100) * sp.Rational(100 - down, 100)
        return q(
            skill="1.5",
            en=f"The price of a jacket was ${price}. The price was increased by {up}%, and then the new price was decreased by {down}%. What is the final price, in dollars?",
            uz=f"Kurtka narxi ${price} edi. Narx {up}% ga oshirildi, keyin yangi narx {down}% ga kamaytirildi. Oxirgi narx necha dollar?",
            answer=dnum(final),
            sen=f"{price} · {format(1 + up / 100, 'g')} · {format(1 - down / 100, 'g')} = {dnum(final)}. Percents of different prices do not simply cancel.",
            suz=f"{price} · {format(1 + up / 100, 'g')} · {format(1 - down / 100, 'g')} = {dnum(final)}. Turli narxlardan olingan foizlar shunchaki qisqarmaydi.",
            wrong=[dnum(price * sp.Rational(100 + up - down, 100)), dnum(price), dnum(price * sp.Rational(100 + up, 100) - down)],
            check=c_num(final),
        )
    off = rng.choice([10, 20, 25, 40])
    original = rng.choice([40, 60, 80, 120, 160, 200])
    sale = original * sp.Rational(100 - off, 100)
    return q(
        skill="1.5",
        en=f"After a {off}% discount, a pair of shoes costs ${dnum(sale)}. What was the price, in dollars, before the discount?",
        uz=f"{off}% chegirmadan keyin poyabzal ${dnum(sale)} turadi. Chegirmadan oldin narx necha dollar edi?",
        answer=dnum(original),
        sen=f"The sale price is {100 - off}% of the original: {format((100 - off) / 100, 'g')}p = {dnum(sale)}, so p = {dnum(original)}.",
        suz=f"Chegirmali narx asl narxning {100 - off}% i: {format((100 - off) / 100, 'g')}p = {dnum(sale)}, demak p = {dnum(original)}.",
        wrong=[dnum(sale * sp.Rational(100 + off, 100)), dnum(sale + off), dnum(sale * sp.Rational(100 - off, 100))],
        check=c_num(original),
    )


def g_rate(rng: random.Random, level: int) -> Q:
    if level < 3:
        pages, minutes = rng.choice([(45, 3), (36, 4), (60, 5), (28, 2), (75, 3)])
        hours = rng.randint(1, 3)
        total = pages * 60 * hours // minutes
        return q(
            skill="1.6",
            en=f"A printer prints {pages} pages in {minutes} minutes. At this rate, how many pages does it print in {hours} hour{'s' if hours > 1 else ''}?",
            uz=f"Printer {minutes} daqiqada {pages} bet chop etadi. Shu tezlikda {hours} soatda necha bet chop etadi?",
            answer=str(total),
            sen=f"{pages}/{minutes} = {dnum(sp.Rational(pages, minutes))} pages per minute; {hours} hour = {60 * hours} minutes; {dnum(sp.Rational(pages, minutes))} · {60 * hours} = {total}.",
            suz=f"Daqiqasiga {pages}/{minutes} = {dnum(sp.Rational(pages, minutes))} bet; {hours} soat = {60 * hours} daqiqa; {dnum(sp.Rational(pages, minutes))} · {60 * hours} = {total}.",
            wrong=[str(pages * hours), str(pages * 60 * hours), dnum(sp.Rational(pages * hours, minutes))],
            check=c_num(total),
        )
    speed = rng.choice([18, 36, 54, 72, 90])
    ms = sp.Rational(speed * 1000, 3600)
    return q(
        skill="1.10",
        en=f"A train travels at {speed} kilometers per hour. What is this speed in meters per second? (1 kilometer = 1,000 meters)",
        uz=f"Poyezd soatiga {speed} kilometr tezlikda yuradi. Bu tezlik sekundiga necha metr? (1 kilometr = 1000 metr)",
        answer=dnum(ms),
        sen=f"{speed} km/h · 1000 m/km ÷ 3600 s/h = {dnum(ms)} m/s.",
        suz=f"{speed} km/soat · 1000 m/km ÷ 3600 s/soat = {dnum(ms)} m/s.",
        wrong=[dnum(sp.Rational(speed * 3600, 1000)), dnum(speed * 1000), dnum(sp.Rational(speed, 60))],
        check=c_num(ms),
    )


def g_rate_practice(rng: random.Random, level: int) -> Q:
    """g_rate plus a fill-time question, for the practice set only, so the test forms stay as published."""
    if level < 3 or rng.random() < 0.5:
        return g_rate(rng, level)
    rate, volume = rng.choice([(12, 1440), (15, 2700), (20, 3000), (25, 4500), (8, 1200), (30, 6300), (40, 7200), (18, 3240)])
    hours = sp.Rational(volume, rate * 60)
    return q(
        skill="1.6",
        en=f"Water flows into an empty tank at a constant rate of {rate} liters per minute. The tank holds {volume:,} liters. How many hours does it take to fill the tank?",
        uz=f"Bo'sh idishga suv daqiqasiga {rate} litr o'zgarmas tezlikda quyiladi. Idishga {volume} litr sig'adi. Idish necha soatda to'ladi?",
        answer=dnum(hours),
        sen=f"{volume:,} ÷ {rate} = {volume // rate} minutes; {volume // rate} ÷ 60 = {dnum(hours)} hours.",
        suz=f"{volume} ÷ {rate} = {volume // rate} daqiqa; {volume // rate} ÷ 60 = {dnum(hours)} soat.",
        wrong=[str(volume // rate), dnum(sp.Rational(volume * 60, rate)), dnum(sp.Rational(rate * 60, volume))],
        check=c_num(hours),
    )


def g_stats(rng: random.Random, level: int) -> Q:
    if level == 1:
        data = sorted(rng.sample(range(2, 30), 5))
        mean = sp.Rational(sum(data), 5)
        while mean.q != 1:
            data[-1] += 1
            mean = sp.Rational(sum(data), 5)
        text = ", ".join(str(v) for v in data)
        return q(
            skill="4.3",
            en=f"What is the mean of the data set {text}?",
            uz=f"{text} ma'lumotlar to'plamining o'rta arifmetigi nechaga teng?",
            answer=num(mean),
            sen=f"Sum {sum(data)} divided by 5 values = {num(mean)}.",
            suz=f"Yig'indi {sum(data)} ni 5 ta qiymatga bo'ling: {num(mean)}.",
            wrong=[str(data[2]), str(sum(data)), str(data[-1] - data[0])],
            check=c_num(mean),
        )
    if level == 2:
        n = rng.randint(4, 7)
        m1 = rng.randint(10, 30)
        m2 = m1 + rng.choice([-3, -2, 2, 3, 4])
        new = m2 * (n + 1) - m1 * n
        return q(
            skill="4.3",
            en=f"The mean of {n} numbers is {m1}. When one more number is added, the mean of the {n + 1} numbers is {m2}. What number was added?",
            uz=f"{n} ta sonning o'rta arifmetigi {m1}. Yana bitta son qo'shilganda {n + 1} ta sonning o'rta arifmetigi {m2} bo'ldi. Qaysi son qo'shilgan?",
            answer=num(new),
            sen=f"Old sum = {n} · {m1} = {n * m1}. New sum = {n + 1} · {m2} = {(n + 1) * m2}. Added number = {num(new)}.",
            suz=f"Eski yig'indi = {n} · {m1} = {n * m1}. Yangi yig'indi = {n + 1} · {m2} = {(n + 1) * m2}. Qo'shilgan son = {num(new)}.",
            wrong=[str(m2), num(m2 - m1), num(2 * m2 - m1)],
            check=c_num(new),
        )
    base = sorted(rng.sample(range(10, 30), 6))
    outlier = base[-1] + rng.randint(40, 80)
    data = base + [outlier]
    before = (sp.Rational(sum(data), len(data)), sp.Rational(sorted(data)[3]))
    after_data = base
    after = (sp.Rational(sum(after_data), len(after_data)), sp.Rational(after_data[2] + after_data[3], 2))
    mean_change = "decreases" if after[0] < before[0] else "increases"
    median_change = "decreases" if after[1] < before[1] else ("increases" if after[1] > before[1] else "stays the same")
    uz_word = {"decreases": "kamayadi", "increases": "oshadi", "stays the same": "o'zgarmaydi"}
    options = [(mc, md) for mc in ("decreases", "increases") for md in ("decreases", "stays the same", "increases")]
    right = (mean_change, median_change)
    others = [o for o in options if o != right]
    rng.shuffle(others)
    picked = others[:3]
    text = lambda o: (f"The mean {o[0]} and the median {o[1]}.", f"O'rta arifmetik {uz_word[o[0]]}, mediana esa {uz_word[o[1]]}.")  # noqa: E731
    return q(
        skill="4.3",
        en=f"A data set has the values {', '.join(map(str, data))}. If the value {outlier} is removed, which statement is true?",
        uz=f"Ma'lumotlar to'plami: {', '.join(map(str, data))}. Agar {outlier} qiymati olib tashlansa, qaysi gap to'g'ri?",
        answer=text(right)[0],
        sen=f"Before: mean {num(before[0])}, median {num(before[1])}. After: mean {num(after[0])}, median {num(after[1])}. An outlier moves the mean much more than the median.",
        suz=f"Oldin: o'rta arifmetik {num(before[0])}, mediana {num(before[1])}. Keyin: o'rta arifmetik {num(after[0])}, mediana {num(after[1])}. Chetdagi qiymat o'rta arifmetikni medianadan ko'ra ko'proq siljitadi.",
        wrong=[text(o)[0] for o in picked],
        choices_uz={text(o)[0]: text(o)[1] for o in [right, *picked]},
    )


def g_probability(rng: random.Random, level: int) -> Q:
    a, b = rng.randint(10, 30), rng.randint(8, 25)
    c, d = rng.randint(10, 30), rng.randint(8, 25)
    total = a + b + c + d
    if level < 3:
        right = sp.Rational(d, b + d)
        wrong = [num(sp.Rational(d, total)), num(sp.Rational(b + d, total)), num(sp.Rational(d, c + d))]
        ask_en = "If one of the students who prefer art is chosen at random, what is the probability that the student is in grade 11?"
        ask_uz = "San'atni afzal ko'radigan o'quvchilardan biri tasodifan tanlansa, uning 11-sinf o'quvchisi bo'lish ehtimoli qancha?"
        sen = f"Only the art column counts: {b} + {d} = {b + d} students, of whom {d} are in grade 11. Probability = {d}/{b + d} = {num(right)}."
        suz = f"Faqat san'at ustuni hisobga olinadi: {b} + {d} = {b + d} o'quvchi, ulardan {d} tasi 11-sinfda. Ehtimol = {d}/{b + d} = {num(right)}."
    else:
        right = sp.Rational(a + d, total)
        wrong = [num(sp.Rational(a, total)), num(sp.Rational(a + d, a + b)), num(sp.Rational(b + c, total))]
        ask_en = "If one student is chosen at random from all the students surveyed, what is the probability that the student is in grade 10 and prefers math, or is in grade 11 and prefers art?"
        ask_uz = "So'rovdagi barcha o'quvchilardan biri tasodifan tanlansa, uning 10-sinfda bo'lib matematikani yoki 11-sinfda bo'lib san'atni afzal ko'rish ehtimoli qancha?"
        sen = f"Favorable: {a} + {d} = {a + d}. Total: {total}. Probability = {num(right)}."
        suz = f"Qulay holatlar: {a} + {d} = {a + d}. Jami: {total}. Ehtimol = {num(right)}."
    table_en = f"In a survey, grade 10 students: {a} prefer math, {b} prefer art. Grade 11 students: {c} prefer math, {d} prefer art."
    table_uz = f"So'rovda 10-sinf o'quvchilaridan {a} tasi matematikani, {b} tasi san'atni afzal ko'rdi. 11-sinfdan {c} tasi matematikani, {d} tasi san'atni afzal ko'rdi."
    return q(
        skill="4.5",
        en=f"{table_en} {ask_en}",
        uz=f"{table_uz} {ask_uz}",
        answer=num(right),
        sen=sen,
        suz=suz,
        wrong=wrong,
    )


def g_fit(rng: random.Random, level: int) -> Q:
    slope = sp.Rational(rng.choice([12, 15, 18, 25, 35, 45]), 10)
    intercept = rng.randint(20, 80)
    x = rng.randint(8, 30)
    value = slope * x + intercept
    if level < 3:
        return q(
            skill="4.4",
            en=f"A scatterplot shows the relationship between hours studied, x, and test score, y, for a group of students. The line of best fit is y = {format(float(slope), 'g')}x + {intercept}. What score does the line predict for a student who studied {x} hours?",
            uz=f"Sochilma diagramma o'quvchilarning o'qigan soatlari x va test bali y orasidagi bog'liqlikni ko'rsatadi. Eng mos chiziq y = {format(float(slope), 'g')}x + {intercept}. {x} soat o'qigan o'quvchi uchun chiziq qanday ball bashorat qiladi?",
            answer=dnum(value),
            sen=f"Substitute x = {x}: {format(float(slope), 'g')} · {x} + {intercept} = {dnum(value)}.",
            suz=f"x = {x} ni qo'ying: {format(float(slope), 'g')} · {x} + {intercept} = {dnum(value)}.",
            wrong=[dnum(slope * x), dnum(intercept + x), dnum(slope + intercept)],
            check=c_num(value),
        )
    s = format(float(slope), "g")
    right = (f"Each additional hour of study is associated with a score about {s} points higher.", f"Har qo'shimcha o'qish soati taxminan {s} ball yuqori natija bilan bog'liq.")
    wrong = [
        (f"A student who does not study is predicted to score {s} points.", f"Umuman o'qimagan o'quvchi {s} ball oladi deb bashorat qilinadi."),
        (f"Each additional point of score requires {s} more hours of study.", f"Har bir qo'shimcha ball uchun yana {s} soat o'qish kerak."),
        (f"Every student who studied scored exactly {s} points more than the student before.", f"O'qigan har bir o'quvchi oldingisidan aynan {s} ball ko'p olgan."),
    ]
    return q(
        skill="4.4",
        en=f"The line of best fit for a scatterplot of hours studied, x, and test score, y, is y = {s}x + {intercept}. Which is the best interpretation of {s}?",
        uz=f"O'qilgan soatlar x va test bali y sochilma diagrammasi uchun eng mos chiziq y = {s}x + {intercept}. {s} sonining eng to'g'ri talqini qaysi?",
        answer=right[0],
        sen=f"The slope {s} is the predicted change in y for each 1-unit increase in x. A line of fit describes a trend, not every student.",
        suz=f"Burchak koeffitsienti {s} — x 1 birlikka oshganda y ning bashorat qilingan o'zgarishi. Moslik chizig'i umumiy tendensiyani ko'rsatadi, har bir o'quvchini emas.",
        wrong=[w[0] for w in wrong],
        choices_uz={right[0]: right[1], **{w[0]: w[1] for w in wrong}},
    )


def g_margin(rng: random.Random, level: int) -> Q:
    p = rng.randint(38, 62)
    e = rng.choice([2, 3, 4, 5])
    n = rng.choice([400, 600, 800, 1000, 1200])
    right = (f"Between {p - e}% and {p + e}% of all voters in the city support the proposal.", f"Shahardagi barcha saylovchilarning {p - e}% dan {p + e}% gacha qismi taklifni qo'llaydi.")
    wrong = [
        (f"Exactly {p}% of all voters in the city support the proposal.", f"Shahardagi barcha saylovchilarning aynan {p}% i taklifni qo'llaydi."),
        (f"Between {p - e}% and {p + e}% of the {n} people surveyed support the proposal.", f"So'rovdagi {n} kishining {p - e}% dan {p + e}% gacha qismi taklifni qo'llaydi."),
        (f"The proposal will receive between {p - 2 * e}% and {p + 2 * e}% of the vote.", f"Taklif ovozlarning {p - 2 * e}% dan {p + 2 * e}% gacha qismini oladi."),
    ]
    return q(
        skill="4.6",
        en=f"A random sample of {n} voters in a city was surveyed, and {p}% supported a proposal. The margin of error is {e} percentage points. Which conclusion is most appropriate?",
        uz=f"Shahardan tasodifan tanlangan {n} saylovchi so'raldi va ularning {p}% i taklifni qo'llab-quvvatladi. Xato chegarasi {e} foiz punkt. Qaysi xulosa eng to'g'ri?",
        answer=right[0],
        sen=f"A random sample estimates the whole population, and the margin of error gives a range: {p} ± {e}, that is {p - e}% to {p + e}%. In the sample itself the share is exactly {p}%.",
        suz=f"Tasodifiy tanlanma butun aholini baholaydi, xato chegarasi esa oraliq beradi: {p} ± {e}, ya'ni {p - e}% dan {p + e}% gacha. Tanlanmaning o'zida ulush aynan {p}%.",
        wrong=[w[0] for w in wrong],
        choices_uz={right[0]: right[1], **{w[0]: w[1] for w in wrong}},
    )


# Who took part and who chose the treatment decide what a study can claim.
CLAIM_CONTEXTS = [
    dict(
        do_en="use a vocabulary app every day", doing_en="Using a vocabulary app every day",
        who_en="Students who used the app every day", out_en="vocabulary test scores",
        place_en="a large high school", all_en="all students at the school", unit_en="students",
        do_uz="har kuni lug'at ilovasidan foydalanish", who_uz="Har kuni ilovadan foydalangan o'quvchilarning",
        out_uz="lug'at testi ballari", out_acc_uz="lug'at testi ballarini",
        place_uz="katta bir maktab o'quvchilari", all_uz="maktabdagi barcha o'quvchilar", unit_uz="o'quvchi", units_uz="o'quvchilar",
    ),
    dict(
        do_en="solve a 15-minute practice quiz each evening", doing_en="Solving a 15-minute practice quiz each evening",
        who_en="Students who solved the evening quiz", out_en="math exam scores",
        place_en="a city's high schools", all_en="all high school students in the city", unit_en="students",
        do_uz="har kecha 15 daqiqalik mashq testini yechish", who_uz="Har kecha test yechgan o'quvchilarning",
        out_uz="matematika imtihon ballari", out_acc_uz="matematika imtihon ballarini",
        place_uz="shahar maktablari o'quvchilari", all_uz="shahardagi barcha maktab o'quvchilari", unit_uz="o'quvchi", units_uz="o'quvchilar",
    ),
    dict(
        do_en="listen to calm music while studying", doing_en="Listening to calm music while studying",
        who_en="Students who listened to calm music", out_en="reading comprehension scores",
        place_en="a large university", all_en="all students at the university", unit_en="students",
        do_uz="o'qiyotganda sokin musiqa tinglash", who_uz="Sokin musiqa tinglagan talabalarning",
        out_uz="matnni tushunish ballari", out_acc_uz="matnni tushunish ballarini",
        place_uz="katta bir universitet talabalari", all_uz="universitetdagi barcha talabalar", unit_uz="talaba", units_uz="talabalar",
    ),
    dict(
        do_en="walk 30 minutes a day", doing_en="Walking 30 minutes a day",
        who_en="Adults who walked 30 minutes a day", out_en="sleep quality ratings",
        place_en="a large city", all_en="all adults in the city", unit_en="adults",
        do_uz="kuniga 30 daqiqa piyoda yurish", who_uz="Kuniga 30 daqiqa yurgan kattalarning",
        out_uz="uyqu sifati baholari", out_acc_uz="uyqu sifati baholarini",
        place_uz="katta bir shahar aholisi", all_uz="shahardagi barcha kattalar", unit_uz="kishi", units_uz="kishilar",
    ),
    dict(
        do_en="use a standing desk", doing_en="Using a standing desk",
        who_en="Employees who used a standing desk", out_en="energy ratings",
        place_en="a large company", all_en="all employees of the company", unit_en="employees",
        do_uz="tik turib ishlanadigan stoldan foydalanish", who_uz="Tik turib ishlagan xodimlarning",
        out_uz="tetiklik baholari", out_acc_uz="tetiklik baholarini",
        place_uz="katta bir kompaniya xodimlari", all_uz="kompaniyadagi barcha xodimlar", unit_uz="xodim", units_uz="xodimlar",
    ),
    dict(
        do_en="drink a glass of water before class", doing_en="Drinking a glass of water before class",
        who_en="Students who drank water before class", out_en="attention test scores",
        place_en="a large middle school", all_en="all students at the school", unit_en="students",
        do_uz="darsdan oldin bir stakan suv ichish", who_uz="Darsdan oldin suv ichgan o'quvchilarning",
        out_uz="diqqat testi ballari", out_acc_uz="diqqat testi ballarini",
        place_uz="katta bir maktab o'quvchilari", all_uz="maktabdagi barcha o'quvchilar", unit_uz="o'quvchi", units_uz="o'quvchilar",
    ),
]


def g_claims(rng: random.Random, level: int) -> Q:
    """Evaluating statistical claims: random sampling decides who a result is about, random assignment decides cause."""
    c = rng.choice(CLAIM_CONTEXTS)
    n = rng.choice([60, 80, 100, 120, 150, 200, 240, 300])
    cap = lambda text: text[0].upper() + text[1:]
    statements = {
        "all": (
            f"{c['doing_en']} causes higher {c['out_en']} for {c['all_en']}.",
            f"{cap(c['do_uz'])} {c['all_uz']} uchun {c['out_acc_uz']} oshiradi.",
        ),
        "like": (
            f"{c['doing_en']} causes higher {c['out_en']}, but only for {c['unit_en']} like those in the study.",
            f"{cap(c['do_uz'])} {c['out_acc_uz']} oshiradi, lekin faqat tadqiqotda qatnashganlarga o'xshash {c['units_uz']} uchun.",
        ),
        "link": (
            f"Among {c['all_en']}, {c['doing_en'].lower()} is linked to higher {c['out_en']}, but it cannot be concluded that it causes them.",
            f"{cap(c['all_uz'])} orasida {c['do_uz']} yuqoriroq {c['out_uz']} bilan bog'liq, ammo uni sabab deb xulosa qilib bo'lmaydi.",
        ),
        "none": (
            f"The study shows no relationship at all between {c['doing_en'].lower()} and {c['out_en']}.",
            f"Tadqiqot {c['do_uz']} va {c['out_uz']} o'rtasida hech qanday bog'liqlik ko'rsatmaydi.",
        ),
    }
    if level == 1:
        right = "link"
        en = (
            f"A researcher selected {n} {c['unit_en']} at random from {c['place_en']} and asked whether they {c['do_en']}. "
            f"{c['who_en']} had higher {c['out_en']} on average than the others. No one was told what to do."
        )
        uz = (
            f"Tadqiqotchi {c['place_uz']} orasidan tasodifan {n} {c['unit_uz']} tanladi va {c['do_uz']} odati haqida so'radi. "
            f"{c['who_uz']} {c['out_uz']} qolganlarnikidan o'rtacha yuqoriroq chiqdi. Hech kimga nima qilish aytilmagan."
        )
        sen = (
            f"No one was randomly assigned, so this is an observational study. It can show a link, not a cause: "
            f"{c['unit_en']} who chose this habit may differ in other ways. Because the sample was random, the link can be "
            f"stated for {c['all_en']}."
        )
        suz = (
            f"Hech kim tasodifiy tarzda guruhga ajratilmagan, demak bu kuzatuv tadqiqoti. U sababni emas, bog'liqlikni ko'rsatadi: "
            f"bu odatni o'zi tanlagan {c['units_uz']} boshqa jihatlardan ham farq qilishi mumkin. Tanlanma tasodifiy bo'lgani uchun "
            f"bog'liqlikni {c['all_uz']} haqida aytish mumkin."
        )
    elif level == 2:
        right = "like"
        en = (
            f"{n} {c['unit_en']} from {c['place_en']} volunteered for a study. The researcher randomly assigned half of them "
            f"to {c['do_en']} for 8 weeks and the other half not to. The first group had higher {c['out_en']} on average."
        )
        uz = (
            f"{cap(c['place_uz'])} orasidan {n} {c['unit_uz']} tadqiqotga o'z xohishi bilan yozildi. Tadqiqotchi ularning yarmini "
            f"tasodifiy tarzda 8 hafta davomida {c['do_uz']} guruhiga, qolgan yarmini esa bunday qilmaydigan guruhga ajratdi. "
            f"Birinchi guruhning {c['out_uz']} o'rtacha yuqoriroq chiqdi."
        )
        sen = (
            f"Random assignment lets the study conclude cause and effect. But the {c['unit_en']} were volunteers, "
            f"not a random sample of {c['all_en']}, so the result applies only to {c['unit_en']} like them."
        )
        suz = (
            f"Tasodifiy ajratish sabab-oqibat xulosasiga imkon beradi. Lekin qatnashchilar ko'ngillilar edi, "
            f"{c['all_uz']} orasidan tasodifiy tanlanmagan, shuning uchun natija faqat ularga o'xshash {c['units_uz']}ga tegishli."
        )
    else:
        right = "all"
        en = (
            f"A researcher selected {n} {c['unit_en']} at random from {c['place_en']}, then randomly assigned half of them "
            f"to {c['do_en']} for 8 weeks and the other half not to. The first group had higher {c['out_en']} on average."
        )
        uz = (
            f"Tadqiqotchi {c['place_uz']} orasidan tasodifan {n} {c['unit_uz']} tanladi, so'ng ularning yarmini tasodifiy tarzda "
            f"8 hafta davomida {c['do_uz']} guruhiga, qolgan yarmini esa bunday qilmaydigan guruhga ajratdi. "
            f"Birinchi guruhning {c['out_uz']} o'rtacha yuqoriroq chiqdi."
        )
        sen = (
            f"Random selection lets the result speak for {c['all_en']}. Random assignment lets it show cause and effect. "
            f"With both, the cause claim holds for {c['all_en']}."
        )
        suz = (
            f"Tasodifiy tanlash natijani {c['all_uz']} haqida aytishga imkon beradi. Tasodifiy ajratish sabab-oqibatni ko'rsatadi. "
            f"Ikkalasi bo'lgani uchun sabab haqidagi xulosa {c['all_uz']} uchun to'g'ri."
        )
    wrong = [key for key in statements if key != right]
    return q(
        skill="4.6",
        en=en + " Which conclusion is best supported?",
        uz=uz + " Qaysi xulosa eng to'g'ri asoslangan?",
        answer=statements[right][0],
        sen=sen,
        suz=suz,
        wrong=[statements[key][0] for key in wrong],
        choices_uz={en_text: uz_text for en_text, uz_text in statements.values()},
    )

# --------------------------------------------------------------------------
# Geometry and trigonometry
# --------------------------------------------------------------------------

TRIPLES = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29)]


def g_pythag(rng: random.Random, level: int) -> Q:
    a, b, c = rng.choice(TRIPLES)
    k = rng.randint(1, 3) if c < 20 else 1
    a, b, c = a * k, b * k, c * k
    if level == 1:
        return q(
            skill="5.3",
            en=f"A right triangle has legs of length {a} and {b}. What is the length of the hypotenuse?",
            uz=f"To'g'ri burchakli uchburchakning katetlari {a} va {b}. Gipotenuzaning uzunligi nechaga teng?",
            answer=str(c),
            sen=f"c² = {a}² + {b}² = {a * a + b * b}, so c = {c}.",
            suz=f"c² = {a}² + {b}² = {a * a + b * b}, demak c = {c}.",
            wrong=[str(a + b), str(a * a + b * b), str(b - a + c)],
            check=c_num(c),
        )
    if level == 2:
        return q(
            skill="5.3",
            en=f"The hypotenuse of a right triangle has length {c}, and one leg has length {a}. What is the length of the other leg?",
            uz=f"To'g'ri burchakli uchburchakning gipotenuzasi {c}, bir kateti {a}. Ikkinchi katetning uzunligi nechaga teng?",
            answer=str(b),
            sen=f"b² = {c}² − {a}² = {c * c - a * a}, so b = {b}.",
            suz=f"b² = {c}² − {a}² = {c * c - a * a}, demak b = {b}.",
            wrong=[str(c - a), str(c * c - a * a), radical_display(c * c + a * a)],
            check=c_num(b),
        )
    leg = rng.randint(2, 9)
    if rng.random() < 0.5:
        right = f"{leg}√2"
        return q(
            skill="5.3",
            en=f"Each leg of an isosceles right triangle has length {leg}. What is the length of the hypotenuse?",
            uz=f"Teng yonli to'g'ri burchakli uchburchakning har bir kateti {leg}. Gipotenuzaning uzunligi nechaga teng?",
            answer=right,
            sen=f"In a 45°-45°-90° triangle the hypotenuse is leg · √2 = {leg}√2.",
            suz=f"45°-45°-90° uchburchakda gipotenuza = katet · √2 = {leg}√2.",
            wrong=[f"{2 * leg}", f"{leg}√3", f"{2 * leg}√2"],
        )
    hyp = 2 * leg
    right = f"{leg}√3"
    return q(
        skill="5.3",
        en=f"In a 30°-60°-90° triangle, the hypotenuse has length {hyp}. What is the length of the side opposite the 60° angle?",
        uz=f"30°-60°-90° uchburchakda gipotenuza {hyp}. 60° li burchak qarshisidagi tomon uzunligi nechaga teng?",
        answer=right,
        sen=f"The short leg is half the hypotenuse, {leg}; the long leg is short leg · √3 = {leg}√3.",
        suz=f"Qisqa katet gipotenuzaning yarmi, {leg}; uzun katet = qisqa katet · √3 = {leg}√3.",
        wrong=[f"{leg}", f"{leg}√2", f"{hyp}√3"],
    )


def radical_display(n: int) -> str:
    root = sp.sqrt(n)
    return num(root) if root.is_integer else f"√{n}"


def g_similar(rng: random.Random, level: int) -> Q:
    a, b = rng.randint(3, 9), rng.randint(4, 12)
    k = sp.Rational(rng.choice([2, 3, 5, 3]), rng.choice([1, 2]))
    while (a * k).q != 1 or (b * k).q != 1 or k == 1:
        k = sp.Rational(rng.choice([2, 3, 4, 5]), rng.choice([1, 2]))
    ap, bp = a * k, b * k
    if level < 3:
        return q(
            skill="5.2",
            en=f"Triangle ABC is similar to triangle DEF, where A corresponds to D and B corresponds to E. AB = {a}, BC = {b}, and DE = {num(ap)}. What is the length of EF?",
            uz=f"ABC uchburchak DEF uchburchakka o'xshash, A ga D, B ga E mos keladi. AB = {a}, BC = {b} va DE = {num(ap)}. EF ning uzunligi nechaga teng?",
            answer=num(bp),
            sen=f"Scale factor = DE/AB = {num(ap)}/{a} = {num(k)}. EF = {b} · {num(k)} = {num(bp)}.",
            suz=f"O'xshashlik koeffitsienti = DE/AB = {num(ap)}/{a} = {num(k)}. EF = {b} · {num(k)} = {num(bp)}.",
            wrong=[num(b + ap - a), num(sp.Rational(b * a, ap)), num(ap)],
            check=c_num(bp),
        )
    area = sp.Rational(a * b, 2)
    big = area * k * k
    return q(
        skill="5.2",
        en=f"Two triangles are similar. Each side of the larger triangle is {num(k)} times the corresponding side of the smaller triangle. The area of the smaller triangle is {num(area)}. What is the area of the larger triangle?",
        uz=f"Ikki uchburchak o'xshash. Katta uchburchakning har bir tomoni kichigining mos tomonidan {num(k)} marta katta. Kichik uchburchak yuzi {num(area)}. Katta uchburchak yuzi nechaga teng?",
        answer=num(big),
        sen=f"Areas scale by the square of the factor: {num(area)} · {num(k)}² = {num(big)}.",
        suz=f"Yuzlar koeffitsientning kvadratiga ko'paytiriladi: {num(area)} · {num(k)}² = {num(big)}.",
        wrong=[num(area * k), num(area * 2 * k), num(area + k * k)],
        check=c_num(big),
    )


def g_trig(rng: random.Random, level: int) -> Q:
    a, b, c = rng.choice(TRIPLES[:4])
    if level < 3:
        fn = rng.choice(["sin", "cos", "tan"])
        value = {"sin": sp.Rational(a, c), "cos": sp.Rational(b, c), "tan": sp.Rational(a, b)}[fn]
        others = [sp.Rational(a, c), sp.Rational(b, c), sp.Rational(a, b), sp.Rational(b, a), sp.Rational(c, a)]
        wrong = [num(v) for v in others if v != value][:3]
        return q(
            skill="5.4",
            en=f"In right triangle ABC, angle C is the right angle, BC = {a}, AC = {b}, and AB = {c}. What is the value of {fn} A?",
            uz=f"ABC to'g'ri burchakli uchburchakda C — to'g'ri burchak, BC = {a}, AC = {b}, AB = {c}. {fn} A nechaga teng?",
            answer=num(value),
            sen=f"For angle A: opposite side BC = {a}, adjacent side AC = {b}, hypotenuse AB = {c}. {fn} A = {num(value)}.",
            suz=f"A burchak uchun: qarama-qarshi tomon BC = {a}, yopishgan tomon AC = {b}, gipotenuza AB = {c}. {fn} A = {num(value)}.",
            wrong=wrong,
            check=c_num(value),
        )
    p, r = rng.randint(2, 5), rng.randint(2, 5)
    while True:
        s, t = rng.randint(-10, 20), rng.randint(-10, 20)
        if (90 - s - t) % (p + r) == 0:
            k = (90 - s - t) // (p + r)
            if k > 0 and p * k + s > 0 and r * k + t > 0:
                break
    return q(
        skill="5.4",
        en=f"In a right triangle, the two acute angles measure ({p}k {eq_num(s)})° and ({r}k {eq_num(t)})°. What is the value of k?",
        uz=f"To'g'ri burchakli uchburchakda ikki o'tkir burchak ({p}k {eq_num(s)})° va ({r}k {eq_num(t)})°. k nechaga teng?",
        answer=str(k),
        sen=f"The acute angles of a right triangle add up to 90°: {p + r}k {eq_num(s + t)} = 90, so k = {k}.",
        suz=f"To'g'ri burchakli uchburchakning o'tkir burchaklari yig'indisi 90°: {p + r}k {eq_num(s + t)} = 90, demak k = {k}.",
        wrong=[str((180 - s - t) // (p + r)), str(k + 1), num(sp.Rational(90, p + r))],
        check=c_num(k),
    )


def g_circle(rng: random.Random, level: int) -> Q:
    r = rng.randint(2, 9)
    if level == 1:
        return q(
            skill="5.7",
            en=f"A circle has radius {r}. What is the area of the circle?",
            uz=f"Aylananing radiusi {r}. Doiraning yuzi nechaga teng?",
            answer=pi_text(r * r),
            sen=f"Area = πr² = π · {r}² = {pi_text(r * r)}.",
            suz=f"Yuz = πr² = π · {r}² = {pi_text(r * r)}.",
            wrong=[pi_text(2 * r), pi_text(r), pi_text(4 * r * r)],
            check=c_pi(r * r),
        )
    if level == 2:
        h, k = nz(rng, -6, 6), nz(rng, -6, 6)
        f = h * h + k * k - r * r
        text = f"x² + y² {eq_num(-2 * h)}x {eq_num(-2 * k)}y {eq_num(f)} = 0"
        return q(
            skill="5.7",
            en=f"The equation of a circle in the xy-plane is {text}. What is the radius of the circle?",
            uz=f"xy-tekislikdagi aylana tenglamasi: {text}. Aylananing radiusi nechaga teng?",
            answer=str(r),
            sen=f"Complete the squares: (x {eq_num(-h)})² + (y {eq_num(-k)})² = {h * h} + {k * k} {eq_num(-f)} = {r * r}. Radius = {r}.",
            suz=f"To'liq kvadratga keltiring: (x {eq_num(-h)})² + (y {eq_num(-k)})² = {h * h} + {k * k} {eq_num(-f)} = {r * r}. Radius = {r}.",
            wrong=[str(r * r), num(abs(f)) if f else str(2 * r), str(abs(h) + abs(k))],
            check=c_num(r),
        )
    angle = rng.choice([30, 40, 45, 60, 72, 90, 120, 135, 150])
    arc = sp.Rational(angle, 180) * r
    return q(
        skill="5.7",
        en=f"A circle has radius {r}. What is the length of an arc of the circle with a central angle of {angle}°?",
        uz=f"Aylananing radiusi {r}. Markaziy burchagi {angle}° bo'lgan yoyning uzunligi nechaga teng?",
        answer=pi_text(arc),
        sen=f"The arc is {angle}/360 of the circumference: {angle}/360 · 2π · {r} = {pi_text(arc)}.",
        suz=f"Yoy aylana uzunligining {angle}/360 qismi: {angle}/360 · 2π · {r} = {pi_text(arc)}.",
        wrong=[pi_text(arc * r), pi_text(2 * arc), pi_text(sp.Rational(angle, 360) * r)],
        check=c_pi(arc),
    )


def g_angles(rng: random.Random, level: int) -> Q:
    while True:
        p, r = rng.randint(2, 6), rng.randint(2, 6)
        s, t = rng.randint(-20, 40), rng.randint(-20, 40)
        if level == 1:
            # supplementary angles on a line
            if (180 - s - t) % (p + r) == 0:
                x = (180 - s - t) // (p + r)
                if x > 0 and p * x + s > 0 and r * x + t > 0:
                    break
        else:
            # alternate interior angles are equal
            if p != r and (t - s) % (p - r) == 0:
                x = (t - s) // (p - r)
                if x > 0 and 0 < p * x + s < 180:
                    break
    if level == 1:
        return q(
            skill="5.1",
            en=f"Two angles form a straight line. Their measures are ({p}x {eq_num(s)})° and ({r}x {eq_num(t)})°. What is the value of x?",
            uz=f"Ikki burchak to'g'ri chiziq hosil qiladi. Ularning kattaligi ({p}x {eq_num(s)})° va ({r}x {eq_num(t)})°. x nechaga teng?",
            answer=str(x),
            sen=f"Angles on a line add up to 180°: {p + r}x {eq_num(s + t)} = 180, so x = {x}.",
            suz=f"To'g'ri chiziqdagi burchaklar yig'indisi 180°: {p + r}x {eq_num(s + t)} = 180, demak x = {x}.",
            wrong=[num(sp.Rational(90 - s - t, p + r)), str(p * x + s), str(x + 10)],
            check=c_num(x),
        )
    angle = p * x + s
    return q(
        skill="5.1",
        en=f"Two parallel lines are cut by a transversal. A pair of alternate interior angles measure ({p}x {eq_num(s)})° and ({r}x {eq_num(t)})°. What is the measure, in degrees, of each of these angles?",
        uz=f"Ikki parallel chiziqni kesuvchi kesib o'tadi. Ichki almashinuvchi burchaklar ({p}x {eq_num(s)})° va ({r}x {eq_num(t)})°. Shu burchaklarning har biri necha gradus?",
        answer=str(angle),
        sen=f"Alternate interior angles are equal: {p}x {eq_num(s)} = {r}x {eq_num(t)}, so x = {x} and each angle is {angle}°.",
        suz=f"Ichki almashinuvchi burchaklar teng: {p}x {eq_num(s)} = {r}x {eq_num(t)}, demak x = {x} va har bir burchak {angle}°.",
        wrong=[str(x), str(180 - angle), str(angle + p)],
        check=c_num(angle),
    )


def g_volume(rng: random.Random, level: int) -> Q:
    r, h = rng.randint(2, 6), rng.randint(3, 10)
    if level == 1:
        l, w = rng.randint(2, 9), rng.randint(2, 9)
        volume = l * w * h
        return q(
            skill="5.6",
            en=f"A rectangular box has a volume of {volume} cubic centimeters. Its base is {l} cm by {w} cm. What is its height, in centimeters?",
            uz=f"To'g'ri burchakli qutining hajmi {volume} kub santimetr. Asosi {l} sm ga {w} sm. Uning balandligi necha santimetr?",
            answer=str(h),
            sen=f"V = lwh, so h = {volume}/({l} · {w}) = {h}.",
            suz=f"V = lwh, demak h = {volume}/({l} · {w}) = {h}.",
            wrong=[str(volume - l - w), num(sp.Rational(volume, l + w)), str(l * w)],
            check=c_num(h),
        )
    if level == 2:
        value = r * r * h
        return q(
            skill="5.6",
            en=f"A right circular cylinder has radius {r} and height {h}. What is the volume of the cylinder?",
            uz=f"To'g'ri doiraviy silindrning radiusi {r}, balandligi {h}. Silindr hajmi nechaga teng?",
            answer=pi_text(value),
            sen=f"V = πr²h = π · {r}² · {h} = {pi_text(value)}.",
            suz=f"V = πr²h = π · {r}² · {h} = {pi_text(value)}.",
            wrong=[pi_text(2 * r * h), pi_text(r * h), pi_text(sp.Rational(r * r * h, 3))],
            check=c_pi(value),
        )
    h = 3 * rng.randint(1, 4)
    value = sp.Rational(r * r * h, 3)
    return q(
        skill="5.6",
        en=f"A right circular cone has radius {r} and height {h}. A cylinder has the same radius and the same height. What is the difference between the volume of the cylinder and the volume of the cone?",
        uz=f"To'g'ri doiraviy konusning radiusi {r}, balandligi {h}. Silindrning radiusi va balandligi ham shunday. Silindr hajmi bilan konus hajmi orasidagi farq nechaga teng?",
        answer=pi_text(2 * value),
        sen=f"Cylinder: π · {r}² · {h} = {pi_text(3 * value)}. Cone: one third of that, {pi_text(value)}. Difference: {pi_text(2 * value)}.",
        suz=f"Silindr: π · {r}² · {h} = {pi_text(3 * value)}. Konus: uning uchdan biri, {pi_text(value)}. Farq: {pi_text(2 * value)}.",
        wrong=[pi_text(value), pi_text(3 * value), pi_text(4 * value)],
        check=c_pi(2 * value),
    )


RADIAN_DEGREES = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360]


def g_radians(rng: random.Random, level: int) -> Q:
    """Radians and the sine-cosine complement rule. Practice set only."""
    if level == 1:
        deg = rng.choice(RADIAN_DEGREES)
        coef = sp.Rational(deg, 180)
        assert sp.simplify(coef * sp.pi - sp.rad(deg)) == 0
        return q(
            skill="5.4",
            en=f"What is the measure of an angle of {deg}° in radians?",
            uz=f"{deg}° li burchak radianda nechaga teng?",
            answer=pi_text(coef),
            sen=f"π radians = 180°, so multiply by π/180: {deg} · π/180 = {pi_text(coef)}.",
            suz=f"π radian = 180°, shuning uchun π/180 ga ko'paytiring: {deg} · π/180 = {pi_text(coef)}.",
            wrong=[pi_text(sp.Rational(deg, 360)), pi_text(sp.Rational(deg, 90)), pi_text(sp.Rational(180, deg))],
            check=c_pi(coef),
        )
    if level == 2:
        if rng.random() < 0.5:
            deg = rng.choice([d for d in RADIAN_DEGREES if d not in (180, 360)])
            coef = sp.Rational(deg, 180)
            assert sp.deg(coef * sp.pi) == deg
            return q(
                skill="5.4",
                en=f"An angle measures {pi_text(coef)} radians. What is its measure in degrees?",
                uz=f"Burchak {pi_text(coef)} radianga teng. U necha gradus?",
                answer=str(deg),
                sen=f"Replace π with 180°: {pi_text(coef)} = {num(coef)} · 180° = {deg}°.",
                suz=f"π o'rniga 180° qo'ying: {pi_text(coef)} = {num(coef)} · 180° = {deg}°.",
                wrong=[str(deg * 2), str(deg // 2) if deg % 2 == 0 else str(deg + 90), str(360 - deg)],
                check=c_num(deg),
            )
        a, b, c = rng.choice(TRIPLES[:4])
        value = sp.Rational(a, c)
        assert sp.Rational(a, c) ** 2 + sp.Rational(b, c) ** 2 == 1
        return q(
            skill="5.4",
            en=f"In right triangle ABC, angle C is the right angle and sin A = {num(value)}. What is the value of cos B?",
            uz=f"ABC to'g'ri burchakli uchburchakda C — to'g'ri burchak va sin A = {num(value)}. cos B nechaga teng?",
            answer=num(value),
            sen=f"A and B add up to 90°. The side opposite A is the side next to B, so cos B = sin A = {num(value)}.",
            suz=f"A va B yig'indisi 90°. A qarshisidagi tomon B ga yondosh tomon, shuning uchun cos B = sin A = {num(value)}.",
            wrong=[num(sp.Rational(b, c)), num(sp.Rational(a, b)), num(sp.Rational(c, a))],
            check=c_num(value),
        )
    p, r = rng.randint(2, 5), rng.randint(1, 4)
    while True:
        s, t = rng.randint(-10, 25), rng.randint(-10, 25)
        if (90 - s - t) % (p + r) == 0:
            k = (90 - s - t) // (p + r)
            if k > 0 and 0 < p * k + s < 90 and 0 < r * k + t < 90:
                break
    kk = sp.Symbol("k")
    assert sp.solve(sp.Eq(p * kk + s + r * kk + t, 90), kk) == [k]
    assert sp.simplify(sp.sin(sp.rad(p * k + s)) - sp.cos(sp.rad(r * k + t))) == 0
    rk = f"{r}k" if r > 1 else "k"
    return q(
        skill="5.4",
        en=f"For acute angles, sin({p}k {eq_num(s)})° = cos({rk} {eq_num(t)})°. What is the value of k?",
        uz=f"O'tkir burchaklar uchun sin({p}k {eq_num(s)})° = cos({rk} {eq_num(t)})°. k nechaga teng?",
        answer=str(k),
        sen=f"sin x° = cos y° for acute angles exactly when x + y = 90: {p + r}k {eq_num(s + t)} = 90, so k = {k}.",
        suz=f"O'tkir burchaklarda sin x° = cos y° faqat x + y = 90 bo'lganda: {p + r}k {eq_num(s + t)} = 90, demak k = {k}.",
        wrong=[num(sp.Rational(180 - s - t, p + r)), str(k + 1), num(sp.Rational(90, p + r))],
        check=c_num(k),
    )


POOLS = {
    "algebra": [g_lin_eq, g_lin_word, g_slope, g_line_choice, g_system, g_ineq, g_func, g_interpret],
    "advanced": [g_quad, g_vertex, g_factor, g_exponent, g_exp_model, g_poly_ops, g_rational_eq, g_radical_eq, g_nonlinear],
    "data": [g_percent, g_rate, g_stats, g_probability, g_fit, g_margin],
    "geometry": [g_pythag, g_similar, g_trig, g_circle, g_angles, g_volume],
}

# Question types for the SAT-style practice set only. Kept out of POOLS so the full practice tests stay as they are.
PRACTICE_EXTRA = {"data": [g_claims], "geometry": [g_radians]}


def practice_pools() -> dict[str, list]:
    return {domain: gens + PRACTICE_EXTRA.get(domain, []) for domain, gens in POOLS.items()}


# --------------------------------------------------------------------------
# Assembling forms
# --------------------------------------------------------------------------


def as_choices(item: Q, rng: random.Random) -> list[dict]:
    options = [item["answer"]]
    for wrong in item["wrong"]:
        if wrong not in options:
            options.append(wrong)
    if len(options) < 4:
        # Near misses for a plain number: off by one, doubled, sign flipped.
        try:
            value = sp.Rational(item["answer"].replace(MINUS, "-").replace(",", ""))
        except (TypeError, ValueError):
            value = None
        coef = None
        match = re.fullmatch(r"(−?\d*)π(?:/(\d+))?", item["answer"]) if value is None else None
        if match:
            top = match.group(1).replace(MINUS, "-")
            top = -1 if top == "-" else int(top or 1)
            coef = sp.Rational(top, int(match.group(2) or 1))
        if coef is not None:
            for extra in (2 * coef, coef / 2, coef + 1, coef * 3, coef - 1):
                text = pi_text(extra)
                if extra != 0 and text not in options:
                    options.append(text)
                if len(options) >= 4:
                    break
        if value is not None:
            show = dnum if "." in item["answer"] else num
            for extra in (value + 1, value - 1, 2 * value, -value, value + 2, value - 2):
                text = show(extra)
                if text not in options:
                    options.append(text)
                if len(options) >= 4:
                    break
    if len(options) < 4:
        raise AssertionError(f"{item['skill']}: not enough distinct choices for {item['promptEn']!r}: {options}")
    options = options[:4]
    rng.shuffle(options)
    uz_map = item["choicesUz"]
    return [{"letter": "ABCD"[i], "en": text, "uz": uz_map.get(text, text)} for i, text in enumerate(options)]


def build_module(rng: random.Random, levels: list[int], form: int, label: str) -> list[dict]:
    slots = [domain for domain, count in DOMAIN_SLOTS.items() for _ in range(count)]
    rng.shuffle(slots)
    pools = {domain: rng.sample(gens, len(gens)) for domain, gens in POOLS.items()}
    used: dict[str, int] = {domain: 0 for domain in POOLS}
    items: list[dict] = []
    seen_prompts: set[str] = set()
    for position, (domain, level) in enumerate(zip(slots, levels)):
        pool = pools[domain]
        gen = pool[used[domain] % len(pool)]
        used[domain] += 1
        for _ in range(50):
            raw = gen(rng, level)
            if raw["promptEn"] not in seen_prompts:
                break
        seen_prompts.add(raw["promptEn"])
        items.append({"domain": domain, "level": level, "gen": gen.__name__, **raw})
    # Typed answers: spread through the module, only where a typed answer can be graded.
    typed = 0
    for index in sorted(range(len(items)), key=lambda i: (i % 4 != 3, i)):
        if typed >= SPR_PER_MODULE:
            break
        if items[index]["check"] is not None and not items[index]["choicesUz"]:
            items[index]["type"] = "spr"
            typed += 1
    return [
        make_row(raw, raw.get("type", "mc"), f"{form}-{label}-{number:02d}", number, rng) for number, raw in enumerate(items, start=1)
    ]


def make_row(raw: dict, kind: str, row_id: str, number: int, rng: random.Random) -> dict:
    row = {
        "id": row_id,
        "number": number,
        "gen": raw["gen"],
        **{field: raw[field] for field in ("domain", "skill", "level")},
        "type": kind,
        **{field: raw[field] for field in ("promptEn", "promptUz", "answer", "solutionEn", "solutionUz")},
        **{field: raw[field] for field in ("figure", "altEn", "altUz") if field in raw},
    }
    if kind == "mc":
        choices = as_choices(raw, rng)
        row["choices"] = choices
        row["correct"] = next(c["letter"] for c in choices if c["en"] == raw["answer"])
    else:
        row["check"] = raw["check"]
    return row


# Text questions on the same ideas as the figures; these give up their place first.
FIGURE_PLACES = {
    "algebra": {"g_slope", "g_line_choice", "g_system", "g_interpret", "g_func"},
    "advanced": {"g_vertex", "g_quad", "g_exp_model", "g_nonlinear", "g_factor"},
    "data": {"g_fit", "g_stats", "g_probability", "g_rate"},
    "geometry": {"g_angles", "g_pythag", "g_similar", "g_circle", "g_trig"},
}


# Difficulty of the figure questions, by module: (algebra, advanced, data, geometry), turning from test to test.
FIGURE_LEVELS = {"m1": (1, 2, 3, 2), "m2-hard": (2, 3, 2, 3), "m2-easy": (1, 2, 1, 2)}


def fresh(make, seed: str, seen: set[str], old: dict, suffix: str) -> dict | None:
    """A new question for the place of an old one: same domain, level and answer type, never seen before."""
    rng = random.Random(seed)
    for _ in range(400):
        raw = make(rng, old["level"])
        text = raw["promptEn"] + raw.get("altEn", "")
        if text in seen or (old["type"] == "spr" and (raw["check"] is None or raw["check"]["kind"] != "number")):
            continue
        try:
            row = make_row(
                {"domain": old["domain"], "level": old["level"], "gen": make.__name__, **raw}, old["type"], old["id"] + suffix, old["number"], rng
            )
        except AssertionError:  # Fewer than four different choices; draw again.
            continue
        seen.add(text)
        return row
    return None


def freshen(forms: list[dict]) -> None:
    """Give every module one figure question per domain, then replace questions that repeat across the tests.

    A replaced question gets a new id ("f" for a figure, "b" for a new text question),
    so results saved on a phone never show an old answer next to a new question.
    """
    modules = [(form["form"], key, module) for form in forms for key, module in form["modules"].items()]
    count: dict[str, int] = {}
    repeated: set[str] = set()
    for _, _, module in modules:
        for row in module:
            count[row["promptEn"]] = count.get(row["promptEn"], 0) + 1
            if count[row["promptEn"]] > 1:
                repeated.add(row["id"])
    seen = set(count)
    for index, (form, key, module) in enumerate(modules):
        for shift, (domain, pool) in enumerate(FIGURE_POOLS.items()):
            places = [i for i, row in enumerate(module) if row["domain"] == domain]
            aim = FIGURE_LEVELS[key][(shift + form) % 4]
            spot = min(places, key=lambda i: (abs(module[i]["level"] - aim), module[i]["id"] not in repeated, module[i]["gen"] not in FIGURE_PLACES[domain], i))
            turn = index + shift + index // len(pool)
            # Not every figure can ask for a typed number at every level; then the next kind takes the place.
            tries = (fresh(pool[(turn + n) % len(pool)], f"figure-{form}-{key}-{domain}", seen, module[spot], "f") for n in range(len(pool)))
            module[spot] = next(row for row in tries if row)
    generators = {gen.__name__: gen for gens in POOLS.values() for gen in gens}
    for _, _, module in modules:
        for i, row in enumerate(module):
            if row["id"] in repeated:
                new = fresh(generators[row["gen"]], f"fresh-{row['id']}", seen, row, "b")
                assert new, f"{row['id']}: no new question found"
                module[i] = new


def build_forms() -> list[dict]:
    forms = []
    for form in range(1, FORMS + 1):
        rng = random.Random(1000 + form)
        forms.append(
            {
                "form": form,
                "modules": {key: build_module(rng, LEVELS[key], form, key) for key in LEVELS},
            }
        )
    freshen(forms)
    return forms


def verify(forms: list[dict]) -> None:
    every = [row for form in forms for module in form["modules"].values() for row in module]
    texts = [row["promptEn"] + row.get("altEn", "") for row in every]
    assert len(set(texts)) == len(texts), "a question repeats across the practice tests"
    assert len({row["id"] for row in every}) == len(every)
    for form in forms:
        for key, module in form["modules"].items():
            assert len(module) == MODULE_SIZE, (form["form"], key)
            spr = sum(1 for row in module if row["type"] == "spr")
            assert spr == SPR_PER_MODULE, (form["form"], key, spr)
            assert {row["domain"] for row in module if "figure" in row} == set(DOMAINS), (form["form"], key, "needs a figure in every domain")
            for row in module:
                if row["type"] == "mc":
                    letters = [c["letter"] for c in row["choices"]]
                    texts = [c["en"] for c in row["choices"]]
                    assert letters == list("ABCD")
                    assert len(set(texts)) == 4, row["id"]
                    assert texts.count(row["answer"]) == 1, row["id"]
                for field in ("promptEn", "promptUz", "solutionEn", "solutionUz", "answer"):
                    assert row[field] and "nan" not in row[field].lower().split(), (row["id"], field)
                    assert "zoo" not in row[field], (row["id"], field)


PUBLIC_FIELDS = ("id", "number", "domain", "skill", "level", "type", "promptEn", "promptUz", "figure", "altEn", "altUz", "choices")


def write_figures(forms: list[dict]) -> None:
    """Save each drawing and leave its file name in the row. The name changes with the drawing, so caches never show an old one."""
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    keep = set()
    for form in forms:
        for module in form["modules"].values():
            for row in module:
                if "figure" not in row:
                    continue
                name = f"{row['id']}-{hashlib.sha256(row['figure'].encode()).hexdigest()[:6]}"
                (FIGURES_DIR / f"{name}.svg").write_text(row["figure"], encoding="utf-8")
                keep.add(name)
                row["figure"] = name
    for path in FIGURES_DIR.glob("*.svg"):
        if path.stem not in keep:
            path.unlink()


def public_row(row: dict) -> dict:
    return {field: row[field] for field in PUBLIC_FIELDS if field in row}


def key_row(row: dict) -> dict:
    return {
        **{field: row[field] for field in ("answer", "solutionEn", "solutionUz")},
        **({"correct": row["correct"]} if row["type"] == "mc" else {"check": row["check"]}),
    }


def write_json(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def export(forms: list[dict]) -> tuple[dict, dict]:
    public = {
        "minutes": MODULE_MINUTES,
        "hardThreshold": HARD_THRESHOLD,
        "domains": {key: {"en": en, "uz": uz} for key, (en, uz) in DOMAINS.items()},
        "forms": [
            {
                "form": form["form"],
                "modules": {
                    key: [public_row(row) for row in module]
                    for key, module in form["modules"].items()
                },
            }
            for form in forms
        ],
    }
    keys = {
        "forms": {
            str(form["form"]): {
                row["id"]: key_row(row)
                for module in form["modules"].values()
                for row in module
            }
            for form in forms
        }
    }
    return public, keys


# --------------------------------------------------------------------------
# Diagnostic: 15 questions, one lesson each, to find where a new student should start
# --------------------------------------------------------------------------


def g_fraction(rng: random.Random, level: int) -> Q:
    b, d = rng.sample([2, 3, 4, 5, 6, 8], 2)
    a, c = rng.randint(1, b - 1), rng.randint(1, d - 1)
    x, y = sp.Rational(a, b), sp.Rational(c, d)
    if x.q != b or y.q != d or x + y == 1:
        return g_fraction(rng, level)
    total, common = x + y, sp.ilcm(b, d)
    return q(
        skill="0.1",
        en=f"What is the value of {a}/{b} + {c}/{d}?",
        uz=f"{a}/{b} + {c}/{d} ning qiymati nechaga teng?",
        answer=num(total),
        sen=f"The common denominator is {common}: {a * common // b}/{common} + {c * common // d}/{common} = {num(total)}.",
        suz=f"Umumiy maxraj {common}: {a * common // b}/{common} + {c * common // d}/{common} = {num(total)}.",
        wrong=[num(sp.Rational(a + c, b + d)), num(x * y), num(abs(x - y))],
        check=c_num(total),
    )


# Block, then (generator, level, answer type) for each of its three lessons, in teaching order.
DIAGNOSTIC = [
    ("base", "Foundations", "Asos: kasr, foiz, daraja", [(g_fraction, 1, "spr"), (g_percent, 1, "mc"), (g_exponent, 2, "mc")]),
    ("algebra", "Algebra", "Algebra", [(g_lin_eq, 2, "spr"), (fig_line, 1, "mc"), (g_system, 2, "mc")]),
    ("advanced", "Advanced Math", "Yuqori matematika", [(g_factor, 1, "mc"), (g_quad, 2, "spr"), (fig_exponential, 2, "mc")]),
    ("data", "Data Analysis", "Ma'lumotlar va ehtimollik", [(g_stats, 2, "spr"), (fig_scatter, 2, "mc"), (fig_table, 2, "mc")]),
    ("geometry", "Geometry", "Geometriya", [(fig_parallel, 2, "mc"), (fig_right, 1, "spr"), (fig_circle, 1, "mc")]),
]
DIAGNOSTIC_FORMS = 2


def build_diagnostics(forms: list[dict]) -> list[list[dict]]:
    """Two versions, so a second try later is not the same test. No question is shared with the practice tests."""
    seen = {row["promptEn"] + row.get("altEn", "") for form in forms for module in form["modules"].values() for row in module}
    out = []
    for form in range(1, DIAGNOSTIC_FORMS + 1):
        rows = []
        for block, _, _, parts in DIAGNOSTIC:
            for make, level, kind in parts:
                number = len(rows) + 1
                place = {"domain": block, "level": level, "type": kind, "id": f"d{form}-{number:02d}", "number": number}
                row = fresh(make, f"diagnostic-{form}-{number}", seen, place, "")
                assert row, (form, number)
                rows.append(row)
        assert len({row["skill"] for row in rows}) == 15, form
        out.append(rows)
    return out


def write_exams() -> tuple[Path, ...]:
    forms = build_forms()
    verify(forms)
    diagnostics = build_diagnostics(forms)
    write_figures([*forms, *({"modules": {"all": rows}} for rows in diagnostics)])
    write_json(
        DIAGNOSTIC_PATH,
        {
            "blocks": [{"id": block, "en": en, "uz": uz} for block, en, uz, _ in DIAGNOSTIC],
            "forms": [[public_row(row) for row in rows] for rows in diagnostics],
        },
    )
    write_json(DIAGNOSTIC_KEYS_PATH, {row["id"]: key_row(row) for rows in diagnostics for row in rows})
    public, keys = export(forms)
    write_json(PUBLIC_PATH, public)
    write_json(KEYS_PATH, keys)
    return PUBLIC_PATH, KEYS_PATH, DIAGNOSTIC_PATH, DIAGNOSTIC_KEYS_PATH


# --------------------------------------------------------------------------
# SAT-style practice set: every question type, multiple choice, three levels
# --------------------------------------------------------------------------

PRACTICE_PER_LEVEL = 6

TOPICS = {
    "g_lin_eq": ("Linear equations", "Chiziqli tenglamalar"),
    "g_lin_word": ("Linear word problems", "Chiziqli matnli masalalar"),
    "g_slope": ("Slope", "Burchak koeffitsienti"),
    "g_line_choice": ("Equation of a line", "To'g'ri chiziq tenglamasi"),
    "g_system": ("Systems of equations", "Tenglamalar sistemasi"),
    "g_ineq": ("Inequalities", "Tengsizliklar"),
    "g_func": ("Function notation", "Funksiya qiymati"),
    "g_interpret": ("Interpreting linear models", "Chiziqli modelni talqin qilish"),
    "g_quad": ("Quadratic equations", "Kvadrat tenglamalar"),
    "g_vertex": ("Parabolas and vertex form", "Parabola va uning uchi"),
    "g_factor": ("Factoring", "Ko'paytuvchilarga ajratish"),
    "g_exponent": ("Exponents and radicals", "Daraja va ildizlar"),
    "g_exp_model": ("Exponential models", "Eksponensial modellar"),
    "g_poly_ops": ("Polynomial operations", "Ko'phadlar ustida amallar"),
    "g_rational_eq": ("Rational equations", "Kasr-ratsional tenglamalar"),
    "g_radical_eq": ("Radical equations", "Ildizli tenglamalar"),
    "g_nonlinear": ("Nonlinear systems", "Chiziqli bo'lmagan sistemalar"),
    "g_percent": ("Percentages", "Foizlar"),
    "g_rate": ("Rates and units", "Tezlik va birliklar"),
    "g_stats": ("Mean, median and spread", "O'rta qiymat, mediana, tarqoqlik"),
    "g_probability": ("Probability", "Ehtimollik"),
    "g_fit": ("Scatterplots and best fit", "Nuqtali diagramma va eng mos chiziq"),
    "g_margin": ("Samples and margin of error", "Tanlanma va xatolik chegarasi"),
    "g_claims": ("Experiments and cause", "Tajriba va sabab-oqibat"),
    "g_pythag": ("Right triangles", "To'g'ri burchakli uchburchak"),
    "g_similar": ("Similar triangles", "O'xshash uchburchaklar"),
    "g_trig": ("Trigonometry", "Trigonometriya"),
    "g_radians": ("Radians and sin–cos complements", "Radian va sin–cos bog'liqligi"),
    "g_circle": ("Circles", "Aylana va doira"),
    "g_angles": ("Lines and angles", "To'g'ri chiziqlar va burchaklar"),
    "g_volume": ("Area and volume", "Yuza va hajm"),
}


SHORT: list[tuple[str, int, int]] = []
PRACTICE_ONLY = {g_rate: g_rate_practice}


def build_practice() -> list[dict]:
    """PRACTICE_PER_LEVEL multiple-choice questions per question type and level, with stable ids."""
    items: list[dict] = []
    for domain, gens in practice_pools().items():
        for gen in gens:
            topic = gen.__name__[2:]
            seen: set[str] = set()
            for level in (1, 2, 3):
                rng = random.Random(f"practice-{topic}-{level}")
                made = 0
                attempts = 0
                while made < PRACTICE_PER_LEVEL:
                    attempts += 1
                    if attempts > 400:
                        SHORT.append((topic, level, made))
                        break
                    raw = PRACTICE_ONLY.get(gen, gen)(rng, level)
                    if raw["promptEn"] in seen:
                        continue
                    try:
                        choices = as_choices(raw, rng)
                    except AssertionError:
                        continue
                    seen.add(raw["promptEn"])
                    made += 1
                    items.append(
                        {
                            "id": f"{topic}-{level}{made}",
                            "topic": topic,
                            "domain": domain,
                            "skill": raw["skill"],
                            "level": level,
                            "promptEn": raw["promptEn"],
                            "promptUz": raw["promptUz"],
                            "choices": choices,
                            "correct": next(c["letter"] for c in choices if c["en"] == raw["answer"]),
                            "answer": raw["answer"],
                            "solutionEn": raw["solutionEn"],
                            "solutionUz": raw["solutionUz"],
                        }
                    )
    return items


def verify_practice(items: list[dict]) -> None:
    assert not SHORT, f"too few distinct questions: {SHORT}"
    assert set(TOPICS) == {gen.__name__ for gens in practice_pools().values() for gen in gens}
    ids = [row["id"] for row in items]
    assert len(set(ids)) == len(ids)
    for row in items:
        texts = [c["en"] for c in row["choices"]]
        assert [c["letter"] for c in row["choices"]] == list("ABCD"), row["id"]
        assert len(set(texts)) == 4 and texts.count(row["answer"]) == 1, row["id"]
        for field in ("promptEn", "promptUz", "solutionEn", "solutionUz", "answer"):
            assert row[field] and "nan" not in row[field].lower().split(), (row["id"], field)
            assert "zoo" not in row[field], (row["id"], field)


def write_practice() -> tuple[Path, Path]:
    items = build_practice()
    verify_practice(items)
    public = {
        "levels": PRACTICE_PER_LEVEL,
        "topics": [
            {"id": gen.__name__[2:], "domain": domain, "en": TOPICS[gen.__name__][0], "uz": TOPICS[gen.__name__][1]}
            for domain, gens in practice_pools().items()
            for gen in gens
        ],
        "items": [
            {field: row[field] for field in ("id", "topic", "domain", "skill", "level", "promptEn", "promptUz", "choices")}
            for row in items
        ],
    }
    keys = {
        row["id"]: {field: row[field] for field in ("correct", "answer", "solutionEn", "solutionUz")} for row in items
    }
    PRACTICE_PATH.write_text(json.dumps(public, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    PRACTICE_KEYS_PATH.write_text(json.dumps(keys, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return PRACTICE_PATH, PRACTICE_KEYS_PATH


if __name__ == "__main__":
    for path in (*write_exams(), *write_practice()):
        print(f"Wrote {path}")
