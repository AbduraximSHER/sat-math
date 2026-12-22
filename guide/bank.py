"""One hundred checked practice items for every lesson.

Each generator writes the student prompt, the displayed answer, a short
solution, and a machine-readable answer spec ("check") that the website uses
to grade a typed answer without ever sending the key to the browser.

Answers are computed here with SymPy. `recheck_bank` then reads every prompt
back the way a student sees it, recomputes the answer independently, and
compares it with the spec. The build stops on any disagreement.
"""

from __future__ import annotations

import collections
import math
import re

import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

CODES = (
    ["0.1"]
    + [f"1.{i}" for i in range(1, 11)]
    + [f"2.{i}" for i in range(1, 9)]
    + [f"3.{i}" for i in range(1, 9)]
    + [f"4.{i}" for i in range(1, 7)]
    + [f"5.{i}" for i in range(1, 8)]
    + [f"6.{i}" for i in range(1, 5)]
)

MINUS = "−"
X, Y = sp.symbols("x y")
SUPERSCRIPT = {2: "²", 3: "³"}


# --------------------------------------------------------------------------
# Number and expression formatting
# --------------------------------------------------------------------------


def level_of(index: int) -> str:
    """Position in the bank: 40 easy, 40 medium, 20 SAT-style."""
    if index < 40:
        return "oson"
    if index < 80:
        return "orta"
    return "sat"


def fmt(value) -> str:
    """Machine form with an ASCII minus: 3, -3, 7/2."""
    value = sp.nsimplify(value) if isinstance(value, float) else sp.sympify(value)
    value = sp.simplify(value)
    if value.is_integer:
        return str(int(value))
    if value.is_rational:
        return f"{int(value.p)}/{int(value.q)}"
    return str(value)


def num(value) -> str:
    """Display form with a true minus sign: −3, −7/2."""
    return fmt(value).replace("-", MINUS)


def par(value) -> str:
    """A number written after an operator: negatives get parentheses."""
    text = num(value)
    return f"({text})" if text.startswith(MINUS) else text


def poly(expr, var: sp.Symbol = X) -> str:
    """5x² + 11x + 2, x − 4, 10 − x, −3x. No 1x, no + 0, no + (−2)."""
    p = sp.Poly(sp.expand(expr), var)
    terms = [(deg, sp.Rational(c)) for (deg,), c in p.terms() if c != 0]
    if not terms:
        return "0"
    if len(terms) == 2 and terms[0][0] == 1 and terms[0][1] < 0 and terms[1][1] > 0:
        terms = [terms[1], terms[0]]  # 10 − x reads better than −x + 10
    out = ""
    for index, (deg, coef) in enumerate(terms):
        size = abs(coef)
        if deg == 0:
            body = num(size)
        else:
            if size == 1:
                lead = ""
            elif size.q == 1:
                lead = num(size)
            else:
                lead = f"({num(size)})"
            body = f"{lead}{var}{SUPERSCRIPT.get(deg, '' if deg == 1 else f'^{deg}')}"
        if index == 0:
            out = (MINUS if coef < 0 else "") + body
        else:
            out += f" {MINUS if coef < 0 else '+'} {body}"
    return out


def binomial(a: int, b: int) -> str:
    """(ax + b) as a factor, written cleanly: (2x − 3), (x + 4)."""
    return f"({poly(a * X + b)})"


def root_factor(root: int) -> str:
    """The factor that is zero at `root`: x for 0, (x − 3) for 3, (x + 2) for −2."""
    return "x" if root == 0 else binomial(1, -root)


def pi_text(coef) -> str:
    """9π, π, π/3, 3π/2."""
    c = sp.Rational(coef)
    sign = MINUS if c < 0 else ""
    c = abs(c)
    top = "π" if c.p == 1 else f"{c.p}π"
    return sign + (top if c.q == 1 else f"{top}/{c.q}")


def pct(value) -> str:
    """A percent for display: 25%, 12.5%. Non-terminating values are not generated."""
    value = sp.Rational(value)
    if value.q == 1:
        return f"{num(value)}%"
    q = value.q
    while q % 2 == 0:
        q //= 2
    while q % 5 == 0:
        q //= 5
    if q != 1:
        raise AssertionError(f"percent {value} has no finite decimal")
    return format(sp.Float(value, 30), "f").rstrip("0").rstrip(".").replace("-", MINUS) + "%"


def plural(n: int, word: str) -> str:
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


# --------------------------------------------------------------------------
# Answer specs. The website's checker reads these; see site/src/lib/answer-check.ts.
# --------------------------------------------------------------------------


def c_num(value, *, percent: bool = False, simplest: bool = False, form: str = "") -> dict:
    spec: dict = {"kind": "number", "value": fmt(value)}
    if percent:
        spec["percent"] = True
    if simplest:
        spec["simplest"] = True
    if form:
        spec["form"] = form  # "decimal" or "fraction"
    return spec


def c_pi(coef) -> dict:
    return {"kind": "pi", "value": fmt(coef)}


def c_set(*values) -> dict:
    return {"kind": "set", "values": [fmt(v) for v in values]}


def c_pair(x, y) -> dict:
    return {"kind": "pair", "values": [fmt(x), fmt(y)]}


def c_ineq(op: str, bound) -> dict:
    return {"kind": "inequality", "op": op, "value": fmt(bound)}


def c_expr(expr, *, form: str = "simplified", var: str = "x") -> dict:
    return {"kind": "expression", "expr": str(sp.expand(expr)), "form": form, "var": var}


def c_radical(coef: int, rad: int) -> dict:
    return {"kind": "radical", "coef": coef, "rad": rad}


def item(en: str, uz: str, answer: str, sen: str, suz: str, check: dict) -> dict:
    return {
        "promptEn": en,
        "promptUz": uz,
        "answer": answer,
        "solutionEn": sen,
        "solutionUz": suz,
        "check": check,
    }


BAND = 10_000  # k = band * BAND + step, with band 0 easy, 1 medium, 2 SAT


def take(gen) -> list[dict]:
    """40 easy, 40 medium and 20 SAT items, all with different prompts.

    Each level is filled only from its own pool. A repeated prompt is skipped
    and replaced from the same pool, so it never pulls in the next level.
    """
    rows = []
    seen: set[str] = set()
    for band, size in enumerate((40, 40, 20)):
        found = step = 0
        while found < size:
            if step >= 2000:
                raise RuntimeError(f"level {band}: only {found} of {size} unique prompts")
            row = gen(band * BAND + step)
            step += 1
            if row["promptEn"] in seen:
                continue
            seen.add(row["promptEn"])
            rows.append(row)
            found += 1
    for index, row in enumerate(rows):
        row["id"] = f"{index + 1:03d}"
        row["level"] = level_of(index)
    return rows


# --------------------------------------------------------------------------
# Generators, one per lesson
# --------------------------------------------------------------------------


def g_fractions(k: int) -> dict:
    op = k % 4
    a, b = 1 + (k % 9), 2 + ((k // 2) % 8)
    c, d = 1 + ((k * 3) % 8), 2 + ((k * 5) % 7)
    left, right = sp.Rational(a, b), sp.Rational(c, d)
    if op == 0:
        value = left + right
        sign, word, suz = "+", "sum", "yig'indisi"
    elif op == 1:
        if left < right:
            left, right = right, left
            a, b, c, d = c, d, a, b
        value = left - right
        sign, word, suz = MINUS, "difference", "ayirmasi"
    elif op == 2:
        value = left * right
        sign, word, suz = "×", "product", "ko'paytmasi"
    else:
        value = left / right
        sign, word, suz = "÷", "quotient", "bo'linmasi"
    answer = num(value)
    return item(
        f"Find the {word} {a}/{b} {sign} {c}/{d} as a simplified fraction.",
        f"{a}/{b} {sign} {c}/{d} ning {suz}ni qisqartirilgan kasrda toping.",
        answer,
        f"Compute {a}/{b} {sign} {c}/{d}. The simplified value is {answer}.",
        f"{a}/{b} {sign} {c}/{d} ni hisoblang. Qisqartirilgan qiymat {answer}.",
        c_num(value, simplest=True, form="fraction"),
    )


def g_abs(k: int) -> dict:
    kind = k % 3
    if kind == 0:
        n = k + 1
        return item(
            f"Evaluate |{MINUS}{n}|.",
            f"|{MINUS}{n}| ning qiymatini toping.",
            str(n),
            f"The distance from {MINUS}{n} to 0 is {n}.",
            f"{MINUS}{n} dan 0 gacha masofa {n}.",
            c_num(n),
        )
    if kind == 1:
        a, b = (k % 12) + 1, ((k * 2) % 9) + 1
        return item(
            f"Evaluate |{a}| + |{MINUS}{b}|.",
            f"|{a}| + |{MINUS}{b}| ifodaning qiymatini toping.",
            str(a + b),
            f"{a} + {b} = {a + b}. Both bars are distances.",
            f"{a} + {b} = {a + b}. Ikkala modul ham masofa.",
            c_num(a + b),
        )
    left, right = -(k % 15), (k % 11) + 1
    dist = abs(right - left)
    return item(
        f"What is the distance on the number line between {num(left)} and {right}?",
        f"Son o'qida {num(left)} va {right} orasidagi masofa necha?",
        str(dist),
        f"|{right} {MINUS} {par(left)}| = {dist}.",
        f"|{right} {MINUS} {par(left)}| = {dist}.",
        c_num(dist),
    )


def g_order(k: int) -> dict:
    a = 2 + (k % 9)
    b = 2 + ((k * 3) % 8)
    c = 1 + (k % 6)
    d = 1 + ((k * 2) % 5)
    kind = k % 4
    if kind == 0:
        value = a + b * c
        expr = f"{a} + {b} × {c}"
    elif kind == 1:
        value = (a + b) * c
        expr = f"({a} + {b}) × {c}"
    elif kind == 2:
        value = a**2 + b**2
        expr = f"{a}² + {b}²"
    else:
        value = a * b - c * (d + 1)
        expr = f"{a} × {b} {MINUS} {c}({d} + 1)"
    return item(
        f"Evaluate {expr}.",
        f"{expr} ifodaning qiymatini toping.",
        num(value),
        f"Follow grouping, then powers, then multiplication. The value is {num(value)}.",
        f"Avval qavs, so'ng daraja, so'ng ko'paytirish. Qiymat {num(value)}.",
        c_num(value),
    )


def g_decimals(k: int) -> dict:
    kind = k % 3
    dens = (2, 4, 5, 8, 10, 16, 20, 25, 40, 50)
    if kind == 0:
        d = dens[k % len(dens)]
        n = 1 + ((k * 3 + k // 10) % (d - 1))
        value = sp.Rational(n, d)
        dec = format(sp.Float(value, 20), "f").rstrip("0").rstrip(".")
        if sp.Rational(dec) != value:
            raise AssertionError(f"{n}/{d} has no short decimal")
        return item(
            f"Write the fraction {n}/{d} as a decimal.",
            f"{n}/{d} kasrini o'nli kasr qilib yozing.",
            dec,
            f"Divide {n} by {d}. The decimal is {dec} (= {fmt(value)}).",
            f"{n} ni {d} ga bo'ling. O'nli kasr {dec} (= {fmt(value)}).",
            c_num(value, form="decimal"),
        )
    if kind == 1:
        hundredths = 1 + (k % 97)
        value = sp.Rational(hundredths, 100)
        text = f"0.{hundredths:02d}"
        return item(
            f"Write the decimal {text} as a simplified fraction.",
            f"{text} o'nli kasrini qisqartirilgan kasr qilib yozing.",
            fmt(value),
            f"{text} means {hundredths}/100, which simplifies to {fmt(value)}.",
            f"{text} degani {hundredths}/100, qisqartirilsa {fmt(value)}.",
            c_num(value, simplest=True, form="fraction"),
        )
    p = 1 + (k % 11)
    q = 2 + ((k * 2) % 9)
    r = 1 + ((k * 3) % 8)
    s = 2 + ((k * 5) % 9)
    value = sp.Rational(p, q) + sp.Rational(r, s)
    return item(
        f"Add {p}/{q} and {r}/{s}. Give a simplified fraction.",
        f"{p}/{q} va {r}/{s} ni qo'shing. Qisqartirilgan kasr yozing.",
        fmt(value),
        f"Use a common denominator. The sum is {fmt(value)}.",
        f"Umumiy maxrajga keltiring. Yig'indi {fmt(value)}.",
        c_num(value, simplest=True, form="fraction"),
    )


def g_percent(k: int) -> dict:
    """Percent of a number, percent of a whole, and conversions (change is lesson 1.5)."""
    kind = k % 10

    if kind == 0:
        p = 5 * (1 + ((k * 3) % 19))
        n = 4 * (5 + ((k * 7) % 45))
        value = sp.Rational(p, 100) * n
        return item(
            f"What is {p}% of {n}?",
            f"{n} ning {p} foizi necha?",
            num(value),
            f"Write {p}% as {p}/100. ({p}/100) × {n} = {num(value)}.",
            f"{p}% ni {p}/100 deb yozing. ({p}/100) × {n} = {num(value)}.",
            c_num(value),
        )

    if kind == 1:
        p = 5 * (1 + ((k * 2) % 18))
        whole = 20 * (1 + ((k * 5) % 20))
        part = int(sp.Rational(p, 100) * whole)
        return item(
            f"{part} is what percent of {whole}?",
            f"{part} soni {whole} ning necha foizi?",
            f"{p}%",
            f"The whole is after 'of': ({part}/{whole}) × 100 = {p}%.",
            f"Butun — 'of' dan keyin: ({part}/{whole}) × 100 = {p}%.",
            c_num(p, percent=True),
        )

    if kind == 2:
        dens = (2, 4, 5, 8, 10, 20, 25, 50)
        d = dens[k % len(dens)]
        n = 1 + ((k // len(dens)) % (d - 1 if d > 1 else 1))
        while sp.gcd(n, d) != 1 and n < d:
            n += 1
        if n >= d:
            n = 1
        value = sp.Rational(n, d) * 100
        return item(
            f"Write {n}/{d} as a percent.",
            f"{n}/{d} ni foizda yozing.",
            pct(value),
            f"A percent is the fraction times 100. ({n}/{d}) × 100 = {pct(value)}.",
            f"Foiz — kasrni 100 ga ko'paytirish. ({n}/{d}) × 100 = {pct(value)}.",
            c_num(value, percent=True),
        )

    if kind == 3:
        p = 5 * (1 + ((k * 4) % 19))
        value = sp.Rational(p, 100)
        return item(
            f"Write {p}% as a simplified fraction.",
            f"{p}% ni qisqartirilgan kasrda yozing.",
            fmt(value),
            f"{p}% = {p}/100 = {fmt(value)} after simplifying.",
            f"{p}% = {p}/100 = {fmt(value)} (qisqartirilgan).",
            c_num(value, simplest=True, form="fraction"),
        )

    if kind == 4:
        p = 5 * (2 + ((k * 3) % 16))
        whole = 10 * (2 + ((k * 11) % 28))
        part = sp.Rational(p, 100) * whole
        return item(
            f"{num(part)} is {p}% of what number?",
            f"{num(part)} qaysi sonning {p} foizi?",
            num(whole),
            f"Part = percent × whole, so whole = {num(part)} ÷ ({p}/100) = {num(whole)}.",
            f"Qism = foiz × butun, demak butun = {num(part)} ÷ ({p}/100) = {num(whole)}.",
            c_num(whole),
        )

    if kind == 5:
        price = 20 * (2 + ((k * 5) % 18))
        p = 5 * (2 + ((k * 2) % 15))
        off = sp.Rational(p, 100) * price
        return item(
            f"A ${price} item is discounted by {p}%. How many dollars are taken off?",
            f"{price} dollarlik mahsulotga {p}% chegirma. Necha dollar ayiriladi?",
            dec(off),
            f"The discount is {p}% of {price}: ({p}/100) × {price} = {dec(off)}.",
            f"Chegirma — {price} ning {p} foizi: ({p}/100) × {price} = {dec(off)}.",
            c_num(off),
        )

    if kind == 6:
        price = 25 * (2 + ((k * 7) % 16))
        p = 5 * (1 + ((k * 5) % 14))
        paid = price * sp.Rational(100 - p, 100)
        return item(
            f"A ${price} jacket is {p}% off. What is the sale price, in dollars?",
            f"{price} dollarlik kurtka {p}% chegirmada. Sotuv narxi necha dollar?",
            dec(paid),
            f"You pay {100 - p}% of the original: ({100 - p}/100) × {price} = {dec(paid)}.",
            f"To'lanadigan qism {100 - p}%: ({100 - p}/100) × {price} = {dec(paid)}.",
            c_num(paid),
        )

    if kind == 7:
        p = 100 + 5 * (1 + ((k * 3) % 20))
        n = 5 * (2 + ((k * 4) % 24))
        value = sp.Rational(p, 100) * n
        return item(
            f"What is {p}% of {n}?",
            f"{n} ning {p} foizi necha?",
            num(value),
            f"{p}% is more than one whole: ({p}/100) × {n} = {num(value)}.",
            f"{p}% birdan katta: ({p}/100) × {n} = {num(value)}.",
            c_num(value),
        )

    if kind == 8:
        p = 5 * (1 + ((k * 3) % 4))
        n = 20 * (2 + ((k * 5) % 18))
        value = sp.Rational(p, 100) * n
        return item(
            f"Sales tax is {p}%. How many dollars of tax are collected on a ${n} purchase?",
            f"Sotuv solig'i {p}%. {n} dollarlik xarid uchun necha dollar soliq olinadi?",
            num(value),
            f"{p}% of {n} is ({p}/100) × {n} = {num(value)}.",
            f"{n} ning {p} foizi ({p}/100) × {n} = {num(value)}.",
            c_num(value),
        )

    total = 20 * (3 + ((k * 3) % 15))
    p = 5 * (2 + ((k * 7) % 12))
    kept = total * sp.Rational(100 - p, 100)
    return item(
        f"A class has {total} students and {p}% are absent. How many students are present?",
        f"{total} o'quvchili sinfda {p}% yo'q. Nechta o'quvchi bor?",
        num(kept),
        f"Present is {100 - p}% of {total}: ({100 - p}/100) × {total} = {num(kept)}.",
        f"Bor o'quvchilar {total} ning {100 - p} foizi: ({100 - p}/100) × {total} = {num(kept)}.",
        c_num(kept),
    )


def g_change(k: int) -> dict:
    if k % 5 == 4:
        start = 20 * (1 + (k % 8))
        first = 10 * (1 + (k % 3))
        second = 10
        final = start * sp.Rational(100 + first, 100) * sp.Rational(100 - second, 100)
        return item(
            f"A price of {start} rises by {first}% and then falls by {second}%. What is the final price?",
            f"{start} narx {first}% ga oshadi, so'ng {second}% ga tushadi. Oxirgi narx necha?",
            dec(final),
            f"Multiply by {100 + first}/100 and then by {100 - second}/100. The result is {dec(final)}.",
            f"{100 + first}/100 ga, so'ng {100 - second}/100 ga ko'paytiring. Natija {dec(final)}.",
            c_num(final),
        )
    old = (20, 25, 40, 50, 80, 100, 125, 160, 200, 250, 400, 500)[k % 12]
    change = 5 * (1 + (k % 7)) * (1 + (k // 12) % 3)
    if k % 2 == 0:
        new = old + change
        word, suz = "increase", "oshdi"
    else:
        if change >= old:
            change = old // 2
        new = old - change
        word, suz = "decrease", "kamaydi"
    value = sp.Rational(change, old) * 100
    return item(
        f"A value goes from {old} to {new}. By what percent did it {word}?",
        f"Qiymat {old} dan {new} ga o'tdi. Necha foizga {suz}?",
        pct(value),
        f"The change is {change} and the original is {old}. ({change}/{old}) × 100 = {pct(value)}.",
        f"O'zgarish {change}, eski son {old}. ({change}/{old}) × 100 = {pct(value)}.",
        c_num(value, percent=True),
    )


def g_ratio(k: int) -> dict:
    a = 1 + (k % 15)
    b = a + 1 + ((k * 3) % 12)
    scale = 2 + ((k * 5) % 14)
    total = (a + b) * scale
    if k % 2 == 0:
        answer, which, qaysi = a * scale, "smaller", "kichik"
    else:
        answer, which, qaysi = b * scale, "larger", "katta"
    return item(
        f"Two parts are in the ratio {a}:{b} and total {total}. What is the {which} part?",
        f"Ikki qism {a}:{b} nisbatda va jami {total}. {qaysi.capitalize()} qism necha?",
        str(answer),
        f"There are {a + b} shares, so one share is {total}/{a + b} = {scale}. The {which} part is {answer}.",
        f"Jami {a + b} ulush, bitta ulush {total}/{a + b} = {scale}. {qaysi.capitalize()} qism {answer}.",
        c_num(answer),
    )


def g_prop(k: int) -> dict:
    if k % 4 == 3:
        workers = 2 + (k % 6)
        days = 4 + (k % 8)
        job = workers * days
        options = [d for d in range(2, job) if job % d == 0 and d != workers] or [job]
        more = options[(k // 4) % len(options)]
        answer = job // more
        return item(
            f"{workers} painters finish a job in {days} days. How many days do {more} painters need?",
            f"{workers} bo'yoqchi ishni {days} kunda tugatadi. {more} bo'yoqchiga necha kun kerak?",
            str(answer),
            f"The job is {workers} × {days} = {job} painter-days. {job}/{more} = {plural(answer, 'day')}.",
            f"Ish {workers} × {days} = {job} bo'yoqchi-kun. {job}/{more} = {answer} kun.",
            c_num(answer),
        )
    a, b = 1 + (k % 8), 2 + (k % 7)
    scale = 2 + (k % 6)
    left = a * scale
    x = b * scale
    return item(
        f"Solve {a}/{b} = {left}/x.",
        f"{a}/{b} = {left}/x tenglamasidan x ni toping.",
        str(x),
        f"The scale from {a} to {left} is {scale}, so x = {b} × {scale} = {x}.",
        f"{a} dan {left} gacha masshtab {scale}, demak x = {b} × {scale} = {x}.",
        c_num(x),
    )


def g_exp(k: int) -> dict:
    base = 2 + (k % 8)
    m = 1 + ((k // 8) % 5)
    n = 1 + ((k // 40) % 5)
    kind = k % 3
    if kind == 0:
        value = base ** (m + n)
        en = f"Evaluate {base}^{m} × {base}^{n}."
        uz = f"{base}^{m} × {base}^{n} ning qiymatini toping."
        sen = f"Same base: add the exponents. {base}^{m + n} = {value}."
        suz = f"Asos bir xil: ko'rsatkichlarni qo'shing. {base}^{m + n} = {value}."
        check = c_num(value)
    elif kind == 1:
        value = base ** (m * n)
        en = f"Evaluate ({base}^{m})^{n}."
        uz = f"({base}^{m})^{n} ning qiymatini toping."
        sen = f"Power of a power: multiply the exponents. {base}^{m * n} = {value}."
        suz = f"Darajaning darajasi: ko'rsatkichlarni ko'paytiring. {base}^{m * n} = {value}."
        check = c_num(value)
    else:
        value = sp.Rational(1, base**m)
        en = f"Write {base}^({MINUS}{m}) as a simplified fraction."
        uz = f"{base}^({MINUS}{m}) ni qisqartirilgan kasr qilib yozing."
        sen = f"A negative exponent means the reciprocal: 1/{base}^{m} = {fmt(value)}."
        suz = f"Manfiy daraja — teskari son: 1/{base}^{m} = {fmt(value)}."
        check = c_num(value, simplest=True, form="fraction")
    return item(en, uz, num(value), sen, suz, check)


SQUAREFREE = (2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 29, 30)
ROOT_COMPOSITES = sorted({s * s * f for s in range(2, 13) for f in SQUAREFREE if s * s * f <= 720})


def sqrt_parts(n: int) -> tuple[int, int]:
    """n = coef² × rad with rad squarefree."""
    coef, rad = 1, n
    i = 2
    while i * i <= rad:
        while rad % (i * i) == 0:
            rad //= i * i
            coef *= i
        i += 1
    return coef, rad


def radical_text(coef: int, rad: int) -> str:
    if rad == 1:
        return str(coef)
    return f"√{rad}" if coef == 1 else f"{coef}√{rad}"


def g_roots(k: int) -> dict:
    kind = k % 10
    if kind == 8:
        root = 2 + ((k // 10) % 19)
        n = root * root
    elif kind == 9:
        n = SQUAREFREE[(k // 10) % len(SQUAREFREE)]
    else:
        n = ROOT_COMPOSITES[((k // 10) * 8 + kind) % len(ROOT_COMPOSITES)]
    coef, rad = sqrt_parts(n)
    text = radical_text(coef, rad)
    if rad == 1:
        sen = f"{n} is a perfect square: √{n} = {text}."
        suz = f"{n} — to'la kvadrat: √{n} = {text}."
    elif coef == 1:
        sen = f"{n} has no square factor other than 1, so √{n} is already simplest."
        suz = f"{n} ning 1 dan boshqa kvadrat ko'paytuvchisi yo'q, √{n} allaqachon eng sodda."
    else:
        sen = f"{n} = {coef * coef} × {rad}, and √{coef * coef} = {coef}. So √{n} = {text}."
        suz = f"{n} = {coef * coef} × {rad}, √{coef * coef} = {coef}. Demak √{n} = {text}."
    return item(
        f"Simplify √{n}.",
        f"√{n} ni soddalashtiring.",
        text,
        sen,
        suz,
        c_radical(coef, rad),
    )


def g_sci(k: int) -> dict:
    if k % 2 == 0:
        tenths = 10 + ((k // 2) * 7) % 90  # 1.0 to 9.9
        exp = 2 + ((k // 30) % 5)
        coeff = sp.Rational(tenths, 10)
        coeff_text = fmt(coeff) if coeff.q == 1 else f"{tenths // 10}.{tenths % 10}"
        value = coeff * 10**exp
        return item(
            f"Write {coeff_text} × 10^{exp} as an ordinary number.",
            f"{coeff_text} × 10^{exp} ni oddiy son qilib yozing.",
            num(value),
            f"Move the decimal point {exp} places to the right. The number is {num(value)}.",
            f"O'nli nuqtani {exp} o'rin o'ngga suring. Son {num(value)}.",
            c_num(value),
        )
    hours = sp.Rational(1 + ((k // 2) % 40), 2)
    minutes = hours * 60
    hours_text = fmt(hours) if hours.q == 1 else f"{int(hours)}.5"
    return item(
        f"Convert {hours_text} hours to minutes.",
        f"{hours_text} soatni daqiqaga aylantiring.",
        num(minutes),
        f"One hour is 60 minutes. {hours_text} × 60 = {num(minutes)} minutes.",
        f"Bir soat 60 daqiqa. {hours_text} × 60 = {num(minutes)} daqiqa.",
        c_num(minutes),
    )


def g_expr(k: int) -> dict:
    a = 2 + (k % 7)
    b = 1 + ((k * 3) % 9)
    c = (k % 11) - 5
    if c == 0:
        c = 6
    value = sp.expand(a * (X + b) + c * X)
    tail = f"+ {c}x" if c > 0 else f"{MINUS} {abs(c)}x" if c != -1 else f"{MINUS} x"
    if c == 1:
        tail = "+ x"
    expr = f"{a}(x + {b}) {tail}"
    answer = poly(value)
    return item(
        f"Simplify {expr}.",
        f"{expr} ifodasini soddalashtiring.",
        answer,
        f"Distribute: {poly(a * X + a * b)} {tail}. Combine like terms: {answer}.",
        f"Qavsni oching: {poly(a * X + a * b)} {tail}. O'xshash hadlarni birlashtiring: {answer}.",
        c_expr(value),
    )


def g_linear(k: int) -> dict:
    a = 1 + (k % 9)
    x0 = (k % 13) - 4
    b = (k % 11) - 3
    if a == 1 and b == 0:
        b = 5
    right = a * x0 + b
    lhs = poly(a * X + b)
    steps_en, steps_uz = [], []
    if b > 0:
        steps_en.append(f"Subtract {b} from both sides: {poly(a * X)} = {num(right - b)}.")
        steps_uz.append(f"Ikki tomondan {b} ni ayiring: {poly(a * X)} = {num(right - b)}.")
    elif b < 0:
        steps_en.append(f"Add {-b} to both sides: {poly(a * X)} = {num(right - b)}.")
        steps_uz.append(f"Ikki tomonga {-b} ni qo'shing: {poly(a * X)} = {num(right - b)}.")
    if a != 1:
        steps_en.append(f"Divide by {a}: x = {num(x0)}.")
        steps_uz.append(f"{a} ga bo'ling: x = {num(x0)}.")
    return item(
        f"Solve {lhs} = {num(right)}.",
        f"{lhs} = {num(right)} tenglamasini yeching.",
        f"x = {num(x0)}",
        " ".join(steps_en),
        " ".join(steps_uz),
        c_num(x0),
    )


def g_frac_eq(k: int) -> dict:
    p = 1 + (k % 12)
    q = p + 1 + ((k // 12) % 8)
    mult = 1 + ((k // 96) % 8)
    product = p * mult
    x0 = mult * q
    return item(
        f"Solve ({p}/{q})x = {product}.",
        f"({p}/{q})x = {product} tenglamasini yeching.",
        f"x = {x0}",
        f"Multiply both sides by the reciprocal {q}/{p}. x = {product} × {q}/{p} = {x0}.",
        f"Ikki tomonni teskari kasr {q}/{p} ga ko'paytiring. x = {product} × {q}/{p} = {x0}.",
        c_num(x0),
    )


INEQ_SHOW = {"<": "<", ">": ">", "<=": "≤", ">=": "≥"}
INEQ_FLIP = {"<": ">", ">": "<", "<=": ">=", ">=": "<="}


def g_ineq(k: int) -> dict:
    kind = k % 5
    step = k // 5
    if kind in (0, 1):
        added = 1 + step % 25
        gap = 1 + (step // 3) % 20 - (8 if kind == 1 else 0)
        limit = added + gap
        op = "<" if kind == 0 else "<="
        en = f"Solve x + {added} {INEQ_SHOW[op]} {num(limit)}."
        sen = f"Subtract {added} from both sides. The sign stays."
        suz = f"Ikki tomondan {added} ni ayiring. Belgi o'zgarmaydi."
        bound = gap
    elif kind == 2:
        taken = 2 + step % 20
        rhs = (step % 13) - 4
        op = ">="
        en = f"Solve x {MINUS} {taken} {INEQ_SHOW[op]} {num(rhs)}."
        sen = f"Add {taken} to both sides. The sign stays."
        suz = f"Ikki tomonga {taken} ni qo'shing. Belgi o'zgarmaydi."
        bound = rhs + taken
    elif kind == 3:
        a = 2 + step % 7
        bound = sp.Rational((step % 15) - 5, 1) if step % 3 else sp.Rational(1 + step % 9, a)
        op = ">"
        en = f"Solve {a}x {INEQ_SHOW[op]} {num(a * bound)}."
        sen = f"Divide by the positive number {a}. The sign stays."
        suz = f"Musbat {a} ga bo'ling. Belgi o'zgarmaydi."
    else:
        a = 2 + step % 6
        bound = sp.Integer(1 + step % 30)
        start = ">" if step % 2 == 0 else "<="
        op = INEQ_FLIP[start]
        en = f"Solve {MINUS}{a}x {INEQ_SHOW[start]} {num(-a * bound)}."
        sen = f"Divide by {MINUS}{a}. Dividing by a negative number flips the sign."
        suz = f"{MINUS}{a} ga bo'ling. Manfiy songa bo'lganda belgi teskari bo'ladi."
        bound = sp.Integer(bound)
    answer = f"x {INEQ_SHOW[op]} {num(bound)}"
    uz = re.sub(r"^Solve (.+)\.$", r"\1 tengsizligini yeching.", en)
    return item(en, uz, answer, f"{sen} {answer}.", f"{suz} {answer}.", c_ineq(op, bound))


def g_words(k: int) -> dict:
    kind = k % 3
    if kind == 0:
        extra = 2 + ((k // 3) % 30)
        total = extra + 3 + ((k // 90) % 25)
        number = total - extra
        return item(
            f"A number increased by {extra} is {total}. What is the number?",
            f"Sonning ustiga {extra} qo'shilsa, {total} chiqadi. Son necha?",
            str(number),
            f"x + {extra} = {total}, so x = {number}.",
            f"x + {extra} = {total}, demak x = {number}.",
            c_num(number),
        )
    if kind == 1:
        fee = 2 + ((k // 3) % 15)
        rate = 2 + ((k // 45) % 10)
        count = 2 + ((k // 450) % 12) + (k // 3) % 7
        total = fee + rate * count
        return item(
            f"Tickets cost ${rate} each plus a ${fee} fee. The total is ${total}. How many tickets were bought?",
            f"Chipta {rate} dollardan, ustiga {fee} dollar xizmat haqi. Jami {total} dollar. Nechta chipta olingan?",
            str(count),
            f"{rate}n + {fee} = {total}, so {rate}n = {total - fee} and n = {count}.",
            f"{rate}n + {fee} = {total}, demak {rate}n = {total - fee} va n = {count}.",
            c_num(count),
        )
    gap = 1 + ((k // 3) % 20)
    number = 3 + ((k // 60) % 20)
    total = 3 * number - gap
    return item(
        f"Three times a number, decreased by {gap}, is {num(total)}. What is the number?",
        f"Sonning uch baravaridan {gap} ayirilsa, {num(total)} chiqadi. Son necha?",
        str(number),
        f"3x {MINUS} {gap} = {num(total)}, so 3x = {total + gap} and x = {number}.",
        f"3x {MINUS} {gap} = {num(total)}, demak 3x = {total + gap} va x = {number}.",
        c_num(number),
    )


def g_slope(k: int) -> dict:
    x1 = (k % 9) - 3
    y1 = (k % 7) - 2
    run = 1 + (k % 6)
    rise = (k % 11) - 5
    if rise == 0 and k % 2 == 0:
        rise = 2
    x2, y2 = x1 + run, y1 + rise
    slope = sp.Rational(rise, run)
    p1, p2 = f"({num(x1)}, {num(y1)})", f"({num(x2)}, {num(y2)})"
    reduced = "" if slope.q == run and abs(slope.p) == abs(rise) else f" = {num(slope)}"
    return item(
        f"What is the slope of the line through {p1} and {p2}?",
        f"{p1} va {p2} nuqtalardan o'tgan to'g'ri chiziqning burchak koeffitsienti necha?",
        num(slope),
        f"Rise = {num(y2)} {MINUS} {par(y1)} = {num(rise)}. Run = {num(x2)} {MINUS} {par(x1)} = {run}. Slope = {num(rise)}/{run}{reduced}.",
        f"Δy = {num(y2)} {MINUS} {par(y1)} = {num(rise)}. Δx = {num(x2)} {MINUS} {par(x1)} = {run}. Burchak koeffitsienti = {num(rise)}/{run}{reduced}.",
        c_num(slope),
    )


def g_system(k: int) -> dict:
    x0 = (k % 20) - 8
    y0 = ((k // 20) % 15) - 6
    s = x0 + y0
    t = x0 - y0
    answer = f"x = {num(x0)}, y = {num(y0)}"
    return item(
        f"Solve the system x + y = {num(s)} and x {MINUS} y = {num(t)}.",
        f"x + y = {num(s)} va x {MINUS} y = {num(t)} sistemasini yeching.",
        answer,
        f"Add the equations: 2x = {num(s + t)}, so x = {num(x0)}. Then y = {num(s)} {MINUS} {par(x0)} = {num(y0)}.",
        f"Tenglamalarni qo'shing: 2x = {num(s + t)}, demak x = {num(x0)}. So'ng y = {num(s)} {MINUS} {par(x0)} = {num(y0)}.",
        c_pair(x0, y0),
    )


def g_func(k: int) -> dict:
    a = 1 + (k % 8)
    b = (k % 13) - 5
    n = (k % 10) - 2
    value = a * n + b
    rule = poly(a * X + b)
    plug = (num(n) if a == 1 else f"{a} × {par(n)}") + (f" + {b}" if b > 0 else f" {MINUS} {-b}" if b < 0 else "")
    return item(
        f"If f(x) = {rule}, what is f({num(n)})?",
        f"Agar f(x) = {rule} bo'lsa, f({num(n)}) necha?",
        num(value),
        f"Put {num(n)} in for x: {plug} = {num(value)}.",
        f"x o'rniga {num(n)} ni qo'ying: {plug} = {num(value)}.",
        c_num(value),
    )


def g_poly(k: int) -> dict:
    a = 1 + (k % 5)
    b = (k % 9) - 3
    c = 1 + ((k * 2) % 4)
    d = (k % 7) - 2
    if b == 0:
        b = 4
    if d == 0:
        d = -3
    value = sp.expand((a * X + b) * (c * X + d))
    answer = poly(value)
    first, outer, inner, last = a * c, a * d, b * c, b * d
    return item(
        f"Expand {binomial(a, b)}{binomial(c, d)}.",
        f"{binomial(a, b)}{binomial(c, d)} ifodasini qavssiz yozing.",
        answer,
        f"Each term meets each term: {poly(first * X**2)}, {poly(outer * X)}, {poly(inner * X)}, {num(last)}. Combine: {answer}.",
        f"Har bir had har bir had bilan ko'paytiriladi: {poly(first * X**2)}, {poly(outer * X)}, {poly(inner * X)}, {num(last)}. Birlashtiring: {answer}.",
        c_expr(value),
    )


def g_factor(k: int) -> dict:
    kind = k % 3
    r = 1 + ((k // 3) % 12)
    s = r + 1 + ((k // 36) % 8)
    if kind == 0:
        roots = (-r, -s)  # (x + r)(x + s)
    elif kind == 1:
        roots = (r, s)  # (x − r)(x − s)
    else:
        roots = (-s, r)  # (x + s)(x − r)
    value = sp.expand((X - roots[0]) * (X - roots[1]))
    factors = f"{binomial(1, -roots[0])}{binomial(1, -roots[1])}"
    product, total = roots[0] * roots[1], -(roots[0] + roots[1])
    return item(
        f"Factor {poly(value)}.",
        f"{poly(value)} ni ko'paytuvchilarga ajrating.",
        factors,
        f"Find two numbers that multiply to {num(product)} and add to {num(total)}: {num(-roots[0])} and {num(-roots[1])}.",
        f"Ko'paytmasi {num(product)}, yig'indisi {num(total)} bo'lgan ikki son: {num(-roots[0])} va {num(-roots[1])}.",
        c_expr(value, form="factored"),
    )


def g_quad(k: int) -> dict:
    r = (k % 25) - 10
    s = r + 1 + ((k // 25) % 12)
    value = sp.expand((X - r) * (X - s))
    answer = f"x = {num(r)} or x = {num(s)}"
    return item(
        f"Solve {poly(value)} = 0.",
        f"{poly(value)} = 0 tenglamasini yeching.",
        answer,
        f"Factor: {root_factor(r)}{root_factor(s)} = 0. A product is zero when a factor is zero: {answer}.",
        f"Ajrating: {root_factor(r)}{root_factor(s)} = 0. Ko'paytma nol bo'lishi uchun ko'paytuvchi nol bo'ladi: x = {num(r)} yoki x = {num(s)}.",
        c_set(r, s),
    )


def g_vertex(k: int) -> dict:
    h = (k % 11) - 5
    m = 1 + (k % 8)
    sign = 1 if k % 2 == 0 else -1
    top = 3 + (k % 6) + (k // 48)
    name, uz = ("minimum", "eng kichik") if sign == 1 else ("maximum", "eng katta")
    lead = "" if m == 1 else str(m)
    if sign == -1:
        lead = MINUS + lead
    square = "x²" if h == 0 else f"{binomial(1, -h)}²"
    rule = f"{lead}{square} + {top}"
    word, word_uz = ("positive", "musbat") if sign == 1 else ("negative", "manfiy")
    return item(
        f"What is the {name} value of y = {rule}?",
        f"y = {rule} ning {uz} qiymati necha?",
        str(top),
        f"The squared part is 0 at x = {num(h)}. With a {word} leading coefficient that is the {name}, so the value is {top}.",
        f"Kvadrat qism x = {num(h)} da 0 bo'ladi. Yetakchi koeffitsient {word_uz}, demak bu {uz} qiymat: {top}.",
        c_num(top),
    )


def g_equiv(k: int) -> dict:
    a = 2 + (k % 6)
    b = 1 + (k % 8)
    c = 1 + ((k // 6) % 5)
    value = sp.expand(a * (X + b) - c * X)
    tail = f"{MINUS} x" if c == 1 else f"{MINUS} {c}x"
    expr = f"{a}(x + {b}) {tail}"
    answer = poly(value)
    return item(
        f"Write an expression equivalent to {expr} with no parentheses.",
        f"{expr} ga teng kuchli ifodani qavssiz yozing.",
        answer,
        f"Distribute and combine like terms: {poly(a * X + a * b)} {tail} = {answer}.",
        f"Qavsni oching va o'xshash hadlarni birlashtiring: {poly(a * X + a * b)} {tail} = {answer}.",
        c_expr(value),
    )


def g_rational(k: int) -> dict:
    p = 2 + (k % 40)
    q = 1 + ((k // 40) % 15)
    if math.gcd(p, q) != 1 and k % 2 == 0:
        q += 1
    x0 = sp.Rational(p, q)
    return item(
        f"Solve {p}/x = {q}.",
        f"{p}/x = {q} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Multiply both sides by x, then divide by {q}: x = {p}/{q} = {num(x0)}. Zero is excluded and is not the answer.",
        f"Ikki tomonni x ga ko'paytiring, so'ng {q} ga bo'ling: x = {p}/{q} = {num(x0)}. Nol istisno va javob emas.",
        c_num(x0),
    )


def g_radical(k: int) -> dict:
    root = 2 + (k % 25)
    added = (k // 25) % 30
    x0 = root**2 - added
    if x0 < 0:
        added = 0
        x0 = root**2
    inside = "x" if added == 0 else f"(x + {added})"
    square_line = f"x = {root**2}" if added == 0 else f"x + {added} = {root**2}, so x = {x0}"
    square_line_uz = f"x = {root**2}" if added == 0 else f"x + {added} = {root**2}, demak x = {x0}"
    return item(
        f"Solve √{inside} = {root}.",
        f"√{inside} = {root} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Square both sides: {square_line}. Check: the root is {root}, which is not negative, so it stands.",
        f"Ikki tomonni kvadratga ko'taring: {square_line_uz}. Tekshiruv: ildiz {root}, manfiy emas, javob o'tadi.",
        c_num(x0),
    )


def g_exp_growth(k: int) -> dict:
    start = 4 * (1 + (k % 30))
    times = 1 + ((k // 30) % 6)
    value = start * (2**times)
    how = {1: "once", 2: "twice"}.get(times, f"{times} times")
    return item(
        f"A quantity starts at {start} and doubles {how}. What is the result?",
        f"Miqdor {start} dan boshlanadi va {times} marta ikki baravar bo'ladi. Natija necha?",
        str(value),
        f"Doubling {how} multiplies by 2^{times}: {start} × 2^{times} = {value}.",
        f"{times} marta ikki baravar — 2^{times} ga ko'paytirish: {start} × 2^{times} = {value}.",
        c_num(value),
    )


def g_context_ratio(k: int) -> dict:
    red = 1 + (k % 10)
    blue = 1 + ((k // 10) % 10)
    scale = 1 + ((k // 100) % 8) + (k % 3)
    total = (red + blue) * scale
    answer = red * scale
    return item(
        f"Red and blue paint are mixed in the ratio {red}:{blue}. How many liters of red are in {total} liters of mixture?",
        f"Qizil va ko'k bo'yoq {red}:{blue} nisbatda aralashtiriladi. {total} litr aralashmada necha litr qizil bor?",
        str(answer),
        f"Red is {red}/{red + blue} of the mixture: ({red}/{red + blue}) × {total} = {answer} liters.",
        f"Qizil aralashmaning {red}/{red + blue} qismi: ({red}/{red + blue}) × {total} = {answer} litr.",
        c_num(answer),
    )


def g_table(k: int) -> dict:
    slope = 1 + (k % 7)
    intercept = (k % 10) - 3
    x0 = 3 + (k % 8)
    y0 = slope * x0 + intercept
    rule = poly(slope * X + intercept)
    plug = (str(x0) if slope == 1 else f"{slope} × {x0}") + (f" + {intercept}" if intercept > 0 else f" {MINUS} {-intercept}" if intercept < 0 else "")
    return item(
        f"The rule y = {rule} fits a table of values. What is y when x = {x0}?",
        f"y = {rule} qoidasi qiymatlar jadvaliga mos. x = {x0} bo'lganda y necha?",
        num(y0),
        f"Substitute: {plug} = {num(y0)}.",
        f"O'rniga qo'ying: {plug} = {num(y0)}.",
        c_num(y0),
    )


def g_stats(k: int) -> dict:
    a = 1 + (k % 40)
    b = a + 1 + ((k // 40) % 12)
    c = b + 1 + ((k // 480) % 8) + (k % 5)
    kind = k % 3
    if kind == 0:
        mean = sp.Rational(a + b + c, 3)
        return item(
            f"What is the mean of {a}, {b}, and {c}?",
            f"{a}, {b} va {c} ning o'rta arifmetigi necha?",
            num(mean),
            f"The sum is {a + b + c}. Divide by 3 to get {num(mean)}.",
            f"Yig'indi {a + b + c}. 3 ga bo'ling: {num(mean)}.",
            c_num(mean),
        )
    if kind == 1:
        return item(
            f"What is the median of {c}, {a}, and {b}?",
            f"{c}, {a} va {b} sonlarining medianasi necha?",
            str(b),
            f"Sorted, the list is {a}, {b}, {c}. The middle value is {b}.",
            f"Tartiblanganda {a}, {b}, {c}. O'rtadagi qiymat {b}.",
            c_num(b),
        )
    return item(
        f"What is the range of {a}, {c}, and {b}?",
        f"{a}, {c} va {b} sonlarining qamrovi necha?",
        str(c - a),
        f"Largest minus smallest: {c} {MINUS} {a} = {c - a}.",
        f"Eng katta minus eng kichik: {c} {MINUS} {a} = {c - a}.",
        c_num(c - a),
    )


def g_fit(k: int) -> dict:
    slope = (k % 9) - 3
    if slope == 0:
        slope = 2
    intercept = k % 8
    x0 = 1 + (k % 10)
    pred = slope * x0 + intercept
    actual = pred + ((k % 5) - 2)
    residual = actual - pred
    if k % 2 == 0:
        rule = poly(slope * X + intercept)
        plug = f"{slope} × {x0}".replace("-", MINUS) + (f" + {intercept}" if intercept else "")
        return item(
            f"A line of best fit is y = {rule}. What does it predict at x = {x0}?",
            f"Eng mos chiziq y = {rule}. x = {x0} dagi bashorat necha?",
            num(pred),
            f"Substitute: {plug} = {num(pred)}.",
            f"O'rniga qo'ying: {plug} = {num(pred)}.",
            c_num(pred),
        )
    return item(
        f"A model predicts {num(pred)}, and the actual value is {num(actual)}. What is the residual?",
        f"Model {num(pred)} ni bashorat qiladi, haqiqiy qiymat {num(actual)}. Qoldiq necha?",
        num(residual),
        f"Residual = actual {MINUS} predicted = {num(actual)} {MINUS} {par(pred)} = {num(residual)}.",
        f"Qoldiq = haqiqiy {MINUS} bashorat = {num(actual)} {MINUS} {par(pred)} = {num(residual)}.",
        c_num(residual),
    )


def g_prob(k: int) -> dict:
    red = 1 + (k % 15)
    blue = 1 + ((k // 15) % 12)
    green = 1 + ((k // 180) % 10) + (k % 4)
    total = red + blue + green
    which = k % 3
    count = (red, blue, green)[which]
    name = ("red", "blue", "green")[which]
    uz = ("qizil", "ko'k", "yashil")[which]
    value = sp.Rational(count, total)
    return item(
        f"A bag has {red} red, {blue} blue, and {green} green marbles. One marble is drawn at random. What is the probability that it is {name}?",
        f"Qopda {red} qizil, {blue} ko'k va {green} yashil shar bor. Tasodifan bitta olinadi. Uning {uz} bo'lish ehtimoli necha?",
        num(value),
        f"{count} favorable outcomes out of {total}. The probability is {count}/{total} = {num(value)}.",
        f"{total} ta holatdan {count} tasi qulay. Ehtimollik {count}/{total} = {num(value)}.",
        c_num(value),
    )


def g_margin(k: int) -> dict:
    estimate = 20 + (k % 60)
    margin = 1 + (k % 8)
    if k % 2 == 0:
        answer, edge, chekka, op = estimate - margin, "lower", "Quyi", MINUS
    else:
        answer, edge, chekka, op = estimate + margin, "upper", "Yuqori", "+"
    return item(
        f"A survey estimate is {estimate}% with a margin of error of {plural(margin, 'percentage point')}. What is the {edge} end of the interval, in percent?",
        f"So'rovnoma bahosi {estimate}%, xato chegarasi {margin} foiz punkti. Oraliqning {chekka.lower()} chegarasi necha foiz?",
        f"{answer}%",
        f"{estimate} {op} {margin} = {answer}. The interval runs from {estimate - margin}% to {estimate + margin}%.",
        f"{estimate} {op} {margin} = {answer}. Oraliq {estimate - margin}% dan {estimate + margin}% gacha.",
        c_num(answer, percent=True),
    )


def g_angles(k: int) -> dict:
    kind = k % 3
    if kind == 0:
        given = 15 + (k % 140)
        other = 180 - given
        return item(
            f"Two adjacent angles form a straight line. One measures {given}°. What is the other, in degrees?",
            f"Ikki qo'shni burchak to'g'ri chiziq hosil qiladi. Biri {given}°. Ikkinchisi necha gradus?",
            f"{other}°",
            f"Angles on a straight line add to 180°: 180 {MINUS} {given} = {other}.",
            f"To'g'ri chiziqdagi burchaklar yig'indisi 180°: 180 {MINUS} {given} = {other}.",
            c_num(other),
        )
    if kind == 1:
        given = 10 + (k % 70)
        other = 90 - given
        return item(
            f"What is the complement of a {given}° angle, in degrees?",
            f"{given}° li burchakning to'ldiruvchisi necha gradus?",
            f"{other}°",
            f"Complementary angles add to 90°: 90 {MINUS} {given} = {other}.",
            f"To'ldiruvchi burchaklar yig'indisi 90°: 90 {MINUS} {given} = {other}.",
            c_num(other),
        )
    a = 20 + (k % 50) + ((k // 50) % 3) * 50
    return item(
        f"Two lines cross and one angle is {a}°. What is the vertical angle, in degrees?",
        f"Ikki chiziq kesishadi va bitta burchak {a}°. Vertikal burchak necha gradus?",
        f"{a}°",
        f"Vertical angles are equal, so the angle is {a}°.",
        f"Vertikal burchaklar teng, demak burchak {a}°.",
        c_num(a),
    )


def g_similar(k: int) -> dict:
    factor = 2 + (k % 12)
    side = 2 + ((k // 12) % 30)
    return item(
        f"Triangle B is similar to triangle A with scale factor {factor}. A side of triangle A is {side}. What is the corresponding side of triangle B?",
        f"B uchburchak A ga o'xshash, masshtab {factor}. A ning bir tomoni {side}. B dagi mos tomon necha?",
        str(side * factor),
        f"Corresponding sides scale by {factor}: {side} × {factor} = {side * factor}.",
        f"Mos tomonlar {factor} marta kattalashadi: {side} × {factor} = {side * factor}.",
        c_num(side * factor),
    )


def g_pythag(k: int) -> dict:
    triples = [(3, 4, 5), (5, 12, 13), (6, 8, 10), (7, 24, 25), (8, 15, 17), (9, 12, 15), (9, 40, 41), (20, 21, 29), (12, 16, 20), (12, 35, 37), (11, 60, 61), (28, 45, 53)]
    a, b, c = triples[k % len(triples)]
    scale = 1 + ((k // len(triples)) % 12)
    a, b, c = a * scale, b * scale, c * scale
    if k % 2 == 0:
        return item(
            f"A right triangle has legs {a} and {b}. What is the hypotenuse?",
            f"To'g'ri burchakli uchburchakning katetlari {a} va {b}. Gipotenuza necha?",
            str(c),
            f"{a}² + {b}² = {a * a + b * b} = {c}², so the hypotenuse is {c}.",
            f"{a}² + {b}² = {a * a + b * b} = {c}², demak gipotenuza {c}.",
            c_num(c),
        )
    return item(
        f"A right triangle has hypotenuse {c} and one leg {a}. What is the other leg?",
        f"To'g'ri burchakli uchburchakning gipotenuzasi {c}, bitta kateti {a}. Ikkinchi katet necha?",
        str(b),
        f"Subtract the squares: √({c}² {MINUS} {a}²) = √{c * c - a * a} = {b}.",
        f"Kvadratlarni ayiring: √({c}² {MINUS} {a}²) = √{c * c - a * a} = {b}.",
        c_num(b),
    )


def g_trig(k: int) -> dict:
    triples = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (9, 40, 41), (20, 21, 29), (12, 35, 37), (9, 12, 15), (28, 45, 53)]
    scale = 1 + ((k // (len(triples) * 3)) % 5)
    a, b, c = triples[k % len(triples)]
    a, b, c = a * scale, b * scale, c * scale
    which = (k // len(triples)) % 3
    if which == 0:
        fn, rule, rule_uz, value = "sin", "opposite/hypotenuse", "qarama-qarshi/gipotenuza", sp.Rational(a, c)
        parts = f"{a}/{c}"
    elif which == 1:
        fn, rule, rule_uz, value = "cos", "adjacent/hypotenuse", "yondosh/gipotenuza", sp.Rational(b, c)
        parts = f"{b}/{c}"
    else:
        fn, rule, rule_uz, value = "tan", "opposite/adjacent", "qarama-qarshi/yondosh", sp.Rational(a, b)
        parts = f"{a}/{b}"
    return item(
        f"In a right triangle, the side opposite angle A is {a}, the side adjacent to angle A is {b}, and the hypotenuse is {c}. What is {fn} A?",
        f"To'g'ri burchakli uchburchakda A burchak qarshisidagi tomon {a}, A ga yondosh tomon {b}, gipotenuza {c}. {fn} A necha?",
        num(value),
        f"{fn} = {rule} = {parts}{'' if parts == num(value) else ' = ' + num(value)}.",
        f"{fn} = {rule_uz} = {parts}{'' if parts == num(value) else ' = ' + num(value)}.",
        c_num(value),
    )


IN_TERMS_OF_PI = ("Give the answer in terms of π.", "Javobni π orqali yozing.")


def g_area(k: int) -> dict:
    kind = k % 4
    if kind == 0:
        base, height = 2 + ((k // 4) % 30), 2 + ((k // 120) % 20) + (k // 4) % 5
        value = sp.Rational(base * height, 2)
        return item(f"A triangle has base {base} and height {height}. What is its area?", f"Uchburchakning asosi {base}, balandligi {height}. Yuzi necha?", num(value), f"(1/2) × {base} × {height} = {num(value)}.", f"(1/2) × {base} × {height} = {num(value)}.", c_num(value))
    if kind == 1:
        length, width = 2 + ((k // 4) % 28), 2 + ((k // 112) % 16) + (k // 4) % 6
        return item(f"A rectangle is {length} by {width}. What is its area?", f"To'g'ri to'rtburchakning tomonlari {length} va {width}. Yuzi necha?", str(length * width), f"{length} × {width} = {length * width}.", f"{length} × {width} = {length * width}.", c_num(length * width))
    if kind == 2:
        r = 1 + ((k // 4) % 24)
        en, uz = IN_TERMS_OF_PI
        return item(f"A circle has radius {r}. What is its area? {en}", f"Doiraning radiusi {r}. Yuzi necha? {uz}", pi_text(r * r), f"Area = πr² = π × {r}² = {pi_text(r * r)}.", f"Yuza = πr² = π × {r}² = {pi_text(r * r)}.", c_pi(r * r))
    b1, b2, h = 2 + ((k // 4) % 16), 4 + ((k // 64) % 18) + (k // 4) % 3, 2 + ((k // 400) % 10) + (k // 8) % 4
    value = sp.Rational(b1 + b2, 2) * h
    return item(f"A trapezoid has bases {b1} and {b2} and height {h}. What is its area?", f"Trapetsiyaning asoslari {b1} va {b2}, balandligi {h}. Yuzi necha?", num(value), f"Average the bases, then multiply by the height: (({b1} + {b2})/2) × {h} = {num(value)}.", f"Asoslarning o'rtachasini balandlikka ko'paytiring: (({b1} + {b2})/2) × {h} = {num(value)}.", c_num(value))


def g_volume(k: int) -> dict:
    kind = k % 4
    en, uz = IN_TERMS_OF_PI
    if kind == 0:
        a, b, c = 2 + ((k // 4) % 12), 2 + ((k // 48) % 10) + (k // 4) % 3, 2 + ((k // 480) % 8) + (k // 8) % 4
        return item(f"A box is {a} by {b} by {c}. What is its volume?", f"Quti o'lchamlari {a}, {b} va {c}. Hajmi necha?", str(a * b * c), f"{a} × {b} × {c} = {a * b * c}.", f"{a} × {b} × {c} = {a * b * c}.", c_num(a * b * c))
    r = 1 + ((k // 4) % 16)
    h = 2 + ((k // 64) % 14) + (k // 4) % 5
    if kind == 1:
        return item(f"A cylinder has radius {r} and height {h}. What is its volume? {en}", f"Silindrning radiusi {r}, balandligi {h}. Hajmi necha? {uz}", pi_text(r * r * h), f"V = πr²h = π × {r}² × {h} = {pi_text(r * r * h)}.", f"V = πr²h = π × {r}² × {h} = {pi_text(r * r * h)}.", c_pi(r * r * h))
    if kind == 2:
        volume = sp.Rational(r * r * h, 3)
        return item(f"A cone has radius {r} and height {h}. What is its volume? {en}", f"Konusning radiusi {r}, balandligi {h}. Hajmi necha? {uz}", pi_text(volume), f"V = (1/3)πr²h = (1/3) × π × {r}² × {h} = {pi_text(volume)}.", f"V = (1/3)πr²h = (1/3) × π × {r}² × {h} = {pi_text(volume)}.", c_pi(volume))
    sphere = sp.Rational(4, 3) * (r**3)
    return item(f"A sphere has radius {r}. What is its volume? {en}", f"Sharning radiusi {r}. Hajmi necha? {uz}", pi_text(sphere), f"V = (4/3)πr³ = (4/3) × π × {r}³ = {pi_text(sphere)}.", f"V = (4/3)πr³ = (4/3) × π × {r}³ = {pi_text(sphere)}.", c_pi(sphere))


def g_circle(k: int) -> dict:
    r = 2 + ((k // 3) % 20)
    angles = [30, 36, 40, 45, 60, 72, 90, 120, 180]
    angle = angles[(k // 3 + k // 60) % len(angles)]
    kind = k % 3
    en, uz = IN_TERMS_OF_PI
    if kind == 0:
        arc = sp.Rational(angle, 360) * 2 * r
        return item(f"A circle has radius {r}. What is the length of a {angle}° arc? {en}", f"Aylananing radiusi {r}. {angle}° li yoyning uzunligi necha? {uz}", pi_text(arc), f"Arc = ({angle}/360) × 2π × {r} = {pi_text(arc)}.", f"Yoy = ({angle}/360) × 2π × {r} = {pi_text(arc)}.", c_pi(arc))
    if kind == 1:
        area = sp.Rational(angle, 360) * (r * r)
        return item(f"A sector has radius {r} and central angle {angle}°. What is its area? {en}", f"Sektorning radiusi {r}, markaziy burchagi {angle}°. Yuzi necha? {uz}", pi_text(area), f"Sector = ({angle}/360) × π × {r}² = {pi_text(area)}.", f"Sektor = ({angle}/360) × π × {r}² = {pi_text(area)}.", c_pi(area))
    radius = 2 + (k // 3) % 13
    h, v = (k % 7) - 3, ((k // 7) % 9) - 4
    equation = f"{'x²' if h == 0 else binomial(1, -h) + '²'} + {'y²' if v == 0 else '(' + poly(Y - v, Y) + ')²'} = {radius * radius}"
    return item(
        f"What is the radius of the circle {equation}?",
        f"{equation} aylananing radiusi necha?",
        str(radius),
        f"The right side is r² = {radius * radius}, so r = {radius}. The center ({num(h)}, {num(v)}) was not asked for.",
        f"O'ng tomon r² = {radius * radius}, demak r = {radius}. Markaz ({num(h)}, {num(v)}) so'ralmagan.",
        c_num(radius),
    )


def g_timing(k: int) -> dict:
    kind = k % 4
    if kind == 0:
        modules = 2
        each = 8 + ((k // 4) % 30)
        return item(f"A test has {modules} modules of {each} questions each. How many questions is that?", f"Sinovda {modules} modul, har birida {each} savol. Jami nechta savol?", str(modules * each), f"{modules} × {each} = {modules * each}.", f"{modules} × {each} = {modules * each}.", c_num(modules * each))
    if kind == 1:
        minutes = 5 + ((k // 4) % 40)
        return item(f"How many seconds are in {minutes} minutes?", f"{minutes} daqiqada necha soniya bor?", str(minutes * 60), f"{minutes} × 60 = {minutes * 60}.", f"{minutes} × 60 = {minutes * 60}.", c_num(minutes * 60))
    if kind == 2:
        left_min = 4 + ((k // 4) % 40)
        left_q = 2 + ((k // 160) % 15) + (k // 8) % 5
        value = sp.Rational(left_min, left_q)
        return item(f"{left_min} minutes remain for {left_q} questions. How many minutes is that per question?", f"{left_q} savolga {left_min} daqiqa qoldi. Bitta savolga necha daqiqa to'g'ri keladi?", num(value), f"{left_min}/{left_q} = {num(value)} minutes per question.", f"{left_min}/{left_q} = {num(value)} daqiqa bir savolga.", c_num(value))
    answered = (k // 4) % 23
    return item(f"A 22-question module has {answered} answers filled in. How many are still blank?", f"22 savollik modulda {answered} ta javob yozilgan. Nechtasi hali bo'sh?", str(22 - answered), f"22 {MINUS} {answered} = {22 - answered}. Every blank is a lost chance: guess before time ends.", f"22 {MINUS} {answered} = {22 - answered}. Har bir bo'sh joy — yo'qotilgan imkoniyat: vaqt tugamasdan taxmin qiling.", c_num(22 - answered))


def g_stems(k: int) -> dict:
    kind = k % 3
    if kind == 0:
        a = 2 + ((k // 3) % 20)
        x0 = 2 + ((k // 60) % 12)
        product = a * x0
        return item(f"If {a}x = {product}, what is the value of x?", f"Agar {a}x = {product} bo'lsa, x ning qiymati necha?", str(x0), f"'The value of x' asks for x itself. Divide by {a}: x = {x0}.", f"'The value of x' — x ning o'zi. {a} ga bo'ling: x = {x0}.", c_num(x0))
    if kind == 1:
        c = 1 + ((k // 3) % 25)
        if (k // 3) % 2 == 0:
            expr = Y - c
            return item(f"If x + {c} = y, what is x in terms of y?", f"Agar x + {c} = y bo'lsa, x ni y orqali ifodalang.", poly(expr, Y), f"'In terms of y' means the answer keeps y. Subtract {c}: x = {poly(expr, Y)}.", f"'In terms of y' — javobda y qoladi. {c} ni ayiring: x = {poly(expr, Y)}.", c_expr(expr, var="y"))
        expr = Y + c
        return item(f"If x {MINUS} {c} = y, what is x in terms of y?", f"Agar x {MINUS} {c} = y bo'lsa, x ni y orqali ifodalang.", poly(expr, Y), f"'In terms of y' means the answer keeps y. Add {c}: x = {poly(expr, Y)}.", f"'In terms of y' — javobda y qoladi. {c} ni qo'shing: x = {poly(expr, Y)}.", c_expr(expr, var="y"))
    add = 1 + ((k // 3) % 25)
    right = add + 1 + ((k // 75) % 20) + (k // 3) % 4
    return item(f"What value of x satisfies x + {add} = {right}?", f"Qaysi x qiymati x + {add} = {right} ni qanoatlantiradi?", str(right - add), f"'Satisfies' means the equation comes out true. x = {right} {MINUS} {add} = {right - add}.", f"'Satisfies' — tenglik rost chiqadi. x = {right} {MINUS} {add} = {right - add}.", c_num(right - add))


def g_hand(k: int) -> dict:
    p = 5 * (1 + ((k // 2) % 18))
    n = 4 * (3 + ((k // 40) % 25) + k % 3)
    value = sp.Rational(p, 100) * n
    return item(
        f"What is {p}% of {n}? Work it as a fraction before you touch a calculator.",
        f"{n} ning {p} foizi necha? Kalkulyatordan oldin kasr bilan hisoblang.",
        num(value),
        f"({p}/100) × {n} = {num(value)}.",
        f"({p}/100) × {n} = {num(value)}.",
        c_num(value),
    )


def g_traps(k: int) -> dict:
    kind = k % 3
    if kind == 0:
        p = 5 * (1 + ((k // 3) % 16))
        n = 10 * (2 + ((k // 48) % 16))
        value = sp.Rational(p, 100) * n
        return item(f"To find {p}% of {n}, a student divides {n} by {p}. What is the correct value of {p}% of {n}?", f"{n} ning {p} foizini topish uchun o'quvchi {n} ni {p} ga bo'ladi. {n} ning {p} foizi aslida necha?", num(value), f"Percent multiplies: ({p}/100) × {n} = {num(value)}.", f"Foiz ko'paytiradi: ({p}/100) × {n} = {num(value)}.", c_num(value))
    if kind == 1:
        old = (20, 25, 40, 50, 80, 100, 125, 160, 200, 250)[(k // 3) % 10]
        new = old + 5 * (1 + ((k // 30) % 12) + (k // 3) % 3)
        value = sp.Rational(new - old, old) * 100
        return item(f"A value goes from {old} to {new}. A student divides the change by {new}. What is the correct percent increase?", f"Qiymat {old} dan {new} ga o'tadi. O'quvchi o'zgarishni {new} ga bo'ladi. To'g'ri o'sish foizi necha?", pct(value), f"Divide by the original {old}: ({new - old}/{old}) × 100 = {pct(value)}.", f"Eski son {old} ga bo'ling: ({new - old}/{old}) × 100 = {pct(value)}.", c_num(value, percent=True))
    r = 2 + ((k // 3) % 30)
    en, uz = IN_TERMS_OF_PI
    return item(f"A circle has radius {r}. A student squares the diameter to find the area. What is the correct area? {en}", f"Aylananing radiusi {r}. O'quvchi yuzani topish uchun diametrni kvadratga oladi. To'g'ri yuza necha? {uz}", pi_text(r * r), f"Area uses the radius, not the diameter: π × {r}² = {pi_text(r * r)}.", f"Yuza diametrni emas, radiusni oladi: π × {r}² = {pi_text(r * r)}.", c_pi(r * r))


# --------------------------------------------------------------------------
# Mixed banks: several question types per lesson, easy to SAT-style.
#
# `staged` picks the type from the item's place in the bank (the first 40 are
# easy, the next 40 medium, the last 20 SAT-style) and rotates through that
# level's types. Each type gets its own counter `j`, so the numbers change
# from one item of a type to the next.
# --------------------------------------------------------------------------


def staged(k: int, easy, mid, hard) -> dict:
    band, step = divmod(k, BAND)
    pool, offset = ((easy, 0), (mid, 40), (hard, 80))[band]
    return pool[step % len(pool)](step // len(pool) + offset)


def combo(*terms) -> str:
    """3x − 2y, x + 4, −y: terms written in the order given, no 1x and no + −."""
    out = ""
    for coef, var in terms:
        coef = sp.Rational(coef)
        if coef == 0:
            continue
        size = abs(coef)
        body = var if (var and size == 1) else num(size) + var
        out = (MINUS if coef < 0 else "") + body if not out else f"{out} {MINUS if coef < 0 else '+'} {body}"
    return out or "0"


def dec(value) -> str:
    """A terminating decimal for display: 0.0032, 2.5, 40."""
    return pct(value)[:-1]


def pick(seq, j: int, step: int = 1):
    return seq[(j * step) % len(seq)]


TRIPLES = ((3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (9, 40, 41), (12, 35, 37), (6, 8, 10))


# 1.9 Square roots --------------------------------------------------------


def r_product(j: int) -> dict:
    f = pick((2, 3, 5, 6, 7, 10), j)
    m = 1 + (j // 6) % 3
    n = m + 1 + (j // 18) % 3
    a, b = f * m * m, f * n * n
    value = f * m * n
    return item(
        f"Evaluate √{a} × √{b}.",
        f"√{a} × √{b} ni hisoblang.",
        str(value),
        f"Multiply under one root: √({a} × {b}) = √{a * b} = {value}.",
        f"Bitta ildiz ostida ko'paytiring: √({a} × {b}) = √{a * b} = {value}.",
        c_num(value),
    )


def r_mult(j: int) -> dict:
    n = ROOT_COMPOSITES[(j * 7) % 40]
    c = 2 + j % 5
    coef, rad = sqrt_parts(n)
    return item(
        f"Simplify {c}√{n}.",
        f"{c}√{n} ni soddalashtiring.",
        radical_text(c * coef, rad),
        f"√{n} = {radical_text(coef, rad)}, so {c}√{n} = {c} × {radical_text(coef, rad)} = {radical_text(c * coef, rad)}.",
        f"√{n} = {radical_text(coef, rad)}, demak {c}√{n} = {c} × {radical_text(coef, rad)} = {radical_text(c * coef, rad)}.",
        c_radical(c * coef, rad),
    )


def r_sum(j: int) -> dict:
    f = pick((2, 3, 5, 6, 7), j)
    m = 2 + (j // 5) % 4
    n = 1 + (j // 20) % 3
    if n >= m:
        n = m - 1
    plus = j % 2 == 0
    a, b = f * m * m, f * n * n
    total = m + n if plus else m - n
    sign = "+" if plus else MINUS
    return item(
        f"Simplify √{a} {sign} √{b}.",
        f"√{a} {sign} √{b} ni soddalashtiring.",
        radical_text(total, f),
        f"√{a} = {radical_text(m, f)} and √{b} = {radical_text(n, f)}. Like radicals combine: {m} {sign} {n} = {total}, so the answer is {radical_text(total, f)}.",
        f"√{a} = {radical_text(m, f)}, √{b} = {radical_text(n, f)}. O'xshash ildizlar qo'shiladi: {m} {sign} {n} = {total}, javob {radical_text(total, f)}.",
        c_radical(total, f),
    )


def r_quot(j: int) -> dict:
    b = pick((2, 3, 5, 6), j)
    q = ROOT_COMPOSITES[(j * 5) % 30] if j % 3 else (2 + j % 9) ** 2
    a = b * q
    coef, rad = sqrt_parts(q)
    return item(
        f"Simplify √{a}/√{b}.",
        f"√{a}/√{b} ni soddalashtiring.",
        radical_text(coef, rad),
        f"Divide under one root: √({a}/{b}) = √{q} = {radical_text(coef, rad)}.",
        f"Bitta ildiz ostida bo'ling: √({a}/{b}) = √{q} = {radical_text(coef, rad)}.",
        c_radical(coef, rad),
    )


def r_square_side(j: int) -> dict:
    n = ROOT_COMPOSITES[(j * 3 + 1) % 50]
    coef, rad = sqrt_parts(n)
    return item(
        f"A square has an area of {n} square units. What is the length of its side? Give the answer in simplest radical form.",
        f"Kvadratning yuzi {n} kvadrat birlik. Uning tomoni necha? Javobni eng sodda ildiz ko'rinishida yozing.",
        radical_text(coef, rad),
        f"Side² = {n}, so side = √{n} = {radical_text(coef, rad)}.",
        f"Tomon² = {n}, demak tomon = √{n} = {radical_text(coef, rad)}.",
        c_radical(coef, rad),
    )


def b_roots(k: int) -> dict:
    return staged(k, (g_roots, r_product), (r_mult, r_sum), (r_quot, r_square_side))


# 2.3 Equations with fractions ---------------------------------------------


def f_plus(j: int) -> dict:
    a = 2 + j % 8
    t = (j * 3) % 11 - 2
    b = 1 + (j * 5) % 9
    c = t + b
    x0 = a * t
    return item(
        f"Solve x/{a} + {b} = {num(c)}.",
        f"x/{a} + {b} = {num(c)} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Subtract {b}: x/{a} = {num(t)}. Multiply by {a}: x = {num(x0)}.",
        f"{b} ni ayiring: x/{a} = {num(t)}. {a} ga ko'paytiring: x = {num(x0)}.",
        c_num(x0),
    )


def f_paren(j: int) -> dict:
    a = 2 + j % 7
    b = (j * 3) % 13 - 6
    if b == 0:
        b = 5
    c = (j * 7) % 9 - 2
    x0 = a * c - b
    return item(
        f"Solve ({poly(X + b)})/{a} = {num(c)}.",
        f"({poly(X + b)})/{a} = {num(c)} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Multiply both sides by {a}: {poly(X + b)} = {num(a * c)}. Then x = {num(a * c)} {MINUS if b > 0 else '+'} {abs(b)} = {num(x0)}.",
        f"Ikki tomonni {a} ga ko'paytiring: {poly(X + b)} = {num(a * c)}. So'ng x = {num(a * c)} {MINUS if b > 0 else '+'} {abs(b)} = {num(x0)}.",
        c_num(x0),
    )


def f_two(j: int) -> dict:
    a, b = pick(((2, 3), (3, 6), (2, 5), (4, 6), (3, 4), (2, 6), (5, 10), (4, 12), (3, 5), (2, 4)), j)
    lcd = a * b // math.gcd(a, b)
    t = 1 + (j // 10) % 5 + (j % 3)
    x0 = lcd * t
    c = x0 // a + x0 // b
    return item(
        f"Solve x/{a} + x/{b} = {c}.",
        f"x/{a} + x/{b} = {c} tenglamasini yeching.",
        f"x = {x0}",
        f"Multiply every term by the common denominator {lcd}: {poly(lcd // a * X)} + {poly(lcd // b * X)} = {c * lcd}, so {lcd // a + lcd // b}x = {c * lcd} and x = {x0}.",
        f"Har bir hadni umumiy maxraj {lcd} ga ko'paytiring: {poly(lcd // a * X)} + {poly(lcd // b * X)} = {c * lcd}, demak {lcd // a + lcd // b}x = {c * lcd} va x = {x0}.",
        c_num(x0),
    )


def f_cross(j: int) -> dict:
    m1 = 2 + j % 5
    m2 = 3 + (j * 2) % 5
    if m2 == m1:
        m2 += 1
    p = 1 + (j // 3) % 4
    q = 1 + (j // 2) % 3
    if p * m2 == q * m1:
        p += 1
    x0 = j % 11 - 4
    v = (j // 5) % 7 - 2
    b1 = v * m1 - p * x0
    b2 = v * m2 - q * x0
    left, right = poly(p * X + b1), poly(q * X + b2)
    return item(
        f"Solve ({left})/{m1} = ({right})/{m2}.",
        f"({left})/{m1} = ({right})/{m2} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Cross-multiply: {m2}({left}) = {m1}({right}), so {poly(m2 * (p * X + b1))} = {poly(m1 * (q * X + b2))}. Collect x: x = {num(x0)}.",
        f"Ayqash ko'paytiring: {m2}({left}) = {m1}({right}), ya'ni {poly(m2 * (p * X + b1))} = {poly(m1 * (q * X + b2))}. x larni bir tomonga yig'ing: x = {num(x0)}.",
        c_num(x0),
    )


def f_word(j: int) -> dict:
    a = 2 + j % 8
    t = 2 + (j * 3) % 13
    b = 1 + (j * 7) % 15
    c = t + b
    x0 = a * t
    return item(
        f"A number is divided by {a}, and then {b} is added. The result is {c}. What is the number?",
        f"Son {a} ga bo'linadi, so'ng natijaga {b} qo'shiladi. Natija {c}. Son necha?",
        str(x0),
        f"Write x/{a} + {b} = {c}. Then x/{a} = {t}, so x = {x0}.",
        f"x/{a} + {b} = {c} deb yozing. Unda x/{a} = {t}, demak x = {x0}.",
        c_num(x0),
    )


def b_frac_eq(k: int) -> dict:
    return staged(k, (g_frac_eq, f_plus), (f_paren, f_two), (f_cross, f_word))


# 2.6 Slope and intercept --------------------------------------------------

SLOPES = (2, -3, sp.Rational(1, 2), 4, -1, sp.Rational(-2, 3), 3, sp.Rational(3, 4), -2, 5, sp.Rational(-1, 3), 1)


def s_read(j: int) -> dict:
    m = pick(SLOPES, j)
    b = (j * 5) % 15 - 7
    line = poly(m * X + b)
    if j % 2 == 0:
        return item(
            f"What is the slope of the line y = {line}?",
            f"y = {line} to'g'ri chizig'ining burchak koeffitsienti necha?",
            num(m),
            f"In y = mx + b the slope is the number in front of x: m = {num(m)}.",
            f"y = mx + b ko'rinishida burchak koeffitsienti x oldidagi son: m = {num(m)}.",
            c_num(m),
        )
    return item(
        f"What is the y-intercept of the line y = {line}?",
        f"y = {line} to'g'ri chizig'i y o'qini qaysi y qiymatida kesadi?",
        num(b),
        f"In y = mx + b the y-intercept is b, the value of y when x = 0: b = {num(b)}.",
        f"y = mx + b da b — x = 0 bo'lgandagi y qiymati: b = {num(b)}.",
        c_num(b),
    )


def s_standard(j: int) -> dict:
    a = 1 + j % 6
    b = pick((2, 3, -4, 5, -2, 6, 4, -3), j)
    c = (j * 7) % 25 - 6
    m = sp.Rational(-a, b)
    eq = f"{combo((a, 'x'), (b, 'y'))} = {num(c)}"
    return item(
        f"What is the slope of the line {eq}?",
        f"{eq} to'g'ri chizig'ining burchak koeffitsienti necha?",
        num(m),
        f"Solve for y: {combo((b, 'y'))} = {combo((-a, 'x'), (c, ''))}, so y = {poly(m * X + sp.Rational(c, b))}. The slope is {num(m)}.",
        f"y ni ajrating: {combo((b, 'y'))} = {combo((-a, 'x'), (c, ''))}, demak y = {poly(m * X + sp.Rational(c, b))}. Burchak koeffitsienti {num(m)}.",
        c_num(m),
    )


def s_point_slope(j: int) -> dict:
    m = pick((2, -3, 4, -1, 3, -2, 5, sp.Rational(1, 2)), j)
    x1 = (j * 3) % 9 - 3
    if m == sp.Rational(1, 2) and x1 % 2:
        x1 += 1
    y1 = (j * 5) % 13 - 4
    b = y1 - m * x1
    return item(
        f"A line has slope {num(m)} and passes through the point ({num(x1)}, {num(y1)}). What is its y-intercept?",
        f"To'g'ri chiziqning burchak koeffitsienti {num(m)} va u ({num(x1)}, {num(y1)}) nuqtadan o'tadi. U y o'qini qaysi y qiymatida kesadi?",
        num(b),
        f"Put the point into y = {num(m)}x + b: {num(y1)} = {num(m)} × {par(x1)} + b, so b = {num(b)}.",
        f"Nuqtani y = {num(m)}x + b ga qo'ying: {num(y1)} = {num(m)} × {par(x1)} + b, demak b = {num(b)}.",
        c_num(b),
    )


def s_xint(j: int) -> dict:
    m = pick((2, -3, 4, -1, 3, -2, 5, -4), j)
    root = (j * 3) % 11 - 5
    b = -m * root
    line = poly(m * X + b)
    return item(
        f"At what value of x does the line y = {line} cross the x-axis?",
        f"y = {line} to'g'ri chizig'i x o'qini x ning qaysi qiymatida kesadi?",
        num(root),
        f"On the x-axis y = 0: {line} = 0, so x = {num(root)}.",
        f"x o'qida y = 0: {line} = 0, demak x = {num(root)}.",
        c_num(root),
    )


def s_parallel(j: int) -> dict:
    m = pick((2, -3, 4, -1, 3, -2, 5, -4), j)
    b0 = (j * 7) % 11 - 5
    x1 = (j * 3) % 7 - 2
    y1 = (j * 5) % 11 - 3
    b = y1 - m * x1
    return item(
        f"Line ℓ is parallel to the line y = {poly(m * X + b0)} and passes through ({num(x1)}, {num(y1)}). What is the y-intercept of line ℓ?",
        f"ℓ to'g'ri chiziq y = {poly(m * X + b0)} ga parallel va ({num(x1)}, {num(y1)}) nuqtadan o'tadi. ℓ y o'qini qaysi y qiymatida kesadi?",
        num(b),
        f"Parallel lines have the same slope, {num(m)}. Then {num(y1)} = {num(m)} × {par(x1)} + b, so b = {num(b)}.",
        f"Parallel chiziqlarning burchak koeffitsienti bir xil: {num(m)}. Unda {num(y1)} = {num(m)} × {par(x1)} + b, demak b = {num(b)}.",
        c_num(b),
    )


def s_perp(j: int) -> dict:
    m = pick((2, -3, sp.Rational(1, 2), 4, sp.Rational(-2, 3), 5, sp.Rational(3, 4), -6, sp.Rational(-1, 5), 3), j)
    b = (j * 3) % 9 - 4
    perp = -1 / m
    return item(
        f"What is the slope of a line perpendicular to y = {poly(m * X + b)}?",
        f"y = {poly(m * X + b)} ga perpendikulyar to'g'ri chiziqning burchak koeffitsienti necha?",
        num(perp),
        f"Perpendicular slopes multiply to −1: the slope is the negative reciprocal of {num(m)}, which is {num(perp)}.",
        f"Perpendikulyar chiziqlar burchak koeffitsientlarining ko'paytmasi −1: {num(m)} ning teskari ishorali teskarisi {num(perp)}.",
        c_num(perp),
    )


def s_context(j: int) -> dict:
    rate = 25 + 5 * (j % 12)
    fee = 30 + 10 * ((j * 3) % 8)
    h1 = 1 + j % 3
    h2 = h1 + 2 + (j // 3) % 4
    c1, c2 = fee + rate * h1, fee + rate * h2
    return item(
        f"A plumber charges a fixed fee plus a constant hourly rate. A {h1}-hour job costs ${c1} and a {h2}-hour job costs ${c2}. What is the hourly rate, in dollars?",
        f"Santexnik qat'iy haq va soatbay haq oladi. {h1} soatlik ish {c1} dollar, {h2} soatlik ish {c2} dollar turadi. Soatbay haq necha dollar?",
        str(rate),
        f"The rate is the slope: ({c2} {MINUS} {c1})/({h2} {MINUS} {h1}) = {c2 - c1}/{h2 - h1} = {rate}.",
        f"Soatbay haq — burchak koeffitsienti: ({c2} {MINUS} {c1})/({h2} {MINUS} {h1}) = {c2 - c1}/{h2 - h1} = {rate}.",
        c_num(rate),
    )


def b_slope(k: int) -> dict:
    return staged(k, (g_slope, s_read), (s_standard, s_point_slope, s_xint), (s_parallel, s_perp, s_context))


# 2.7 Systems --------------------------------------------------------------


def _xy(j: int) -> tuple[int, int]:
    return (j * 3) % 13 - 5, (j * 7) % 11 - 4


def y_subst(j: int) -> dict:
    x0, y0 = _xy(j)
    m = pick((2, -1, 3, -2, 1, 4), j)
    b = y0 - m * x0
    a, c = pick(((1, 1), (2, 1), (3, -1), (1, 2), (4, 1), (2, -1)), j, 5)
    d = a * x0 + c * y0
    eq2 = f"{combo((a, 'x'), (c, 'y'))} = {num(d)}"
    return item(
        f"Solve the system y = {poly(m * X + b)} and {eq2}.",
        f"y = {poly(m * X + b)} va {eq2} sistemasini yeching.",
        f"x = {num(x0)}, y = {num(y0)}",
        f"Substitute y into the second equation and solve: x = {num(x0)}. Then y = {num(m)} × {par(x0)} {'+' if b >= 0 else MINUS} {abs(b)} = {num(y0)}.",
        f"y ni ikkinchi tenglamaga qo'ying va yeching: x = {num(x0)}. So'ng y = {num(m)} × {par(x0)} {'+' if b >= 0 else MINUS} {abs(b)} = {num(y0)}.",
        c_pair(x0, y0),
    )


def y_xsub(j: int) -> dict:
    x0, y0 = _xy(j + 3)
    m = pick((2, 3, -1, -2, 4), j)
    b = x0 - m * y0
    a, c = pick(((3, -1), (1, 1), (2, 3), (1, -2), (2, 1)), j, 3)
    if a * m + c == 0:  # the two lines would be the same
        c += 2
    d = a * x0 + c * y0
    eq2 = f"{combo((a, 'x'), (c, 'y'))} = {num(d)}"
    return item(
        f"Solve the system x = {poly(m * Y + b, Y)} and {eq2}.",
        f"x = {poly(m * Y + b, Y)} va {eq2} sistemasini yeching.",
        f"x = {num(x0)}, y = {num(y0)}",
        f"Put x = {poly(m * Y + b, Y)} into the second equation: y = {num(y0)}. Then x = {num(x0)}.",
        f"x = {poly(m * Y + b, Y)} ni ikkinchi tenglamaga qo'ying: y = {num(y0)}. So'ng x = {num(x0)}.",
        c_pair(x0, y0),
    )


def y_elim(j: int) -> dict:
    x0, y0 = _xy(j + 1)
    a, b, d, e = pick(((2, 3, 1, -1), (3, 2, 2, -3), (1, 4, 3, -2), (5, 1, 2, 3), (2, -5, 3, 4), (4, 3, 1, 2), (3, -2, 5, 1)), j)
    c, f = a * x0 + b * y0, d * x0 + e * y0
    eq1, eq2 = f"{combo((a, 'x'), (b, 'y'))} = {num(c)}", f"{combo((d, 'x'), (e, 'y'))} = {num(f)}"
    return item(
        f"Solve the system {eq1} and {eq2}.",
        f"{eq1} va {eq2} sistemasini yeching.",
        f"x = {num(x0)}, y = {num(y0)}",
        f"Multiply the equations so one variable has opposite coefficients, add, and solve: x = {num(x0)}, y = {num(y0)}. Check both equations.",
        f"Bitta o'zgaruvchining koeffitsientlari qarama-qarshi bo'lsin deb tenglamalarni ko'paytiring, qo'shing va yeching: x = {num(x0)}, y = {num(y0)}. Ikkala tenglamada tekshiring.",
        c_pair(x0, y0),
    )


def y_value(j: int) -> dict:
    x0, y0 = _xy(j + 2)
    a, b = pick(((3, 2), (5, 1), (4, 3), (2, 7), (5, 3), (6, 1)), j)
    c, d = a * x0 + b * y0, b * x0 + a * y0
    eq1, eq2 = f"{combo((a, 'x'), (b, 'y'))} = {num(c)}", f"{combo((b, 'x'), (a, 'y'))} = {num(d)}"
    return item(
        f"If {eq1} and {eq2}, what is the value of x + y?",
        f"Agar {eq1} va {eq2} bo'lsa, x + y ning qiymati necha?",
        num(x0 + y0),
        f"Add the equations: {a + b}x + {a + b}y = {num(c + d)}. Divide by {a + b}: x + y = {num(x0 + y0)}. No need to find x and y.",
        f"Tenglamalarni qo'shing: {a + b}x + {a + b}y = {num(c + d)}. {a + b} ga bo'ling: x + y = {num(x0 + y0)}. x va y ni alohida topish shart emas.",
        c_num(x0 + y0),
    )


def y_tickets(j: int) -> dict:
    s, a = pick(((5, 8), (4, 9), (6, 10), (3, 7), (5, 12), (7, 11)), j)
    students = 40 + (j * 13) % 60
    adults = 20 + (j * 7) % 50
    total, money = students + adults, s * students + a * adults
    return item(
        f"A school sold {total} tickets. Student tickets cost ${s} and adult tickets cost ${a}. The tickets brought in ${money}. How many student tickets were sold?",
        f"Maktab {total} ta chipta sotdi. O'quvchi chiptasi {s} dollar, kattalar chiptasi {a} dollar. Jami {money} dollar tushdi. Nechta o'quvchi chiptasi sotilgan?",
        str(students),
        f"Let s and a be the counts: s + a = {total} and {s}s + {a}a = {money}. Replace a with {total} − s: {s}s + {a}({total} − s) = {money}, so {a - s}s = {a * total - money} and s = {students}.",
        f"s va a — chiptalar soni: s + a = {total} va {s}s + {a}a = {money}. a = {total} − s ni qo'ying: {s}s + {a}({total} − s) = {money}, demak {a - s}s = {a * total - money} va s = {students}.",
        c_num(students),
    )


def b_system(k: int) -> dict:
    return staged(k, (g_system, y_subst), (y_elim, y_xsub), (y_value, y_tickets))


# 3.6 Rational expressions and equations -----------------------------------


def q_cancel(j: int) -> dict:
    a = 1 + j % 7
    b = (j * 3) % 9 - 4
    if j % 2 == 0:
        b = -a  # (x² − a²)/(x − a) = x + a
        top, bottom, keep = X**2 - a * a, X - a, X + a
    else:
        top, bottom, keep = sp.expand((X + a) * (X + b)), X + a, X + b
    return item(
        f"Simplify ({poly(top)})/({poly(bottom)}), where x ≠ {num(-bottom.subs(X, 0))}.",
        f"({poly(top)})/({poly(bottom)}) ni soddalashtiring (x ≠ {num(-bottom.subs(X, 0))}).",
        poly(keep),
        f"Factor the top: {poly(top)} = ({poly(bottom)})({poly(keep)}). Cancel ({poly(bottom)}): {poly(keep)}.",
        f"Suratni ko'paytuvchilarga ajrating: {poly(top)} = ({poly(bottom)})({poly(keep)}). ({poly(bottom)}) qisqaradi: {poly(keep)}.",
        c_expr(keep),
    )


def q_plus(j: int) -> dict:
    x0 = pick((1, 2, 3, 4, 5, 6, -2, -3, 8, 9), j)
    m = 1 + (j // 2) % 6
    a = x0 * m
    b = 1 + (j * 3) % 8
    c = b + m
    return item(
        f"Solve {num(a)}/x + {b} = {c}.",
        f"{num(a)}/x + {b} = {c} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Subtract {b}: {num(a)}/x = {m}. So x = {num(a)}/{m} = {num(x0)}. It is not 0, so it is allowed.",
        f"{b} ni ayiring: {num(a)}/x = {m}. Demak x = {num(a)}/{m} = {num(x0)}. Bu 0 emas, javob o'tadi.",
        c_num(x0),
    )


def q_shift(j: int) -> dict:
    c = 1 + j % 5
    t = pick((2, 3, -1, 4, 6, -2, 5), j)
    a = c * t
    b = (j * 5) % 11 - 5
    if b == 0:
        b = 3
    x0 = t - b
    return item(
        f"Solve {num(a)}/({poly(X + b)}) = {c}.",
        f"{num(a)}/({poly(X + b)}) = {c} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Then {poly(X + b)} = {num(a)}/{c} = {num(t)}, so x = {num(x0)}. The denominator is {num(t)}, not 0.",
        f"Unda {poly(X + b)} = {num(a)}/{c} = {num(t)}, demak x = {num(x0)}. Maxraj {num(t)}, nol emas.",
        c_num(x0),
    )


def q_two(j: int) -> dict:
    a = 1 + j % 5
    b = 1 + (j * 2) % 5
    c = 2 + (j // 5) % 3
    d = 1 + (j * 3) % 4
    x0 = sp.Rational(a * c + b, c * d)
    return item(
        f"Solve {a}/x + {b}/({c}x) = {d}.",
        f"{a}/x + {b}/({c}x) = {d} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Write both over {c}x: ({a * c} + {b})/({c}x) = {d}. So {a * c + b} = {c * d}x and x = {num(x0)}.",
        f"Ikkalasini {c}x maxrajga keltiring: ({a * c} + {b})/({c}x) = {d}. Demak {a * c + b} = {c * d}x va x = {num(x0)}.",
        c_num(x0),
    )


def q_work(j: int) -> dict:
    a, b = pick(((2, 3), (3, 6), (4, 12), (6, 12), (2, 6), (3, 4), (4, 6), (5, 20), (6, 3), (10, 15), (4, 4), (5, 7)), j)
    hours = sp.Rational(a * b, a + b)
    return item(
        f"Pipe A alone fills a tank in {a} hours. Pipe B alone fills it in {b} hours. Working together, how many hours do they take to fill the tank?",
        f"A quvur hovuzni yolg'iz {a} soatda, B quvur {b} soatda to'ldiradi. Ikkalasi birga necha soatda to'ldiradi?",
        num(hours),
        f"Per hour they fill 1/{a} + 1/{b} = {num(sp.Rational(a + b, a * b))} of the tank, so the time is {num(hours)} hours.",
        f"Bir soatda 1/{a} + 1/{b} = {num(sp.Rational(a + b, a * b))} qismini to'ldiradi, demak vaqt {num(hours)} soat.",
        c_num(hours),
    )


def b_rational(k: int) -> dict:
    return staged(k, (g_rational, q_cancel), (q_plus, q_shift), (q_two, q_work))


# 4.1 Ratios in context ----------------------------------------------------


def c_rate(j: int) -> dict:
    v = 40 + 5 * (j % 13)
    t1 = 2 + j % 4
    t2 = t1 + 1 + (j // 4) % 5
    return item(
        f"A car travels {v * t1} kilometers in {t1} hours at a constant speed. How many kilometers does it travel in {t2} hours?",
        f"Avtomobil o'zgarmas tezlikda {t1} soatda {v * t1} km yuradi. {t2} soatda necha km yuradi?",
        str(v * t2),
        f"Unit rate: {v * t1}/{t1} = {v} km per hour. In {t2} hours: {v} × {t2} = {v * t2} km.",
        f"Birlik tezlik: {v * t1}/{t1} = {v} km/soat. {t2} soatda: {v} × {t2} = {v * t2} km.",
        c_num(v * t2),
    )


def c_recipe(j: int) -> dict:
    cups = 2 + j % 4
    n1 = pick((12, 16, 20, 24, 30), j)
    n2 = n1 * (2 + j % 3) // 2 + (n1 // 2 if j % 4 == 3 else 0)
    need = sp.Rational(cups * n2, n1)
    return item(
        f"A recipe uses {cups} cups of flour for {n1} cookies. How many cups of flour are needed for {n2} cookies?",
        f"Retseptda {n1} ta pechenye uchun {cups} stakan un ishlatiladi. {n2} ta pechenye uchun necha stakan un kerak?",
        num(need),
        f"Set up the proportion {cups}/{n1} = c/{n2}. Then c = {cups} × {n2}/{n1} = {num(need)}.",
        f"Proporsiya: {cups}/{n1} = c/{n2}. Demak c = {cups} × {n2}/{n1} = {num(need)}.",
        c_num(need),
    )


def c_map(j: int) -> dict:
    a = 1 + j % 3
    b = a * (5 + 5 * (j % 5))
    c = 3 + (j * 3) % 14
    km = sp.Rational(b * c, a)
    return item(
        f"On a map, {a} cm represents {b} km. Two towns are {c} cm apart on the map. How many kilometers apart are they?",
        f"Xaritada {a} sm {b} km ni bildiradi. Ikki shahar xaritada {c} sm uzoqlikda. Ular orasida necha km bor?",
        num(km),
        f"Each centimeter is {b}/{a} = {num(sp.Rational(b, a))} km, so {c} cm is {c} × {num(sp.Rational(b, a))} = {num(km)} km.",
        f"Har santimetr {b}/{a} = {num(sp.Rational(b, a))} km, demak {c} sm = {c} × {num(sp.Rational(b, a))} = {num(km)} km.",
        c_num(km),
    )


def c_diff(j: int) -> dict:
    a = 2 + j % 5
    b = a + 1 + (j // 5) % 3
    unit = 2 + (j * 3) % 9
    d = (b - a) * unit
    total = (a + b) * unit
    return item(
        f"The ratio of boys to girls in a club is {a}:{b}. There are {d} more girls than boys. How many members does the club have?",
        f"To'garakda o'g'il bolalar va qizlar nisbati {a}:{b}. Qizlar o'g'il bolalardan {d} ta ko'p. To'garakda necha a'zo bor?",
        str(total),
        f"The difference is {b} {MINUS} {a} = {b - a} shares, so one share is {d}/{b - a} = {unit}. Total: ({a} + {b}) × {unit} = {total}.",
        f"Farq {b} {MINUS} {a} = {b - a} ulush, bitta ulush {d}/{b - a} = {unit}. Jami: ({a} + {b}) × {unit} = {total}.",
        c_num(total),
    )


def c_convert(j: int) -> dict:
    r = 12 + 3 * (j % 11)
    hours = sp.Rational(1 + j % 4, 1) + (sp.Rational(1, 2) if j % 3 == 1 else 0)
    total = r * 60 * hours
    shown = dec(hours)
    return item(
        f"A machine fills {r} bottles per minute. How many bottles does it fill in {shown} hours?",
        f"Mashina daqiqasiga {r} ta shisha to'ldiradi. {shown} soatda nechta shisha to'ldiradi?",
        num(total),
        f"{shown} hours = {num(hours * 60)} minutes. {r} × {num(hours * 60)} = {num(total)} bottles.",
        f"{shown} soat = {num(hours * 60)} daqiqa. {r} × {num(hours * 60)} = {num(total)} ta shisha.",
        c_num(total),
    )


def b_context_ratio(k: int) -> dict:
    return staged(k, (g_context_ratio, c_rate), (c_recipe, c_map), (c_diff, c_convert))


# 5.2 Triangles and similarity ---------------------------------------------


def t_angle(j: int) -> dict:
    a = 25 + (j * 7) % 60
    b = 30 + (j * 11) % 70
    third = 180 - a - b
    return item(
        f"Two angles of a triangle measure {a}° and {b}°. What is the measure of the third angle, in degrees?",
        f"Uchburchakning ikki burchagi {a}° va {b}°. Uchinchi burchak necha gradus?",
        f"{third}°",
        f"The angles of a triangle add to 180°: 180 {MINUS} {a} {MINUS} {b} = {third}.",
        f"Uchburchak burchaklari yig'indisi 180°: 180 {MINUS} {a} {MINUS} {b} = {third}.",
        c_num(third),
    )


RATIOS = (sp.Rational(3, 2), 2, sp.Rational(5, 2), 3, sp.Rational(4, 3), sp.Rational(1, 2), sp.Rational(5, 3), sp.Rational(3, 4))


def t_corr(j: int) -> dict:
    r = pick(RATIOS, j)
    ab = r.q * (2 + (j // 8) % 5) if isinstance(r, sp.Rational) else 2 + (j // 8) % 5
    ab = sp.Rational(ab)
    bc = 3 + (j * 5) % 11
    de, ef = ab * r, bc * r
    return item(
        f"Triangle ABC is similar to triangle DEF, with A, B, and C matching D, E, and F. AB = {num(ab)}, BC = {bc}, and DE = {num(de)}. What is EF?",
        f"ABC uchburchak DEF ga o'xshash (A, B, C mos ravishda D, E, F ga). AB = {num(ab)}, BC = {bc}, DE = {num(de)}. EF necha?",
        num(ef),
        f"The scale factor is DE/AB = {num(de)}/{num(ab)} = {num(r)}. So EF = {bc} × {num(r)} = {num(ef)}.",
        f"Masshtab DE/AB = {num(de)}/{num(ab)} = {num(r)}. Demak EF = {bc} × {num(r)} = {num(ef)}.",
        c_num(ef),
    )


def t_shadow(j: int) -> dict:
    h = 4 + j % 5
    s = pick((2, 3, 4, 5, 6), j, 3)
    big = s * (3 + (j * 2) % 9)
    tree = sp.Rational(h * big, s)
    return item(
        f"A {h}-foot pole casts a {s}-foot shadow. At the same time, a tree casts a {big}-foot shadow. How tall is the tree, in feet?",
        f"{h} futlik ustun {s} futlik soya tashlaydi. Shu paytda daraxt soyasi {big} fut. Daraxt balandligi necha fut?",
        num(tree),
        f"The sun makes similar triangles: height/shadow is the same. {h}/{s} = t/{big}, so t = {h} × {big}/{s} = {num(tree)}.",
        f"Quyosh o'xshash uchburchaklar hosil qiladi: balandlik/soya bir xil. {h}/{s} = t/{big}, demak t = {h} × {big}/{s} = {num(tree)}.",
        c_num(tree),
    )


def t_iso(j: int) -> dict:
    v = 20 + 2 * ((j * 7) % 60)
    base = (180 - v) // 2
    return item(
        f"An isosceles triangle has a vertex angle of {v}°. What is the measure of each base angle, in degrees?",
        f"Teng yonli uchburchakning uchidagi burchagi {v}°. Asosdagi har bir burchak necha gradus?",
        f"{base}°",
        f"The two base angles are equal and share 180 {MINUS} {v} = {180 - v}°, so each is {base}°.",
        f"Asosdagi ikki burchak teng va 180 {MINUS} {v} = {180 - v}° ni bo'lishadi, har biri {base}°.",
        c_num(base),
    )


def t_area(j: int) -> dict:
    k = pick((2, 3, sp.Rational(3, 2), 4, sp.Rational(5, 2), 5), j)
    small = 4 * (1 + (j * 3) % 12)
    big = small * sp.Rational(k) ** 2
    return item(
        f"Two triangles are similar. Each side of the larger triangle is {num(k)} times the matching side of the smaller one. The smaller triangle has an area of {small}. What is the area of the larger triangle?",
        f"Ikki uchburchak o'xshash. Katta uchburchakning har bir tomoni kichigining mos tomonidan {num(k)} marta katta. Kichik uchburchak yuzi {small}. Katta uchburchak yuzi necha?",
        num(big),
        f"Areas scale by the square of the scale factor: {small} × ({num(k)})² = {small} × {num(sp.Rational(k) ** 2)} = {num(big)}.",
        f"Yuzlar masshtabning kvadratiga ko'paytiriladi: {small} × ({num(k)})² = {small} × {num(sp.Rational(k) ** 2)} = {num(big)}.",
        c_num(big),
    )


def t_perim(j: int) -> dict:
    a, b, c = pick(((3, 4, 5), (5, 6, 8), (4, 7, 9), (6, 8, 11), (5, 12, 13), (7, 8, 10)), j)
    longest = c * (2 + (j // 6) % 4) if j % 2 == 0 else c + c // 2 * 2
    perim = sp.Rational((a + b + c) * longest, c)
    return item(
        f"Triangle P has sides {a}, {b}, and {c}. Triangle Q is similar to triangle P, and its longest side is {longest}. What is the perimeter of triangle Q?",
        f"P uchburchakning tomonlari {a}, {b} va {c}. Q uchburchak P ga o'xshash va eng uzun tomoni {longest}. Q ning perimetri necha?",
        num(perim),
        f"The scale factor is {longest}/{c} = {num(sp.Rational(longest, c))}. P has perimeter {a + b + c}, so Q has {a + b + c} × {num(sp.Rational(longest, c))} = {num(perim)}.",
        f"Masshtab {longest}/{c} = {num(sp.Rational(longest, c))}. P ning perimetri {a + b + c}, demak Q niki {a + b + c} × {num(sp.Rational(longest, c))} = {num(perim)}.",
        c_num(perim),
    )


def b_similar(k: int) -> dict:
    return staged(k, (g_similar, t_angle), (t_corr, t_shadow, t_iso), (t_area, t_perim))


# 5.3 Pythagorean theorem and special triangles ----------------------------


def p_hyp(j: int) -> dict:
    return g_pythag(2 * j)


def p_leg(j: int) -> dict:
    return g_pythag(2 * j + 1)


def p_45(j: int) -> dict:
    n = 2 + (j * 3) % 17
    if j % 2 == 0:
        return item(
            f"An isosceles right triangle has legs of length {n}. What is the length of its hypotenuse? Give the answer in simplest radical form.",
            f"Teng yonli to'g'ri burchakli uchburchakning katetlari {n}. Gipotenuzasi necha? Javobni eng sodda ildiz ko'rinishida yozing.",
            f"{n}√2",
            f"In a 45°-45°-90° triangle the hypotenuse is leg × √2 = {n}√2.",
            f"45°-45°-90° uchburchakda gipotenuza = katet × √2 = {n}√2.",
            c_radical(n, 2),
        )
    return item(
        f"An isosceles right triangle has a hypotenuse of length {n}√2. What is the length of each leg?",
        f"Teng yonli to'g'ri burchakli uchburchakning gipotenuzasi {n}√2. Har bir kateti necha?",
        str(n),
        f"The hypotenuse is leg × √2, so the leg is {n}√2 ÷ √2 = {n}.",
        f"Gipotenuza = katet × √2, demak katet {n}√2 ÷ √2 = {n}.",
        c_num(n),
    )


def p_30(j: int) -> dict:
    s = 2 + (j * 5) % 15
    if j % 2 == 0:
        return item(
            f"In a 30°-60°-90° triangle, the shorter leg is {s}. What is the length of the longer leg? Give the answer in simplest radical form.",
            f"30°-60°-90° uchburchakda kichik katet {s}. Katta katet necha? Javobni eng sodda ildiz ko'rinishida yozing.",
            f"{s}√3",
            f"The sides are in the ratio 1 : √3 : 2. The longer leg is {s}√3.",
            f"Tomonlar nisbati 1 : √3 : 2. Katta katet {s}√3.",
            c_radical(s, 3),
        )
    return item(
        f"In a 30°-60°-90° triangle, the shorter leg is {s}. What is the length of the hypotenuse?",
        f"30°-60°-90° uchburchakda kichik katet {s}. Gipotenuza necha?",
        str(2 * s),
        f"The sides are in the ratio 1 : √3 : 2, so the hypotenuse is 2 × {s} = {2 * s}.",
        f"Tomonlar nisbati 1 : √3 : 2, demak gipotenuza 2 × {s} = {2 * s}.",
        c_num(2 * s),
    )


def p_diag(j: int) -> dict:
    a, b, c = pick(TRIPLES, j)
    m = 1 + (j // 8) % 4
    a, b, c = a * m, b * m, c * m
    return item(
        f"A rectangle is {a} units long and {b} units wide. How long is its diagonal?",
        f"To'g'ri to'rtburchakning bo'yi {a}, eni {b} birlik. Uning diagonali necha?",
        str(c),
        f"The diagonal is the hypotenuse: √({a}² + {b}²) = √{c * c} = {c}.",
        f"Diagonal — gipotenuza: √({a}² + {b}²) = √{c * c} = {c}.",
        c_num(c),
    )


def p_ladder(j: int) -> dict:
    a, b, c = pick(TRIPLES[:6], j)
    m = 1 + (j // 6) % 2
    foot, height, ladder = a * m, b * m, c * m
    if j % 2:
        foot, height = height, foot
    return item(
        f"A {ladder}-foot ladder leans against a wall. Its foot is {foot} feet from the wall. How high up the wall does the ladder reach, in feet?",
        f"{ladder} futlik narvon devorga suyalgan. Uning pastki uchi devordan {foot} fut uzoqda. Narvon devorning qancha balandligiga yetadi (fut)?",
        str(height),
        f"Wall, ground and ladder make a right triangle: √({ladder}² {MINUS} {foot}²) = √{height * height} = {height}.",
        f"Devor, yer va narvon to'g'ri burchakli uchburchak: √({ladder}² {MINUS} {foot}²) = √{height * height} = {height}.",
        c_num(height),
    )


def p_dist(j: int) -> dict:
    a, b, c = pick(TRIPLES[:5], j)
    x1, y1 = (j * 3) % 9 - 4, (j * 5) % 9 - 4
    sx, sy = (1 if j % 2 else -1), (1 if j % 3 else -1)
    x2, y2 = x1 + sx * a, y1 + sy * b
    return item(
        f"What is the distance between the points ({num(x1)}, {num(y1)}) and ({num(x2)}, {num(y2)})?",
        f"({num(x1)}, {num(y1)}) va ({num(x2)}, {num(y2)}) nuqtalar orasidagi masofa necha?",
        str(c),
        f"The legs are |Δx| = {a} and |Δy| = {b}. Distance = √({a}² + {b}²) = {c}.",
        f"Katetlar |Δx| = {a} va |Δy| = {b}. Masofa = √({a}² + {b}²) = {c}.",
        c_num(c),
    )


def b_pythag(k: int) -> dict:
    return staged(k, (p_hyp, p_leg), (p_45, p_30, p_diag), (p_ladder, p_dist))


# 1.10 Units and scientific notation ---------------------------------------

METRIC = (
    ("kilometers", "meters", 1000, "kilometr", "metr"),
    ("meters", "centimeters", 100, "metr", "santimetr"),
    ("grams", "kilograms", sp.Rational(1, 1000), "gramm", "kilogramm"),
    ("centimeters", "meters", sp.Rational(1, 100), "santimetr", "metr"),
    ("liters", "milliliters", 1000, "litr", "millilitr"),
    ("milliliters", "liters", sp.Rational(1, 1000), "millilitr", "litr"),
)


def u_sci(j: int) -> dict:
    return g_sci(2 * j)


def u_hours(j: int) -> dict:
    return g_sci(2 * j + 1)


def u_metric(j: int) -> dict:
    src, dst, factor, src_uz, dst_uz = pick(METRIC, j)
    amount = sp.Rational(pick((3, 25, 4, 450, 7, 1250, 12, 60, 2, 375), j, 7)) * (sp.Rational(1, 2) if j % 5 == 4 else 1)
    result = amount * factor
    return item(
        f"Convert {dec(amount)} {src} to {dst}.",
        f"{dec(amount)} {src_uz}ni {dst_uz}ga aylantiring.",
        dec(result),
        f"1 {src[:-1]} = {dec(sp.Rational(factor))} {dst}. {dec(amount)} × {dec(sp.Rational(factor))} = {dec(result)} {dst}.",
        f"1 {src_uz} = {dec(sp.Rational(factor))} {dst_uz}. {dec(amount)} × {dec(sp.Rational(factor))} = {dec(result)} {dst_uz}.",
        c_num(result),
    )


def u_neg(j: int) -> dict:
    tenths = 11 + (j * 7) % 88
    coeff = sp.Rational(tenths, 10)
    exp = 1 + j % 5
    value = coeff / 10**exp
    return item(
        f"Write {dec(coeff)} × 10^{MINUS}{exp} as an ordinary number.",
        f"{dec(coeff)} × 10^{MINUS}{exp} ni oddiy son qilib yozing.",
        dec(value),
        f"A negative power moves the decimal point left: {exp} places gives {dec(value)}.",
        f"Manfiy daraja o'nli nuqtani chapga suradi: {exp} o'rin, natija {dec(value)}.",
        c_num(value, form="decimal"),
    )


def u_exp(j: int) -> dict:
    digits = sp.Rational(pick((45, 32, 7, 608, 91, 25, 13, 5), j))
    power = (j * 3) % 11 - 5
    value = digits * sp.Rational(10) ** power
    exponent = 0
    while value >= 10**exponent * 10:
        exponent += 1
    while value < sp.Rational(10) ** exponent:
        exponent -= 1
    return item(
        f"When {dec(value)} is written in scientific notation as a × 10^n with 1 ≤ a < 10, what is n?",
        f"{dec(value)} soni a × 10^n (1 ≤ a < 10) ko'rinishida yozilsa, n necha?",
        num(exponent),
        f"{dec(value)} = {dec(value / sp.Rational(10) ** exponent)} × 10^{num(exponent)}, so n = {num(exponent)}.",
        f"{dec(value)} = {dec(value / sp.Rational(10) ** exponent)} × 10^{num(exponent)}, demak n = {num(exponent)}.",
        c_num(exponent),
    )


def u_prod(j: int) -> dict:
    a = 2 + j % 4
    b = pick((3, 4, 2, 5, 1.5), j, 3)
    b = sp.Rational(str(b))
    m = 2 + j % 3
    n = 1 + (j // 3) % 3
    if j % 2 == 0:
        value = a * b * 10 ** (m + n)
        return item(
            f"Compute ({a} × 10^{m}) × ({dec(b)} × 10^{n}). Write the result as an ordinary number.",
            f"({a} × 10^{m}) × ({dec(b)} × 10^{n}) ni hisoblang. Natijani oddiy son qilib yozing.",
            dec(value),
            f"Multiply the numbers and add the exponents: {a} × {dec(b)} = {dec(a * b)}, 10^{m} × 10^{n} = 10^{m + n}. {dec(a * b)} × 10^{m + n} = {dec(value)}.",
            f"Sonlarni ko'paytiring, darajalarni qo'shing: {a} × {dec(b)} = {dec(a * b)}, 10^{m} × 10^{n} = 10^{m + n}. {dec(a * b)} × 10^{m + n} = {dec(value)}.",
            c_num(value),
        )
    top = a * 4
    value = sp.Rational(top, 2) * 10 ** (m + n - 1)
    return item(
        f"Compute ({top} × 10^{m + n}) ÷ (2 × 10^1). Write the result as an ordinary number.",
        f"({top} × 10^{m + n}) ÷ (2 × 10^1) ni hisoblang. Natijani oddiy son qilib yozing.",
        dec(value),
        f"Divide the numbers and subtract the exponents: {top} ÷ 2 = {top // 2}, 10^{m + n} ÷ 10^1 = 10^{m + n - 1}. The result is {dec(value)}.",
        f"Sonlarni bo'ling, darajalarni ayiring: {top} ÷ 2 = {top // 2}, 10^{m + n} ÷ 10^1 = 10^{m + n - 1}. Natija {dec(value)}.",
        c_num(value),
    )


def u_speed(j: int) -> dict:
    v = 18 * (1 + j % 7)
    ms = v * 1000 // 3600
    return item(
        f"A car travels at {v} kilometers per hour. What is its speed in meters per second?",
        f"Avtomobil soatiga {v} km tezlikda yuradi. Uning tezligi sekundiga necha metr?",
        str(ms),
        f"{v} km/h = {v} × 1000 m ÷ 3600 s = {ms} m/s.",
        f"{v} km/soat = {v} × 1000 m ÷ 3600 s = {ms} m/s.",
        c_num(ms),
    )


def u_pump(j: int) -> dict:
    r = 5 + 5 * (j % 9)
    hours = 1 + (j // 3) % 5
    total = r * 60 * hours
    return item(
        f"A pump moves {r} liters of water per minute. How many liters does it move in {hours} hours?",
        f"Nasos daqiqasiga {r} litr suv haydaydi. {hours} soatda necha litr haydaydi?",
        str(total),
        f"{hours} hours = {60 * hours} minutes. {r} × {60 * hours} = {total} liters.",
        f"{hours} soat = {60 * hours} daqiqa. {r} × {60 * hours} = {total} litr.",
        c_num(total),
    )


def b_sci(k: int) -> dict:
    return staged(k, (u_sci, u_hours, u_metric), (u_neg, u_exp, u_prod), (u_speed, u_pump))


# 1.6 Ratio, rate, unit rate -----------------------------------------------


def a_unit(j: int) -> dict:
    if j % 2 == 0:
        n = 3 + j % 9
        p = 2 + (j * 3) % 11
        return item(
            f"{n} notebooks cost ${n * p}. What is the cost of one notebook, in dollars?",
            f"{n} ta daftar {n * p} dollar turadi. Bitta daftar necha dollar?",
            str(p),
            f"Unit price: {n * p} ÷ {n} = {p} dollars per notebook.",
            f"Bitta narxi: {n * p} ÷ {n} = {p} dollar.",
            c_num(p),
        )
    t = 20 + 5 * (j % 9)
    v = 3 + j % 6
    return item(
        f"A runner covers {v * t} meters in {t} seconds. What is the runner's speed, in meters per second?",
        f"Yuguruvchi {t} sekundda {v * t} metr yuguradi. Uning tezligi sekundiga necha metr?",
        str(v),
        f"Speed = distance ÷ time = {v * t} ÷ {t} = {v} m/s.",
        f"Tezlik = masofa ÷ vaqt = {v * t} ÷ {t} = {v} m/s.",
        c_num(v),
    )


def a_scale(j: int) -> dict:
    p = 2 + j % 9
    n1 = 3 + (j * 2) % 7
    n2 = n1 + 2 + (j * 5) % 11
    return item(
        f"If {n1} notebooks cost ${n1 * p}, how much do {n2} notebooks cost, in dollars?",
        f"{n1} ta daftar {n1 * p} dollar tursa, {n2} ta daftar necha dollar turadi?",
        str(n2 * p),
        f"One notebook costs {n1 * p} ÷ {n1} = {p}. Then {n2} × {p} = {n2 * p}.",
        f"Bitta daftar {n1 * p} ÷ {n1} = {p}. Unda {n2} × {p} = {n2 * p}.",
        c_num(n2 * p),
    )


def a_total(j: int) -> dict:
    a = 1 + j % 6
    b = a + 1 + (j * 3) % 5
    unit = 2 + (j * 7) % 11
    return item(
        f"Two quantities are in the ratio {a}:{b}. The larger quantity is {b * unit}. What is the sum of the two quantities?",
        f"Ikki miqdor {a}:{b} nisbatda. Kattasi {b * unit}. Ikkala miqdor yig'indisi necha?",
        str((a + b) * unit),
        f"One share is {b * unit} ÷ {b} = {unit}. The sum is ({a} + {b}) × {unit} = {(a + b) * unit}.",
        f"Bitta ulush {b * unit} ÷ {b} = {unit}. Yig'indi ({a} + {b}) × {unit} = {(a + b) * unit}.",
        c_num((a + b) * unit),
    )


def a_three(j: int) -> dict:
    a, b, c = pick(((2, 3, 5), (1, 2, 3), (3, 4, 5), (2, 5, 7), (1, 3, 4), (4, 5, 6), (3, 5, 8)), j)
    unit = 2 + (j * 3) % 13
    total = (a + b + c) * unit
    return item(
        f"Three parts are in the ratio {a}:{b}:{c} and add up to {total}. What is the middle part?",
        f"Uch qism {a}:{b}:{c} nisbatda va yig'indisi {total}. O'rtancha qism necha?",
        str(b * unit),
        f"There are {a + b + c} shares, so one share is {total} ÷ {a + b + c} = {unit}. The middle part is {b} × {unit} = {b * unit}.",
        f"Jami {a + b + c} ulush, bitta ulush {total} ÷ {a + b + c} = {unit}. O'rtancha qism {b} × {unit} = {b * unit}.",
        c_num(b * unit),
    )


def a_time(j: int) -> dict:
    v = 4 + j % 5
    t1 = 50 + 10 * (j % 6)
    d2 = v * (100 + 50 * ((j * 3) % 7))
    t2 = sp.Rational(d2, v)
    return item(
        f"A runner covers {v * t1} meters in {t1} seconds. At the same rate, how many seconds does it take to cover {d2} meters?",
        f"Yuguruvchi {t1} sekundda {v * t1} metr yuguradi. Shu tezlikda {d2} metrni necha sekundda yuguradi?",
        num(t2),
        f"The rate is {v * t1} ÷ {t1} = {v} m/s. Time = {d2} ÷ {v} = {num(t2)} seconds.",
        f"Tezlik {v * t1} ÷ {t1} = {v} m/s. Vaqt = {d2} ÷ {v} = {num(t2)} sekund.",
        c_num(t2),
    )


def b_ratio(k: int) -> dict:
    return staged(k, (g_ratio, a_unit), (a_scale, a_total), (a_three, a_time))


# 1.7 Proportions, direct and inverse --------------------------------------


def v_prop(j: int) -> dict:
    return g_prop(4 * (j // 3) + j % 3)


def v_painters(j: int) -> dict:
    return g_prop(4 * j + 3)


def v_direct(j: int) -> dict:
    x1 = 2 + j % 6
    k = pick((3, 5, sp.Rational(3, 2), 4, 6, sp.Rational(5, 2), 7), j, 2)
    if isinstance(k, sp.Rational) and k.q == 2 and x1 % 2:
        x1 += 1
    x2 = x1 + 2 + (j * 3) % 7
    y1, y2 = k * x1, k * x2
    return item(
        f"y varies directly with x, and y = {num(y1)} when x = {x1}. What is y when x = {x2}?",
        f"y x ga to'g'ri proporsional va x = {x1} bo'lganda y = {num(y1)}. x = {x2} bo'lganda y necha?",
        num(y2),
        f"Direct variation: y = kx with k = {num(y1)}/{x1} = {num(k)}. So y = {num(k)} × {x2} = {num(y2)}.",
        f"To'g'ri proporsionallik: y = kx, k = {num(y1)}/{x1} = {num(k)}. Demak y = {num(k)} × {x2} = {num(y2)}.",
        c_num(y2),
    )


def v_inverse(j: int) -> dict:
    x1 = 2 + j % 7
    y1 = 3 + (j * 5) % 10
    product = x1 * y1
    divisors = [d for d in range(2, product + 1) if product % d == 0 and d != x1]
    x2 = divisors[(j * 3) % len(divisors)]
    y2 = sp.Rational(product, x2)
    return item(
        f"y varies inversely with x, and y = {y1} when x = {x1}. What is y when x = {x2}?",
        f"y x ga teskari proporsional va x = {x1} bo'lganda y = {y1}. x = {x2} bo'lganda y necha?",
        num(y2),
        f"Inverse variation: xy stays the same, {x1} × {y1} = {product}. So y = {product} ÷ {x2} = {num(y2)}.",
        f"Teskari proporsionallik: xy o'zgarmaydi, {x1} × {y1} = {product}. Demak y = {product} ÷ {x2} = {num(y2)}.",
        c_num(y2),
    )


def v_speed(j: int) -> dict:
    v1, v2 = pick(((60, 90), (40, 80), (50, 75), (60, 40), (80, 120), (45, 60), (90, 60), (30, 45)), j)
    t1 = 2 + j % 5
    t2 = sp.Rational(v1 * t1, v2)
    return item(
        f"At {v1} km per hour, a trip takes {t1} hours. How many hours does the same trip take at {v2} km per hour?",
        f"Soatiga {v1} km tezlikda yo'l {t1} soat oladi. Xuddi shu yo'l soatiga {v2} km tezlikda necha soat oladi?",
        num(t2),
        f"Speed and time are inversely proportional: distance = {v1} × {t1} = {v1 * t1} km. Time = {v1 * t1} ÷ {v2} = {num(t2)} hours.",
        f"Tezlik va vaqt teskari proporsional: masofa = {v1} × {t1} = {v1 * t1} km. Vaqt = {v1 * t1} ÷ {v2} = {num(t2)} soat.",
        c_num(t2),
    )


def v_binom(j: int) -> dict:
    d, e = pick(((5, 3), (7, 2), (3, 4), (5, 2), (4, 3), (7, 5), (9, 4), (2, 3)), j)
    m = 1 + (j // 8) % 3 + (j % 2)
    c = e * m
    b = (j * 5) % 13 - 6
    if b == 0:
        b = 4
    t = m * d
    x0 = t - b
    return item(
        f"Solve ({poly(X + b)})/{c} = {d}/{e}.",
        f"({poly(X + b)})/{c} = {d}/{e} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Cross-multiply: {e}({poly(X + b)}) = {c * d}, so {poly(X + b)} = {t} and x = {num(x0)}.",
        f"Ayqash ko'paytiring: {e}({poly(X + b)}) = {c * d}, demak {poly(X + b)} = {t} va x = {num(x0)}.",
        c_num(x0),
    )


def b_prop(k: int) -> dict:
    return staged(k, (v_prop, v_direct), (v_inverse, v_painters), (v_speed, v_binom))


# 3.5 Equivalent expressions -----------------------------------------------


def e_combine(j: int) -> dict:
    a = 2 + j % 7
    b = 1 + (j * 3) % 9
    c = pick((1, 3, 2, 5, 4), j)
    if c == a:
        c = a - 1
    d = (j * 5) % 11 - 5
    if d == 0 or d == -b:
        d = 6
    value = sp.expand(a * X + b - c * X + d)
    text = combo((a, "x"), (b, ""), (-c, "x"), (d, ""))
    return item(
        f"Simplify {text}.",
        f"{text} ni soddalashtiring.",
        poly(value),
        f"Combine the x terms ({a} {MINUS} {c} = {num(a - c)}) and the numbers ({b} {'+' if d > 0 else MINUS} {abs(d)} = {num(b + d)}): {poly(value)}.",
        f"x li hadlarni ({a} {MINUS} {c} = {num(a - c)}) va sonlarni ({b} {'+' if d > 0 else MINUS} {abs(d)} = {num(b + d)}) birlashtiring: {poly(value)}.",
        c_expr(value),
    )


def e_two(j: int) -> dict:
    a = 2 + j % 5
    b = (j * 3) % 9 - 4
    c = 1 + (j * 2) % 4
    d = (j * 5) % 7 - 3
    if b == 0:
        b = 2
    if d == 0:
        d = -1
    value = sp.expand(a * (X + b) - c * (X + d))
    lead = "" if c == 1 else str(c)
    text = f"{a}({poly(X + b)}) {MINUS} {lead}({poly(X + d)})"
    return item(
        f"Simplify {text}.",
        f"{text} ni soddalashtiring.",
        poly(value),
        f"Distribute, minding the minus sign: {combo((a, 'x'), (a * b, ''), (-c, 'x'), (-c * d, ''))} = {poly(value)}.",
        f"Qavslarni oching, minus ishorasiga e'tibor bering: {combo((a, 'x'), (a * b, ''), (-c, 'x'), (-c * d, ''))} = {poly(value)}.",
        c_expr(value),
    )


def e_k(j: int) -> dict:
    a = 2 + j % 7
    k = (j * 3) % 13 - 6
    if k == 0:
        k = 5
    return item(
        f"For what value of k is {a}(x + k) equivalent to {poly(a * X + a * k)} for all x?",
        f"k ning qanday qiymatida {a}(x + k) barcha x uchun {poly(a * X + a * k)} ga teng kuchli bo'ladi?",
        num(k),
        f"{a}(x + k) = {a}x + {a}k. Match the constants: {a}k = {num(a * k)}, so k = {num(k)}.",
        f"{a}(x + k) = {a}x + {a}k. Ozod hadlarni tenglang: {a}k = {num(a * k)}, demak k = {num(k)}.",
        c_num(k),
    )


def e_square(j: int) -> dict:
    a = 1 + j % 5
    b = pick((3, -2, 5, -4, 1, -3, 6, -5, 2, -1), j)
    inner = poly(a * X + b)
    return item(
        f"For what value of k is ({inner})² equivalent to {num(a * a) if a != 1 else ''}x² + kx + {b * b} for all x?",
        f"k ning qanday qiymatida ({inner})² barcha x uchun {num(a * a) if a != 1 else ''}x² + kx + {b * b} ga teng kuchli bo'ladi?",
        num(2 * a * b),
        f"(px + q)² = p²x² + 2pqx + q². Here the middle coefficient is 2 × {a} × {par(b)} = {num(2 * a * b)}.",
        f"(px + q)² = p²x² + 2pqx + q². Bu yerda o'rta koeffitsient 2 × {a} × {par(b)} = {num(2 * a * b)}.",
        c_num(2 * a * b),
    )


def e_value(j: int) -> dict:
    a = 1 + j % 5
    b = (j * 3) % 11 - 5
    c = (j * 7) % 17 - 3
    m = pick((2, 3, -3, 4, 5, -2), j)
    left = poly(a * X + b)
    target = poly(m * (a * X + b))
    return item(
        f"If {left} = {num(c)}, what is the value of {target}?",
        f"Agar {left} = {num(c)} bo'lsa, {target} ning qiymati necha?",
        num(m * c),
        f"{target} = {num(m)}({left}). So its value is {num(m)} × {par(c)} = {num(m * c)}. No need to find x.",
        f"{target} = {num(m)}({left}). Demak uning qiymati {num(m)} × {par(c)} = {num(m * c)}. x ni topish shart emas.",
        c_num(m * c),
    )


def b_equiv(k: int) -> dict:
    return staged(k, (g_equiv, e_combine), (e_two, e_k), (e_square, e_value))


# 3.7 Radical equations and rational exponents -----------------------------

POWERS = ((4, 2), (9, 2), (16, 2), (25, 2), (8, 3), (27, 3), (64, 3), (16, 4), (81, 4), (32, 5), (125, 3), (36, 2))


def _root(base: int, q: int) -> int:
    r = round(base ** (1 / q))
    if r**q != base:
        raise AssertionError(f"{base} is not a perfect {q}th power")
    return r


def x_pow(j: int) -> dict:
    base, q = pick(POWERS, j)
    p = 1 + (j // 12) % 3
    r = _root(base, q)
    value = r**p
    return item(
        f"Evaluate {base}^({p}/{q}).",
        f"{base}^({p}/{q}) ni hisoblang.",
        str(value),
        f"Take the {q}th root first: {base}^(1/{q}) = {r}." + (f" Then raise to the power {p}: {r}^{p} = {value}." if p > 1 else ""),
        f"Avval {q}-darajali ildiz: {base}^(1/{q}) = {r}." + (f" So'ng {p}-darajaga: {r}^{p} = {value}." if p > 1 else ""),
        c_num(value),
    )


def x_negpow(j: int) -> dict:
    base, q = pick(POWERS, j, 5)
    p = 1 + (j // 12) % 2
    r = _root(base, q)
    value = sp.Rational(1, r**p)
    return item(
        f"Evaluate {base}^({MINUS}{p}/{q}).",
        f"{base}^({MINUS}{p}/{q}) ni hisoblang.",
        num(value),
        f"A negative exponent means the reciprocal: 1/{base}^({p}/{q}) = 1/{r}^{p} = {num(value)}.",
        f"Manfiy daraja — teskari son: 1/{base}^({p}/{q}) = 1/{r}^{p} = {num(value)}.",
        c_num(value),
    )


def x_coef(j: int) -> dict:
    a = 2 + j % 5
    r = 2 + (j * 3) % 9
    x0 = (j * 5) % 13 - 3
    b = r * r - a * x0
    inside = poly(a * X + b)
    return item(
        f"Solve √({inside}) = {r}.",
        f"√({inside}) = {r} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Square both sides: {inside} = {r * r}, so {a}x = {num(r * r - b)} and x = {num(x0)}. Check: √{r * r} = {r}.",
        f"Ikki tomonni kvadratga ko'taring: {inside} = {r * r}, demak {a}x = {num(r * r - b)} va x = {num(x0)}. Tekshiruv: √{r * r} = {r}.",
        c_num(x0),
    )


def x_frac_exp(j: int) -> dict:
    r = 2 + j % 4
    p, q = pick(((3, 2), (2, 3), (3, 4), (5, 2), (4, 3)), j, 3)
    if r**p > 1000:
        r = 2
    v, x0 = r**p, r**q
    return item(
        f"Solve x^({p}/{q}) = {v} for x > 0.",
        f"x > 0 uchun x^({p}/{q}) = {v} tenglamasini yeching.",
        f"x = {x0}",
        f"Raise both sides to the power {q}/{p}: x = {v}^({q}/{p}). {v} = {r}^{p}, so x = {r}^{q} = {x0}.",
        f"Ikki tomonni {q}/{p} darajaga ko'taring: x = {v}^({q}/{p}). {v} = {r}^{p}, demak x = {r}^{q} = {x0}.",
        c_num(x0),
    )


def x_extr(j: int) -> dict:
    # At the answer r the root equals s; the other root of the squared
    # equation gives the right side 1 − s, which is negative once s ≥ 2.
    s = 2 + j % 5
    b = 1 + (j * 3) % 6
    r = s + b
    a = s * s - r
    other = 2 * b + 1 - r
    left, right = poly(X + a), poly(X - b)
    return item(
        f"Solve √({left}) = {right}.",
        f"√({left}) = {right} tenglamasini yeching.",
        f"x = {r}",
        f"Square: {left} = ({right})², so {poly(sp.expand((X - b) ** 2 - X - a))} = 0 and x = {r} or x = {num(other)}. "
        f"Check: x = {num(other)} makes the right side {num(other - b)}, negative, so it is extraneous. Only x = {r} works.",
        f"Kvadratga ko'taring: {left} = ({right})², ya'ni {poly(sp.expand((X - b) ** 2 - X - a))} = 0, x = {r} yoki x = {num(other)}. "
        f"Tekshiruv: x = {num(other)} da o'ng tomon {num(other - b)}, manfiy — chet ildiz. Faqat x = {r}.",
        c_num(r),
    )


def b_radical(k: int) -> dict:
    return staged(k, (g_radical, x_pow), (x_coef, x_frac_exp), (x_extr, x_negpow))


# 6.3 By hand, then Desmos -------------------------------------------------


def h_frac(j: int) -> dict:
    a, b = pick(((3, 4), (2, 3), (5, 6), (3, 8), (4, 5), (7, 10), (5, 12), (2, 9)), j)
    n = b * (2 + (j * 3) % 9)
    value = sp.Rational(a, b) * n
    return item(
        f"Without a calculator, evaluate {a}/{b} × {n}.",
        f"Kalkulyatorsiz hisoblang: {a}/{b} × {n}.",
        num(value),
        f"Divide first, then multiply: {n} ÷ {b} = {n // b}, and {n // b} × {a} = {num(value)}.",
        f"Avval bo'ling, keyin ko'paytiring: {n} ÷ {b} = {n // b}, {n // b} × {a} = {num(value)}.",
        c_num(value),
    )


def h_dec(j: int) -> dict:
    coef = pick((sp.Rational(1, 4), sp.Rational(1, 2), sp.Rational(3, 4), sp.Rational(1, 5), sp.Rational(3, 2), sp.Rational(2, 5)), j)
    x0 = coef.q * (1 + (j * 3) % 9)
    b = 1 + (j * 5) % 12
    c = coef * x0 + b
    return item(
        f"Solve {dec(coef)}x + {b} = {num(c)}.",
        f"{dec(coef)}x + {b} = {num(c)} tenglamasini yeching.",
        f"x = {x0}",
        f"Subtract {b}: {dec(coef)}x = {num(c - b)}. {dec(coef)} = {num(coef)}, so x = {num(c - b)} × {num(1 / coef)} = {x0}.",
        f"{b} ni ayiring: {dec(coef)}x = {num(c - b)}. {dec(coef)} = {num(coef)}, demak x = {num(c - b)} × {num(1 / coef)} = {x0}.",
        c_num(x0),
    )


def h_meet(j: int) -> dict:
    x0 = (j * 3) % 11 - 4
    m1 = pick((2, 3, 1, -1, 4), j)
    m2 = pick((-1, -2, 3, 2, -3), j, 2)
    if m1 == m2:
        m2 = -m1 - 1
    y0 = (j * 5) % 9 - 3
    l1, l2 = poly(m1 * X + y0 - m1 * x0), poly(m2 * X + y0 - m2 * x0)
    return item(
        f"The lines y = {l1} and y = {l2} intersect at one point. What is the x-coordinate of that point?",
        f"y = {l1} va y = {l2} to'g'ri chiziqlari bitta nuqtada kesishadi. Shu nuqtaning x koordinatasi necha?",
        num(x0),
        f"Set the right sides equal: {l1} = {l2}, so x = {num(x0)}. In Desmos, type both lines and tap the crossing point.",
        f"O'ng tomonlarni tenglang: {l1} = {l2}, demak x = {num(x0)}. Desmos'da ikkala chiziqni yozib, kesishish nuqtasini bosing.",
        c_num(x0),
    )


def h_count(j: int) -> dict:
    h = (j * 3) % 9 - 4
    shift = pick((0, 4, -9, 1, -1, 0, 9, -4), j)
    expr = sp.expand((X - h) ** 2 + shift)
    count = 1 if shift == 0 else (2 if shift < 0 else 0)
    disc = sp.Poly(expr, X).discriminant()
    words = {0: "no real solutions", 1: "one real solution", 2: "two real solutions"}
    words_uz = {0: "haqiqiy yechim yo'q", 1: "bitta haqiqiy yechim", 2: "ikkita haqiqiy yechim"}
    return item(
        f"How many real solutions does the equation {poly(expr)} = 0 have?",
        f"{poly(expr)} = 0 tenglamasi nechta haqiqiy yechimga ega?",
        str(count),
        f"The discriminant b² − 4ac is {num(disc)}, so there are {words[count]}. In Desmos, count where the parabola meets the x-axis.",
        f"Diskriminant b² − 4ac = {num(disc)}, demak {words_uz[count]}. Desmos'da parabola x o'qini necha joyda kesishini sanang.",
        c_num(count),
    )


def h_xint(j: int) -> dict:
    r = 1 + j % 9
    s = 1 + (j * 4) % 7
    if r == s:
        s += 1
    expr = sp.expand((X - r) * (X + s))
    return item(
        f"What is the positive x-intercept of the graph of y = {poly(expr)}?",
        f"y = {poly(expr)} grafigining musbat x-kesishmasi (x o'qini kesish nuqtasi) necha?",
        str(r),
        f"Factor: {poly(expr)} = ({poly(X - r)})({poly(X + s)}). The zeros are {r} and {MINUS}{s}; the positive one is {r}.",
        f"Ko'paytuvchilarga ajrating: {poly(expr)} = ({poly(X - r)})({poly(X + s)}). Nollari {r} va {MINUS}{s}; musbati {r}.",
        c_num(r),
    )


def b_hand(k: int) -> dict:
    return staged(k, (g_hand, h_frac), (h_dec, h_meet), (h_count, h_xint))


# 1.1 Integers and absolute value ------------------------------------------


def i_ops(j: int) -> dict:
    a = (j * 7) % 19 - 9
    b = (j * 5) % 17 - 8
    c = (j * 3) % 13 - 6
    if b == 0:
        b = -3
    value = a - b + c
    text = f"{num(a)} {MINUS} {par(b)} + {par(c)}"
    return item(
        f"Evaluate {text}.",
        f"{text} ning qiymatini toping.",
        num(value),
        f"Subtracting {par(b)} is adding {num(-b)}: {num(a)} + {par(-b)} + {par(c)} = {num(value)}.",
        f"{par(b)} ni ayirish — {num(-b)} ni qo'shish: {num(a)} + {par(-b)} + {par(c)} = {num(value)}.",
        c_num(value),
    )


def i_absexpr(j: int) -> dict:
    a = 2 + j % 9
    b = 5 + (j * 3) % 12
    c = (j * 7) % 11 - 5
    if c == 0:
        c = -4
    value = abs(a - b) - abs(c)
    text = f"|{a} {MINUS} {b}| {MINUS} |{num(c)}|"
    return item(
        f"Evaluate {text}.",
        f"{text} ning qiymatini toping.",
        num(value),
        f"Work inside the bars first: |{num(a - b)}| = {abs(a - b)} and |{num(c)}| = {abs(c)}. Then {abs(a - b)} {MINUS} {abs(c)} = {num(value)}.",
        f"Avval modul ichini hisoblang: |{num(a - b)}| = {abs(a - b)} va |{num(c)}| = {abs(c)}. So'ng {abs(a - b)} {MINUS} {abs(c)} = {num(value)}.",
        c_num(value),
    )


def i_temp(j: int) -> dict:
    start = -(2 + j % 12)
    up = 5 + (j * 3) % 12
    down = 2 + (j * 5) % 9
    end = start + up - down
    return item(
        f"At 6 a.m. the temperature was {num(start)}°C. By noon it rose {up} degrees, and by evening it fell {down} degrees. What was the evening temperature, in °C?",
        f"Soat 6 da harorat {num(start)}°C edi. Tushgacha {up} gradus ko'tarildi, kechgacha {down} gradus tushdi. Kechqurun harorat necha °C?",
        num(end),
        f"{num(start)} + {up} {MINUS} {down} = {num(end)}.",
        f"{num(start)} + {up} {MINUS} {down} = {num(end)}.",
        c_num(end),
    )


def i_abs_eq(j: int) -> dict:
    a = (j * 3) % 13 - 6
    b = 2 + (j * 5) % 9
    larger = j % 2 == 0
    value = a + b if larger else a - b
    word, soz = ("larger", "kattasi") if larger else ("smaller", "kichigi")
    return item(
        f"The equation |{poly(X - a)}| = {b} has two solutions. What is the {word} one?",
        f"|{poly(X - a)}| = {b} tenglamasining ikki yechimi bor. Ularning {soz} necha?",
        num(value),
        f"{poly(X - a)} = {b} or {poly(X - a)} = {MINUS}{b}, so x = {num(a + b)} or x = {num(a - b)}. The {word} is {num(value)}.",
        f"{poly(X - a)} = {b} yoki {poly(X - a)} = {MINUS}{b}, demak x = {num(a + b)} yoki x = {num(a - b)}. {soz.capitalize()} {num(value)}.",
        c_num(value),
    )


def b_abs(k: int) -> dict:
    return staged(k, (g_abs,), (i_ops, i_absexpr), (i_temp, i_abs_eq))


# 1.3 Decimals -------------------------------------------------------------


def d_mult(j: int) -> dict:
    a = sp.Rational(pick((4, 12, 25, 6, 15, 8, 35, 2), j), 10)
    b = sp.Rational(pick((25, 5, 4, 15, 12, 75, 2, 45), j, 3), 100)
    if j % 2 == 0:
        value = a * b
        return item(
            f"Evaluate {dec(a)} × {dec(b)}.",
            f"{dec(a)} × {dec(b)} ni hisoblang.",
            dec(value),
            f"Multiply as whole numbers, then count decimal places: {dec(a)} × {dec(b)} = {dec(value)}.",
            f"Butun sonlardek ko'paytiring, so'ng o'nli xonalarni sanang: {dec(a)} × {dec(b)} = {dec(value)}.",
            c_num(value),
        )
    q = 2 + (j * 3) % 30
    top = q * b
    return item(
        f"Evaluate {dec(top)} ÷ {dec(b)}.",
        f"{dec(top)} ÷ {dec(b)} ni hisoblang.",
        str(q),
        f"Move both decimal points {len(dec(b)) - 2} places right: {dec(top * 100)} ÷ {dec(b * 100)} = {q}.",
        f"Ikkala o'nli nuqtani {len(dec(b)) - 2} o'rin o'ngga suring: {dec(top * 100)} ÷ {dec(b * 100)} = {q}.",
        c_num(q),
    )


def d_mixed(j: int) -> dict:
    a = sp.Rational(pick((75, 5, 25, 4, 6, 35), j), 100 if j % 2 else 10)
    f = pick((sp.Rational(1, 8), sp.Rational(1, 4), sp.Rational(3, 5), sp.Rational(1, 20), sp.Rational(3, 8), sp.Rational(1, 2)), j, 5)
    value = a + f
    return item(
        f"Evaluate {dec(a)} + {fmt(f)}. Give the answer as a decimal.",
        f"{dec(a)} + {fmt(f)} ni hisoblang. Javobni o'nli kasr qilib yozing.",
        dec(value),
        f"{fmt(f)} = {dec(f)}, so {dec(a)} + {dec(f)} = {dec(value)}.",
        f"{fmt(f)} = {dec(f)}, demak {dec(a)} + {dec(f)} = {dec(value)}.",
        c_num(value, form="decimal"),
    )


def d_money(j: int) -> dict:
    book = sp.Rational(150 + 5 * ((j * 7) % 60), 100)
    pen = sp.Rational(45 + 5 * ((j * 3) % 20), 100)
    n, m = 2 + j % 3, 1 + (j // 3) % 4
    total = n * book + m * pen
    return item(
        f"A notebook costs ${dec(book)} and a pen costs ${dec(pen)}. How much do {n} notebooks and {m} pen{'s' if m > 1 else ''} cost, in dollars?",
        f"Daftar {dec(book)} dollar, ruchka {dec(pen)} dollar. {n} ta daftar va {m} ta ruchka necha dollar turadi?",
        dec(total),
        f"{n} × {dec(book)} = {dec(n * book)} and {m} × {dec(pen)} = {dec(m * pen)}. Total: {dec(total)}.",
        f"{n} × {dec(book)} = {dec(n * book)} va {m} × {dec(pen)} = {dec(m * pen)}. Jami: {dec(total)}.",
        c_num(total),
    )


def d_greater(j: int) -> dict:
    f = pick((sp.Rational(3, 8), sp.Rational(5, 8), sp.Rational(7, 20), sp.Rational(2, 5), sp.Rational(9, 25), sp.Rational(3, 4)), j)
    d = f + sp.Rational(pick((-5, 5, -2, 3, -15, 1), j, 5), 100)
    big = max(f, d)
    return item(
        f"Which is greater, {fmt(f)} or {dec(d)}? Give the greater value as a decimal.",
        f"Qaysi biri katta: {fmt(f)} yoki {dec(d)}? Kattasini o'nli kasr qilib yozing.",
        dec(big),
        f"{fmt(f)} = {dec(f)}. Compare {dec(f)} with {dec(d)}: the greater is {dec(big)}.",
        f"{fmt(f)} = {dec(f)}. {dec(f)} va {dec(d)} ni solishtiring: kattasi {dec(big)}.",
        c_num(big, form="decimal"),
    )


def b_decimals(k: int) -> dict:
    return staged(k, (g_decimals,), (d_mult, d_mixed), (d_money, d_greater))


# 1.5 Percent change -------------------------------------------------------


def pc_sale(j: int) -> dict:
    price = 20 * (2 + j % 9)
    off = pick((25, 10, 20, 15, 30, 40, 5), j)
    final = price * sp.Rational(100 - off, 100)
    return item(
        f"A jacket that costs ${price} is on sale for {off}% off. What is the sale price, in dollars?",
        f"{price} dollarlik kurtka {off}% chegirmada. Chegirmadagi narx necha dollar?",
        num(final),
        f"Paying {100 - off}% of the price: {price} × {dec(sp.Rational(100 - off, 100))} = {num(final)}.",
        f"Narxning {100 - off}% i to'lanadi: {price} × {dec(sp.Rational(100 - off, 100))} = {num(final)}.",
        c_num(final),
    )


def pc_original(j: int) -> dict:
    up = pick((20, 25, 10, 50, 15, 40), j)
    original = 20 * (2 + (j * 3) % 11)
    new = original * sp.Rational(100 + up, 100)
    return item(
        f"After a {up}% increase, a price is ${num(new)}. What was the original price, in dollars?",
        f"{up}% oshgandan keyin narx {num(new)} dollar bo'ldi. Dastlabki narx necha dollar edi?",
        str(original),
        f"New = original × {dec(sp.Rational(100 + up, 100))}, so original = {num(new)} ÷ {dec(sp.Rational(100 + up, 100))} = {original}. Do not subtract {up}% of the new price.",
        f"Yangi = dastlabki × {dec(sp.Rational(100 + up, 100))}, demak dastlabki = {num(new)} ÷ {dec(sp.Rational(100 + up, 100))} = {original}. Yangi narxdan {up}% ayirmang.",
        c_num(original),
    )


def pc_compound(j: int) -> dict:
    start = 1000 * (1 + j % 9)
    rate = pick((10, 20, 5, 50), j, 3)
    years = 2 + (j // 4) % 2
    value = start * sp.Rational(100 + rate, 100) ** years
    return item(
        f"A population of {start} grows by {rate}% each year. What is the population after {years} years?",
        f"{start} kishilik aholi har yili {rate}% ga o'sadi. {years} yildan keyin aholi necha kishi?",
        num(value),
        f"Each year multiplies by {dec(sp.Rational(100 + rate, 100))}: {start} × {dec(sp.Rational(100 + rate, 100))}^{years} = {num(value)}.",
        f"Har yili {dec(sp.Rational(100 + rate, 100))} ga ko'paytiriladi: {start} × {dec(sp.Rational(100 + rate, 100))}^{years} = {num(value)}.",
        c_num(value),
    )


def pc_net(j: int) -> dict:
    p = pick((20, 10, 30, 25, 50, 40), j)
    factor = sp.Rational(100 + p, 100) * sp.Rational(100 - p, 100)
    drop = (1 - factor) * 100
    return item(
        f"A price rises by {p}% and then falls by {p}%. By what percent is the final price lower than the original?",
        f"Narx {p}% ga oshib, so'ng {p}% ga tushdi. Oxirgi narx dastlabkisidan necha foiz past?",
        pct(drop),
        f"Multiply: {dec(sp.Rational(100 + p, 100))} × {dec(sp.Rational(100 - p, 100))} = {dec(factor)}. The price is {pct(factor * 100)} of the original, so it is {pct(drop)} lower, not 0%.",
        f"Ko'paytiring: {dec(sp.Rational(100 + p, 100))} × {dec(sp.Rational(100 - p, 100))} = {dec(factor)}. Narx dastlabkining {pct(factor * 100)} i, demak {pct(drop)} past — 0% emas.",
        c_num(drop, percent=True),
    )


def b_change(k: int) -> dict:
    return staged(k, (g_change,), (pc_sale, pc_original), (pc_compound, pc_net))


# 1.8 Exponent rules -------------------------------------------------------


def ex_div(j: int) -> dict:
    base = 2 + j % 6
    n = 1 + (j // 6) % 4
    m = n + 1 + (j * 3) % 3
    value = base ** (m - n)
    return item(
        f"Evaluate {base}^{m} ÷ {base}^{n}.",
        f"{base}^{m} ÷ {base}^{n} ning qiymatini toping.",
        str(value),
        f"Same base: subtract the exponents. {base}^{m - n} = {value}.",
        f"Asos bir xil: ko'rsatkichlarni ayiring. {base}^{m - n} = {value}.",
        c_num(value),
    )


def ex_zero(j: int) -> dict:
    base = 2 + j % 9
    m = 1 + (j // 9) % 2
    value = 1 + sp.Rational(1, base**m)
    return item(
        f"Evaluate {base}^0 + {base}^({MINUS}{m}).",
        f"{base}^0 + {base}^({MINUS}{m}) ning qiymatini toping.",
        num(value),
        f"Any nonzero number to the 0 is 1, and {base}^({MINUS}{m}) = 1/{base**m}. So 1 + 1/{base**m} = {num(value)}.",
        f"Noldan farqli sonning 0-darajasi 1, {base}^({MINUS}{m}) = 1/{base**m}. Demak 1 + 1/{base**m} = {num(value)}.",
        c_num(value),
    )


def ex_solve(j: int) -> dict:
    base = pick((2, 3, 5, 10), j)
    b = 1 + j % 5
    c = b + 2 + (j * 3) % 7
    return item(
        f"If {base}^x × {base}^{b} = {base}^{c}, what is x?",
        f"Agar {base}^x × {base}^{b} = {base}^{c} bo'lsa, x necha?",
        str(c - b),
        f"Same base: x + {b} = {c}, so x = {c - b}.",
        f"Asos bir xil: x + {b} = {c}, demak x = {c - b}.",
        c_num(c - b),
    )


def ex_base(j: int) -> dict:
    p = pick((2, 3), j)
    a, c = pick(((2, 3), (3, 2), (2, 5), (4, 3), (3, 4), (2, 1)), j, 5)
    n = a * (1 + (j // 6) % 3)
    if (c * n) % a:
        n = a
    x = sp.Rational(c * n, a)
    return item(
        f"If {p**a}^x = {p**c}^{n}, what is x?",
        f"Agar {p**a}^x = {p**c}^{n} bo'lsa, x necha?",
        num(x),
        f"Write both with base {p}: {p}^({a}x) = {p}^({c * n}). So {a}x = {c * n} and x = {num(x)}.",
        f"Ikkalasini {p} asosga keltiring: {p}^({a}x) = {p}^({c * n}). Demak {a}x = {c * n} va x = {num(x)}.",
        c_num(x),
    )


def b_exp(k: int) -> dict:
    return staged(k, (g_exp,), (ex_div, ex_zero), (ex_solve, ex_base))


# 2.5 From a sentence to an equation ---------------------------------------


def w_consec(j: int) -> dict:
    first = (j * 7) % 40 + 3
    total = 3 * first + 3
    return item(
        f"The sum of three consecutive integers is {total}. What is the largest of the three?",
        f"Ketma-ket uchta butun sonning yig'indisi {total}. Ularning eng kattasi necha?",
        str(first + 2),
        f"Call them n, n + 1, n + 2: 3n + 3 = {total}, so n = {first}. The largest is {first + 2}.",
        f"Ularni n, n + 1, n + 2 deb oling: 3n + 3 = {total}, demak n = {first}. Eng kattasi {first + 2}.",
        c_num(first + 2),
    )


def w_age(j: int) -> dict:
    younger = 8 + (j * 3) % 15
    gap = 2 + j % 9
    total = 2 * younger + gap
    return item(
        f"Ali is {gap} years older than Vali. Together their ages add up to {total}. How old is Vali?",
        f"Ali Validan {gap} yosh katta. Ularning yoshlari yig'indisi {total}. Vali necha yoshda?",
        str(younger),
        f"Let Vali be v: v + (v + {gap}) = {total}, so 2v = {total - gap} and v = {younger}.",
        f"Vali yoshi v bo'lsin: v + (v + {gap}) = {total}, demak 2v = {total - gap} va v = {younger}.",
        c_num(younger),
    )


def w_plans(j: int) -> dict:
    base_a = 10 + 5 * (j % 5)
    extra = pick((sp.Rational(1, 10), sp.Rational(1, 20), sp.Rational(1, 4), sp.Rational(1, 5)), j, 3)
    texts = 20 * (3 + (j * 3) % 12)
    base_b = base_a + extra * texts
    return item(
        f"Plan A costs ${base_a} a month plus ${dec(extra)} per text. Plan B costs ${dec(base_b)} a month with free texts. For how many texts do the two plans cost the same?",
        f"A tarif oyiga {base_a} dollar va har SMS uchun {dec(extra)} dollar. B tarif oyiga {dec(base_b)} dollar, SMS bepul. Nechta SMS da ikki tarif narxi teng bo'ladi?",
        str(texts),
        f"{base_a} + {dec(extra)}t = {dec(base_b)}, so {dec(extra)}t = {dec(base_b - base_a)} and t = {texts}.",
        f"{base_a} + {dec(extra)}t = {dec(base_b)}, demak {dec(extra)}t = {dec(base_b - base_a)} va t = {texts}.",
        c_num(texts),
    )


def w_rect(j: int) -> dict:
    w = 3 + (j * 3) % 14
    m = 2 + j % 2
    plus = 1 + (j * 5) % 6
    length = m * w + plus
    perim = 2 * (w + length)
    times = "twice" if m == 2 else "three times"
    times_uz = "ikki baravaridan" if m == 2 else "uch baravaridan"
    return item(
        f"A rectangle's length is {plus} more than {times} its width. Its perimeter is {perim}. What is its width?",
        f"To'g'ri to'rtburchakning bo'yi enining {times_uz} {plus} ga ko'p. Perimetri {perim}. Eni necha?",
        str(w),
        f"Width w, length {m}w + {plus}: 2(w + {m}w + {plus}) = {perim}, so {2 * (m + 1)}w + {2 * plus} = {perim} and w = {w}.",
        f"Eni w, bo'yi {m}w + {plus}: 2(w + {m}w + {plus}) = {perim}, demak {2 * (m + 1)}w + {2 * plus} = {perim} va w = {w}.",
        c_num(w),
    )


def b_words(k: int) -> dict:
    return staged(k, (g_words,), (w_consec, w_age), (w_plans, w_rect))


# 3.8 Exponential change and a nonlinear system ----------------------------


def eg_rate(j: int) -> dict:
    start = 1000 * (1 + j % 8)
    rate = pick((5, 10, 20, 4), j, 3)
    years = 2
    up = j % 2 == 0
    factor = sp.Rational(100 + rate, 100) if up else sp.Rational(100 - rate, 100)
    value = start * factor**years
    what, nima = ("grows", "o'sadi") if up else ("shrinks", "kamayadi")
    return item(
        f"A quantity of {start} {what} by {rate}% each year. What is it after {years} years?",
        f"{start} miqdor har yili {rate}% ga {nima}. {years} yildan keyin u necha bo'ladi?",
        dec(value),
        f"Multiply by {dec(factor)} each year: {start} × {dec(factor)}² = {dec(value)}.",
        f"Har yili {dec(factor)} ga ko'paytiring: {start} × {dec(factor)}² = {dec(value)}.",
        c_num(value),
    )


def eg_half(j: int) -> dict:
    start = 32 * (1 + j % 10)
    period = 2 + j % 5
    halves = 1 + (j // 3) % 4
    value = sp.Rational(start, 2**halves)
    return item(
        f"A substance loses half its mass every {period} hours. Starting with {start} grams, how many grams remain after {period * halves} hours?",
        f"Modda har {period} soatda massasining yarmini yo'qotadi. {start} grammdan boshlansa, {period * halves} soatdan keyin necha gramm qoladi?",
        num(value),
        f"{period * halves} hours is {halves} half-li{'fe' if halves == 1 else 'ves'}: {start} × (1/2)^{halves} = {num(value)}.",
        f"{period * halves} soat — {halves} ta yarim yemirilish davri: {start} × (1/2)^{halves} = {num(value)}.",
        c_num(value),
    )


def eg_system(j: int) -> dict:
    r = 1 + j % 6
    s = 1 + (j * 3) % 7
    if r == s:
        s += 1
    slope, cut = r - s, r * s
    line = poly(slope * X + cut)
    return item(
        f"The graphs of y = x² and y = {line} intersect at two points. What is the larger x-coordinate?",
        f"y = x² va y = {line} grafiklari ikki nuqtada kesishadi. Kattaroq x koordinata necha?",
        str(max(r, -s)),
        f"Set x² = {line}: {poly(X**2 - slope * X - cut)} = 0, so ({poly(X - r)})({poly(X + s)}) = 0 and x = {r} or x = {MINUS}{s}. The larger is {max(r, -s)}.",
        f"x² = {line} deb tenglang: {poly(X**2 - slope * X - cut)} = 0, ya'ni ({poly(X - r)})({poly(X + s)}) = 0, x = {r} yoki x = {MINUS}{s}. Kattasi {max(r, -s)}.",
        c_num(max(r, -s)),
    )


def eg_factor(j: int) -> dict:
    a = 100 * (2 + j % 9)
    rate = pick((4, 6, 3, 8, 12, 15, 2, 25), j)
    up = j % 3 != 2
    factor = sp.Rational(100 + rate, 100) if up else sp.Rational(100 - rate, 100)
    what, nima = ("increase", "oshadi") if up else ("decrease", "kamayadi")
    return item(
        f"The function f(t) = {a}({dec(factor)})^t models a value after t years. By what percent does the value {what} each year?",
        f"f(t) = {a}({dec(factor)})^t funksiyasi t yildan keyingi qiymatni beradi. Qiymat har yili necha foizga {nima}?",
        f"{rate}%",
        f"The growth factor is {dec(factor)} = 1 {'+' if up else MINUS} {dec(sp.Rational(rate, 100))}, so the yearly change is {rate}%.",
        f"O'sish koeffitsienti {dec(factor)} = 1 {'+' if up else MINUS} {dec(sp.Rational(rate, 100))}, demak yillik o'zgarish {rate}%.",
        c_num(rate, percent=True),
    )


def b_exp_growth(k: int) -> dict:
    return staged(k, (g_exp_growth,), (eg_rate, eg_half), (eg_system, eg_factor))


# 4.3 Mean, median, mode, range --------------------------------------------


def st_missing(j: int) -> dict:
    values = [8 + (j * 3) % 15, 5 + (j * 7) % 20, 10 + (j * 5) % 12]
    mean = 10 + (j * 2) % 9
    fourth = 4 * mean - sum(values)
    if fourth < 0:
        mean += 5
        fourth = 4 * mean - sum(values)
    return item(
        f"The mean of four numbers is {mean}. Three of them are {values[0]}, {values[1]}, and {values[2]}. What is the fourth number?",
        f"To'rtta sonning o'rta arifmetigi {mean}. Ulardan uchtasi {values[0]}, {values[1]} va {values[2]}. To'rtinchisi necha?",
        str(fourth),
        f"The four numbers add to 4 × {mean} = {4 * mean}. {4 * mean} {MINUS} {sum(values)} = {fourth}.",
        f"To'rtta son yig'indisi 4 × {mean} = {4 * mean}. {4 * mean} {MINUS} {sum(values)} = {fourth}.",
        c_num(fourth),
    )


def st_mode(j: int) -> dict:
    mode = 2 + j % 9
    others = [1 + (j * 3 + i * 5) % 12 for i in range(4)]
    others = [v if v != mode else v + 1 for v in others]
    data = others[:2] + [mode, mode, mode] + others[2:]
    order = (j * 7) % len(data)
    data = data[order:] + data[:order]
    shown = ", ".join(str(v) for v in data)
    return item(
        f"What is the mode of {shown}?",
        f"{shown} sonlarining modasi necha?",
        str(mode),
        f"The mode is the value that appears most often: {mode} appears 3 times.",
        f"Moda — eng ko'p uchraydigan qiymat: {mode} uch marta uchraydi.",
        c_num(mode),
    )


def st_add(j: int) -> dict:
    n = 4 + j % 4
    mean = 70 + (j * 3) % 15
    target = mean + 1 + j % 3
    score = target * (n + 1) - mean * n
    return item(
        f"The mean of {n} test scores is {mean}. What score on test {n + 1} would make the mean of all {n + 1} scores equal to {target}?",
        f"{n} ta test balining o'rta qiymati {mean}. {n + 1}-testda qancha ball olinsa, {n + 1} ta testning o'rtachasi {target} bo'ladi?",
        str(score),
        f"Now the total is {n} × {mean} = {mean * n}; it must become {n + 1} × {target} = {target * (n + 1)}. The new score is {target * (n + 1)} {MINUS} {mean * n} = {score}.",
        f"Hozir yig'indi {n} × {mean} = {mean * n}; u {n + 1} × {target} = {target * (n + 1)} bo'lishi kerak. Yangi ball {target * (n + 1)} {MINUS} {mean * n} = {score}.",
        c_num(score),
    )


def st_median_even(j: int) -> dict:
    data = sorted({2 + (j * 5 + i * 7) % 30 for i in range(6)})
    while len(data) < 6:
        data.append(data[-1] + 3)
    median = sp.Rational(data[2] + data[3], 2)
    order = [data[i] for i in (3, 0, 5, 1, 4, 2)]
    shown = ", ".join(str(v) for v in order)
    return item(
        f"What is the median of {shown}?",
        f"{shown} sonlarining medianasi necha?",
        num(median),
        f"Sorted: {', '.join(str(v) for v in data)}. With six values the median is the mean of the middle two: ({data[2]} + {data[3]})/2 = {num(median)}.",
        f"Tartiblangan: {', '.join(str(v) for v in data)}. Oltita qiymatda mediana o'rtadagi ikkitasining o'rtachasi: ({data[2]} + {data[3]})/2 = {num(median)}.",
        c_num(median),
    )


def b_stats(k: int) -> dict:
    return staged(k, (g_stats,), (st_missing, st_mode), (st_add, st_median_even))


# 4.5 Probability ----------------------------------------------------------


def pr_not(j: int) -> dict:
    red, blue, green = 2 + j % 9, 3 + (j * 3) % 8, 1 + (j * 5) % 7
    total = red + blue + green
    value = sp.Rational(total - red, total)
    return item(
        f"A bag has {red} red, {blue} blue, and {green} green marbles. One marble is drawn at random. What is the probability that it is not red?",
        f"Qopda {red} qizil, {blue} ko'k va {green} yashil shar bor. Tasodifan bitta olinadi. Uning qizil bo'lmaslik ehtimoli necha?",
        num(value),
        f"Not red means blue or green: {blue + green} of {total}, so {blue + green}/{total} = {num(value)}. Or 1 {MINUS} {red}/{total}.",
        f"Qizil emas — ko'k yoki yashil: {total} tadan {blue + green} tasi, {blue + green}/{total} = {num(value)}. Yoki 1 {MINUS} {red}/{total}.",
        c_num(value),
    )


def pr_coin_die(j: int) -> dict:
    k = 1 + j % 5
    value = sp.Rational(1, 2) * sp.Rational(6 - k, 6)
    return item(
        f"A fair coin is flipped and a fair six-sided die is rolled. What is the probability of getting heads and a number greater than {k}?",
        f"Tanga tashlanadi va olti yoqli kubik otiladi. Gerb va {k} dan katta son chiqish ehtimoli necha?",
        num(value),
        f"The events are independent: P(heads) = 1/2 and P(greater than {k}) = {6 - k}/6. Multiply: {num(value)}.",
        f"Hodisalar bog'liq emas: P(gerb) = 1/2, P({k} dan katta) = {6 - k}/6. Ko'paytiring: {num(value)}.",
        c_num(value),
    )


def pr_table(j: int) -> dict:
    girls = 12 + (j * 3) % 10
    boys = 10 + (j * 5) % 12
    g_yes = 3 + (j * 7) % (girls - 3)
    b_yes = 2 + (j * 3) % (boys - 2)
    value = sp.Rational(g_yes, g_yes + b_yes)
    return item(
        f"A class has {girls} girls and {boys} boys. {g_yes} of the girls and {b_yes} of the boys wear glasses. A student who wears glasses is chosen at random. What is the probability that the student is a girl?",
        f"Sinfda {girls} qiz va {boys} o'g'il bola bor. Qizlardan {g_yes} tasi, o'g'il bolalardan {b_yes} tasi ko'zoynak taqadi. Ko'zoynakli o'quvchilardan biri tasodifan tanlanadi. Uning qiz bo'lish ehtimoli necha?",
        num(value),
        f"Only students with glasses count: {g_yes} + {b_yes} = {g_yes + b_yes}. Girls among them: {g_yes}. So {g_yes}/{g_yes + b_yes} = {num(value)}.",
        f"Faqat ko'zoynaklilar hisoblanadi: {g_yes} + {b_yes} = {g_yes + b_yes}. Ulardan qizlar {g_yes} ta. Demak {g_yes}/{g_yes + b_yes} = {num(value)}.",
        c_num(value),
    )


def pr_two_draws(j: int) -> dict:
    red = 3 + j % 6
    blue = 2 + (j * 3) % 7
    total = red + blue
    value = sp.Rational(red * (red - 1), total * (total - 1))
    return item(
        f"A bag has {red} red and {blue} blue marbles. Two marbles are drawn at random without replacement. What is the probability that both are red?",
        f"Qopda {red} qizil va {blue} ko'k shar bor. Qaytarmasdan tasodifan ikkita olinadi. Ikkalasi ham qizil bo'lish ehtimoli necha?",
        num(value),
        f"First red: {red}/{total}. Then one red is gone: {red - 1}/{total - 1}. Multiply: {num(value)}.",
        f"Birinchisi qizil: {red}/{total}. So'ng bitta qizil kamaydi: {red - 1}/{total - 1}. Ko'paytiring: {num(value)}.",
        c_num(value),
    )


def b_prob(k: int) -> dict:
    return staged(k, (g_prob,), (pr_not, pr_coin_die), (pr_table, pr_two_draws))


# 4.6 Samples and margin of error ------------------------------------------


def mg_sample(j: int) -> dict:
    sample = pick((100, 200, 250, 400, 500), j)
    part = sample * (10 + (j * 7) % 60) // 100
    population = 1000 * (1 + j % 9) + (500 if j % 4 == 1 else 0)
    estimate = sp.Rational(part * population, sample)
    return item(
        f"In a random sample of {sample} students, {part} prefer online classes. Based on the sample, about how many of the school's {population} students prefer online classes?",
        f"Tasodifiy tanlangan {sample} o'quvchidan {part} tasi onlayn darsni afzal ko'radi. Shu tanlovga ko'ra maktabdagi {population} o'quvchidan taxminan nechtasi onlayn darsni afzal ko'radi?",
        num(estimate),
        f"The sample rate is {part}/{sample}. Apply it to everyone: {part}/{sample} × {population} = {num(estimate)}.",
        f"Tanlovdagi ulush {part}/{sample}. Uni hammaga qo'llang: {part}/{sample} × {population} = {num(estimate)}.",
        c_num(estimate),
    )


def mg_width(j: int) -> dict:
    low = 30 + (j * 3) % 40
    margin = 1 + j % 6
    high = low + 2 * margin
    return item(
        f"A survey reports an interval from {low}% to {high}%. The interval is the estimate plus or minus the margin of error. What is the margin of error, in percentage points?",
        f"So'rovnoma {low}% dan {high}% gacha oraliqni beradi. Oraliq — baho plyus-minus xato chegarasi. Xato chegarasi necha foiz punkti?",
        str(margin),
        f"The interval is 2 × margin wide: ({high} {MINUS} {low})/2 = {margin}. The estimate is {low + margin}%.",
        f"Oraliq kengligi 2 × xato chegarasi: ({high} {MINUS} {low})/2 = {margin}. Baho {low + margin}%.",
        c_num(margin),
    )


def mg_percent(j: int) -> dict:
    sample = pick((200, 250, 400, 500, 125, 80), j)
    share = pick((56, 32, 45, 64, 28, 72, 15, 40), j, 3)
    count = sample * share // 100
    value = sp.Rational(count * 100, sample)
    return item(
        f"In a random sample of {sample} voters, {count} support a new park. What percent of the sample supports the park?",
        f"Tasodifiy tanlangan {sample} saylovchidan {count} tasi yangi bog'ni qo'llaydi. Tanlovning necha foizi bog'ni qo'llaydi?",
        pct(value),
        f"({count}/{sample}) × 100 = {pct(value)}.",
        f"({count}/{sample}) × 100 = {pct(value)}.",
        c_num(value, percent=True),
    )


def mg_scaled(j: int) -> dict:
    population = 1000 * (2 + j % 9)
    estimate = 20 + (j * 3) % 40
    margin = 2 + j % 4
    upper = j % 2 == 0
    share = estimate + margin if upper else estimate - margin
    value = sp.Rational(share * population, 100)
    word, soz = ("largest", "eng ko'p") if upper else ("smallest", "eng kam")
    return item(
        f"A survey estimates that {estimate}% of a town's {population} residents bike to work, with a margin of error of {margin} percentage points. What is the {word} number of residents the interval allows?",
        f"So'rovnomaga ko'ra shaharning {population} aholisidan {estimate}% i ishga velosipedda boradi, xato chegarasi {margin} foiz punkti. Oraliq bo'yicha {soz} necha kishi bo'lishi mumkin?",
        num(value),
        f"The interval is {estimate - margin}% to {estimate + margin}%. {share}% of {population} = {num(value)}.",
        f"Oraliq {estimate - margin}% dan {estimate + margin}% gacha. {population} ning {share}% i = {num(value)}.",
        c_num(value),
    )


def b_margin(k: int) -> dict:
    return staged(k, (g_margin,), (mg_sample, mg_width), (mg_percent, mg_scaled))


# 5.1 Lines, angles, parallels ---------------------------------------------


def an_parallel(j: int) -> dict:
    a = 35 + (j * 7) % 100
    if a == 90:
        a = 95
    if j % 2 == 0:
        return item(
            f"Two parallel lines are cut by a transversal. One angle measures {a}°. What is the measure of its same-side interior angle, in degrees?",
            f"Ikki parallel chiziqni kesuvchi kesib o'tadi. Bitta burchak {a}°. Unga bir tomonli ichki burchak necha gradus?",
            f"{180 - a}°",
            f"Same-side interior angles add to 180°: 180 {MINUS} {a} = {180 - a}.",
            f"Bir tomonli ichki burchaklar yig'indisi 180°: 180 {MINUS} {a} = {180 - a}.",
            c_num(180 - a),
        )
    return item(
        f"Two parallel lines are cut by a transversal. One angle measures {a}°. What is the measure of its alternate interior angle, in degrees?",
        f"Ikki parallel chiziqni kesuvchi kesib o'tadi. Bitta burchak {a}°. Unga ichki almashinuvchi burchak necha gradus?",
        f"{a}°",
        f"Alternate interior angles are equal, so it is {a}°.",
        f"Ichki almashinuvchi burchaklar teng, demak {a}°.",
        c_num(a),
    )


def an_exterior(j: int) -> dict:
    ext = 100 + (j * 7) % 60
    known = 30 + (j * 3) % (ext - 40)
    return item(
        f"An exterior angle of a triangle measures {ext}°. One of the two remote interior angles measures {known}°. What is the other remote interior angle, in degrees?",
        f"Uchburchakning tashqi burchagi {ext}°. Unga qo'shni bo'lmagan ichki burchaklardan biri {known}°. Ikkinchisi necha gradus?",
        f"{ext - known}°",
        f"An exterior angle equals the sum of the two remote interior angles: {ext} {MINUS} {known} = {ext - known}.",
        f"Tashqi burchak unga qo'shni bo'lmagan ikki ichki burchak yig'indisiga teng: {ext} {MINUS} {known} = {ext - known}.",
        c_num(ext - known),
    )


def an_algebra(j: int) -> dict:
    a, b = pick(((3, 2), (2, 1), (4, 1), (5, 3), (3, 1), (2, 3)), j)
    x = 10 + (j * 3) % 15
    total = 180 if j % 2 == 0 else 90
    if (a + b) * x >= total:
        x = (total - 10) // (a + b) - 1
    c = 0
    d = total - (a + b) * x
    kind, tur = ("supplementary", "qo'shni (yig'indisi 180°)") if total == 180 else ("complementary", "to'ldiruvchi (yig'indisi 90°)")
    return item(
        f"Two {kind} angles measure ({poly(a * X + c) if c else f'{a}x'})° and ({poly(b * X + d)})°. What is the value of x?",
        f"Ikki {tur} burchak ({poly(a * X + c) if c else f'{a}x'})° va ({poly(b * X + d)})°. x ning qiymati necha?",
        str(x),
        f"{a}x + {poly(b * X + d)} = {total}, so {a + b}x = {total - d} and x = {x}.",
        f"{a}x + {poly(b * X + d)} = {total}, demak {a + b}x = {total - d} va x = {x}.",
        c_num(x),
    )


def an_polygon(j: int) -> dict:
    n = pick((5, 6, 8, 9, 10, 12, 15, 18, 20, 7), j)
    if j % 2 == 0:
        total = 180 * (n - 2)
        return item(
            f"What is the sum of the interior angles of a polygon with {n} sides, in degrees?",
            f"{n} burchakli ko'pburchak ichki burchaklarining yig'indisi necha gradus?",
            f"{total}°",
            f"Sum = 180(n {MINUS} 2) = 180 × {n - 2} = {total}.",
            f"Yig'indi = 180(n {MINUS} 2) = 180 × {n - 2} = {total}.",
            c_num(total),
        )
    each = sp.Rational(180 * (n - 2), n)
    return item(
        f"What is the measure of each interior angle of a regular polygon with {n} sides, in degrees?",
        f"Muntazam {n} burchakli ko'pburchakning har bir ichki burchagi necha gradus?",
        f"{num(each)}°",
        f"The angles add to 180 × {n - 2} = {180 * (n - 2)}, shared by {n} equal angles: {180 * (n - 2)}/{n} = {num(each)}.",
        f"Burchaklar yig'indisi 180 × {n - 2} = {180 * (n - 2)}, {n} ta teng burchakka bo'linadi: {180 * (n - 2)}/{n} = {num(each)}.",
        c_num(each),
    )


def b_angles(k: int) -> dict:
    return staged(k, (g_angles,), (an_parallel, an_exterior), (an_algebra, an_polygon))


# 5.4 Sine, cosine, tangent ------------------------------------------------


def tr_cofunc(j: int) -> dict:
    a, b, c = pick(TRIPLES, j)
    if j % 2 == 0:
        return item(
            f"In right triangle ABC, angle C is the right angle and sin A = {a}/{c}. What is cos B?",
            f"ABC to'g'ri burchakli uchburchakda C to'g'ri burchak va sin A = {a}/{c}. cos B necha?",
            num(sp.Rational(a, c)),
            f"A and B add to 90°, so cos B = sin A = {num(sp.Rational(a, c))}. The side opposite A is adjacent to B.",
            f"A va B yig'indisi 90°, demak cos B = sin A = {num(sp.Rational(a, c))}. A qarshisidagi tomon B ga yondosh.",
            c_num(sp.Rational(a, c)),
        )
    return item(
        f"In right triangle ABC, angle C is the right angle and cos A = {b}/{c}. What is sin B?",
        f"ABC to'g'ri burchakli uchburchakda C to'g'ri burchak va cos A = {b}/{c}. sin B necha?",
        num(sp.Rational(b, c)),
        f"A and B add to 90°, so sin B = cos A = {num(sp.Rational(b, c))}.",
        f"A va B yig'indisi 90°, demak sin B = cos A = {num(sp.Rational(b, c))}.",
        c_num(sp.Rational(b, c)),
    )


def tr_side(j: int) -> dict:
    a, b, c = pick(TRIPLES[:6], j)
    m = 1 + (j // 6) % 4
    hyp, opp = c * m, a * m
    return item(
        f"In a right triangle, the hypotenuse is {hyp} and sin A = {a}/{c}. What is the length of the side opposite angle A?",
        f"To'g'ri burchakli uchburchakda gipotenuza {hyp} va sin A = {a}/{c}. A burchak qarshisidagi tomon necha?",
        str(opp),
        f"sin A = opposite/hypotenuse, so opposite = {hyp} × {a}/{c} = {opp}.",
        f"sin A = qarama-qarshi/gipotenuza, demak qarama-qarshi = {hyp} × {a}/{c} = {opp}.",
        c_num(opp),
    )


def tr_tan(j: int) -> dict:
    a, b, c = pick(TRIPLES, j)
    given = j // len(TRIPLES) % 3
    if given == 0:
        en, uz, ask, value = f"sin A = {a}/{c}", f"sin A = {a}/{c}", "tan A", sp.Rational(a, b)
        how = f"opposite {a}, hypotenuse {c}, so the adjacent side is √({c}² {MINUS} {a}²) = {b}"
        how_uz = f"qarama-qarshi {a}, gipotenuza {c}, demak yondosh tomon √({c}² {MINUS} {a}²) = {b}"
    elif given == 1:
        en, uz, ask, value = f"cos A = {b}/{c}", f"cos A = {b}/{c}", "tan A", sp.Rational(a, b)
        how = f"adjacent {b}, hypotenuse {c}, so the opposite side is √({c}² {MINUS} {b}²) = {a}"
        how_uz = f"yondosh {b}, gipotenuza {c}, demak qarama-qarshi tomon √({c}² {MINUS} {b}²) = {a}"
    else:
        en, uz, ask, value = f"tan A = {a}/{b}", f"tan A = {a}/{b}", "sin A", sp.Rational(a, c)
        how = f"opposite {a}, adjacent {b}, so the hypotenuse is √({a}² + {b}²) = {c}"
        how_uz = f"qarama-qarshi {a}, yondosh {b}, demak gipotenuza √({a}² + {b}²) = {c}"
    return item(
        f"Angle A is acute and {en}. What is {ask}?",
        f"A o'tkir burchak va {uz}. {ask} necha?",
        num(value),
        f"Draw a right triangle: {how}. Then {ask} = {num(value)}.",
        f"To'g'ri burchakli uchburchak chizing: {how_uz}. Unda {ask} = {num(value)}.",
        c_num(value),
    )


def tr_complement(j: int) -> dict:
    given = 10 + (j * 7) % 70
    if j % 2 == 0:
        en, uz = f"sin(x°) = cos({given}°)", f"sin(x°) = cos({given}°)"
    else:
        en, uz = f"cos(x°) = sin({given}°)", f"cos(x°) = sin({given}°)"
    return item(
        f"If {en} and 0 < x < 90, what is the value of x?",
        f"Agar {uz} va 0 < x < 90 bo'lsa, x ning qiymati necha?",
        str(90 - given),
        f"Sine and cosine of complementary angles are equal, so x + {given} = 90 and x = {90 - given}.",
        f"To'ldiruvchi burchaklarning sinusi va kosinusi teng, demak x + {given} = 90 va x = {90 - given}.",
        c_num(90 - given),
    )


def b_trig(k: int) -> dict:
    return staged(k, (g_trig,), (tr_cofunc, tr_side, g_trig), (tr_tan, tr_complement))


# 6.4 Traps and the error log ----------------------------------------------


def tp_flip(j: int) -> dict:
    a = 2 + j % 5
    x0 = (j * 3) % 11 - 5
    b = (j * 7) % 13 - 6
    c = -a * x0 + b
    op = pick((">", "<", ">=", "<="), j)
    return item(
        f"Solve {poly(-a * X + b)} {INEQ_SHOW[op]} {num(c)}.",
        f"{poly(-a * X + b)} {INEQ_SHOW[op]} {num(c)} tengsizligini yeching.",
        f"x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}",
        f"{MINUS}{a}x {INEQ_SHOW[op]} {num(c - b)}. Dividing by {MINUS}{a} flips the sign: x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}.",
        f"{MINUS}{a}x {INEQ_SHOW[op]} {num(c - b)}. {MINUS}{a} ga bo'linganda belgi teskari bo'ladi: x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}.",
        c_ineq(INEQ_FLIP[op], x0),
    )


def tp_units(j: int) -> dict:
    m = 1 + j % 4
    cm = 20 + 10 * ((j * 3) % 9)
    area = m * 100 * cm
    return item(
        f"A rectangle is {m} meter{'s' if m > 1 else ''} long and {cm} centimeters wide. What is its area in square centimeters?",
        f"To'g'ri to'rtburchakning bo'yi {m} metr, eni {cm} santimetr. Uning yuzi necha kvadrat santimetr?",
        str(area),
        f"Use one unit first: {m} m = {m * 100} cm. Area = {m * 100} × {cm} = {area}.",
        f"Avval bir xil birlikka o'tkazing: {m} m = {m * 100} sm. Yuza = {m * 100} × {cm} = {area}.",
        c_num(area),
    )


def tp_distribute(j: int) -> dict:
    a = 2 + j % 5
    b = 1 + (j * 3) % 7
    c = 1 + (j * 2) % (a - 1) if a > 2 else 1
    x0 = (j * 5) % 11 - 5
    d = a * (x0 + b) - c * x0
    return item(
        f"Solve {a}(x + {b}) = {poly(c * X + d)}.",
        f"{a}(x + {b}) = {poly(c * X + d)} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Distribute to both terms: {poly(a * X + a * b)} = {poly(c * X + d)} (not {a}x + {b}). Then {a - c}x = {num(d - a * b)} and x = {num(x0)}.",
        f"Ikkala hadga ham ko'paytiring: {poly(a * X + a * b)} = {poly(c * X + d)} ({a}x + {b} emas). So'ng {a - c}x = {num(d - a * b)} va x = {num(x0)}.",
        c_num(x0),
    )


def tp_points(j: int) -> dict:
    old, new = pick(((20, 25), (10, 12), (25, 30), (40, 50), (50, 60), (8, 10), (16, 20), (30, 36), (20, 30), (10, 15), (40, 46), (50, 55)), j)
    value = sp.Rational(new - old, old) * 100
    return item(
        f"A rate rises from {old}% to {new}%. By what percent did the rate increase?",
        f"Ko'rsatkich {old}% dan {new}% ga oshdi. Ko'rsatkich necha foizga oshgan?",
        pct(value),
        f"It rose {new - old} percentage points, but the percent increase compares with the old rate: ({new - old}/{old}) × 100 = {pct(value)}.",
        f"U {new - old} foiz punktiga oshdi, lekin o'sish foizi eski qiymatga nisbatan: ({new - old}/{old}) × 100 = {pct(value)}.",
        c_num(value, percent=True),
    )


def b_traps(k: int) -> dict:
    return staged(k, (g_traps,), (tp_flip, tp_units), (tp_distribute, tp_points))


# SAT-style endings for lessons whose own generator already mixes four types.


def fr_left(j: int) -> dict:
    a, b = pick(((1, 3), (1, 4), (2, 5), (1, 6), (3, 8), (1, 2), (2, 7), (1, 5)), j)
    c, d = pick(((1, 4), (1, 6), (1, 5), (1, 3), (1, 8), (1, 10)), j, 5)
    left = 1 - sp.Rational(a, b) - sp.Rational(c, d)
    if left <= 0:
        c, d = 1, 10
        left = 1 - sp.Rational(a, b) - sp.Rational(c, d)
    return item(
        f"A club spends {a}/{b} of its budget on books and {c}/{d} on food. What fraction of the budget is left?",
        f"To'garak byudjetining {a}/{b} qismini kitobga, {c}/{d} qismini ovqatga sarflaydi. Byudjetning qancha qismi qoladi?",
        num(left),
        f"Spent: {a}/{b} + {c}/{d} = {num(sp.Rational(a, b) + sp.Rational(c, d))}. Left: 1 {MINUS} {num(sp.Rational(a, b) + sp.Rational(c, d))} = {num(left)}.",
        f"Sarflangan: {a}/{b} + {c}/{d} = {num(sp.Rational(a, b) + sp.Rational(c, d))}. Qolgan: 1 {MINUS} {num(sp.Rational(a, b) + sp.Rational(c, d))} = {num(left)}.",
        c_num(left, simplest=True, form="fraction"),
    )


def fr_whole(j: int) -> dict:
    a, b = pick(((2, 5), (3, 4), (2, 3), (5, 6), (3, 8), (4, 7), (3, 5)), j)
    whole = b * (2 + (j * 3) % 9)
    part = whole * a // b
    return item(
        f"{a}/{b} of a number is {part}. What is the number?",
        f"Sonning {a}/{b} qismi {part} ga teng. Son necha?",
        str(whole),
        f"Divide by {a}/{b}, that is multiply by {b}/{a}: {part} × {b}/{a} = {whole}.",
        f"{a}/{b} ga bo'ling, ya'ni {b}/{a} ga ko'paytiring: {part} × {b}/{a} = {whole}.",
        c_num(whole),
    )


def b_fractions(k: int) -> dict:
    return staged(k, (g_fractions,), (g_fractions,), (fr_left, fr_whole))


def op_long(j: int) -> dict:
    a = 6 + j % 9
    b = 2 + j % 3
    c = 1 + (j * 3) % ((a - 1) // b if (a - 1) // b > 1 else 2)
    d = pick((2, 4, 1), j, 2)
    e = (j * 5) % 9 - 4
    inner = a - b * c
    value = sp.Rational(inner**2, d) + e
    text = f"({a} {MINUS} {b} × {c})² ÷ {d} {'+' if e >= 0 else MINUS} {abs(e)}"
    return item(
        f"Evaluate {text}.",
        f"{text} ning qiymatini toping.",
        num(value),
        f"Inside the parentheses first: {a} {MINUS} {b * c} = {inner}. Then the power: {inner ** 2}. Then ÷ {d}: {num(sp.Rational(inner**2, d))}. Last {'+' if e >= 0 else MINUS} {abs(e)}: {num(value)}.",
        f"Avval qavs ichi: {a} {MINUS} {b * c} = {inner}. So'ng daraja: {inner ** 2}. So'ng ÷ {d}: {num(sp.Rational(inner**2, d))}. Oxirida {'+' if e >= 0 else MINUS} {abs(e)}: {num(value)}.",
        c_num(value),
    )


def op_subst(j: int) -> dict:
    a = (j * 3) % 9 - 4
    b = (j * 5) % 7 - 3
    if a == 0:
        a = 3
    if b == 0:
        b = -2
    value = a * a - 2 * a * b + b
    return item(
        f"If a = {num(a)} and b = {num(b)}, what is the value of a² {MINUS} 2ab + b?",
        f"Agar a = {num(a)} va b = {num(b)} bo'lsa, a² {MINUS} 2ab + b ning qiymati necha?",
        num(value),
        f"Substitute with parentheses: {par(a)}² {MINUS} 2 × {par(a)} × {par(b)} + {par(b)} = {a * a} {MINUS} {par(2 * a * b)} + {par(b)} = {num(value)}.",
        f"Qavs bilan o'rniga qo'ying: {par(a)}² {MINUS} 2 × {par(a)} × {par(b)} + {par(b)} = {a * a} {MINUS} {par(2 * a * b)} + {par(b)} = {num(value)}.",
        c_num(value),
    )


def b_order(k: int) -> dict:
    return staged(k, (g_order,), (g_order,), (op_long, op_subst))


def xe_value(j: int) -> dict:
    a = 1 + j % 4
    b = (j * 3) % 9 - 4
    c = (j * 5) % 11 - 5
    x0 = (j * 7) % 7 - 3
    expr = a * X**2 + b * X + c
    value = expr.subs(X, x0)
    return item(
        f"What is the value of {poly(expr)} when x = {num(x0)}?",
        f"x = {num(x0)} bo'lganda {poly(expr)} ning qiymati necha?",
        num(value),
        f"Substitute with parentheses: {a} × {par(x0)}² {'+' if b >= 0 else MINUS} {abs(b)} × {par(x0)} {'+' if c >= 0 else MINUS} {abs(c)} = {num(value)}.",
        f"Qavs bilan o'rniga qo'ying: {a} × {par(x0)}² {'+' if b >= 0 else MINUS} {abs(b)} × {par(x0)} {'+' if c >= 0 else MINUS} {abs(c)} = {num(value)}.",
        c_num(value),
    )


def xe_perimeter(j: int) -> dict:
    a, b = 1 + j % 4, 1 + (j * 3) % 7
    c, d = 1 + (j * 2) % 3, -(1 + j % 3)
    perim = sp.expand(2 * (a * X + b) + 2 * (c * X + d))
    return item(
        f"A rectangle has length {poly(a * X + b)} and width {poly(c * X + d)}. Write an expression for its perimeter.",
        f"To'g'ri to'rtburchakning bo'yi {poly(a * X + b)}, eni {poly(c * X + d)}. Perimetri uchun ifoda yozing.",
        poly(perim),
        f"Perimeter = 2(length + width) = 2({poly(a * X + b)} + {poly(c * X + d)}) = 2({poly(sp.expand(a * X + b + c * X + d))}) = {poly(perim)}.",
        f"Perimetr = 2(bo'y + en) = 2({poly(a * X + b)} + {poly(c * X + d)}) = 2({poly(sp.expand(a * X + b + c * X + d))}) = {poly(perim)}.",
        c_expr(perim),
    )


def b_expr(k: int) -> dict:
    return staged(k, (g_expr,), (g_expr,), (xe_value, xe_perimeter))


def fa_match(j: int) -> dict:
    r = (j * 3) % 9 - 4
    s = (j * 5) % 11 - 5
    if r == 0:
        r = 6
    if s == 0:
        s = -3
    product = sp.expand((X + r) * (X + s))
    middle = r + s
    return item(
        f"For what value of k is ({poly(X + r)})({poly(X + s)}) equivalent to x² + kx {'+' if r * s >= 0 else MINUS} {abs(r * s)} for all x?",
        f"k ning qanday qiymatida ({poly(X + r)})({poly(X + s)}) barcha x uchun x² + kx {'+' if r * s >= 0 else MINUS} {abs(r * s)} ga teng kuchli bo'ladi?",
        num(middle),
        f"Expand: {poly(product)}. The x coefficient is {num(r)} + {par(s)} = {num(middle)}.",
        f"Qavslarni oching: {poly(product)}. x oldidagi koeffitsient {num(r)} + {par(s)} = {num(middle)}.",
        c_num(middle),
    )


def fa_sum(j: int) -> dict:
    r = 1 + j % 8
    s = (j * 3) % 11 - 5
    if s == r or s == 0:
        s = -r - 1
    expr = sp.expand((X - r) * (X - s))
    return item(
        f"What is the sum of the solutions of {poly(expr)} = 0?",
        f"{poly(expr)} = 0 tenglamasi yechimlarining yig'indisi necha?",
        num(r + s),
        f"Factor: ({poly(X - r)})({poly(X - s)}) = 0, so x = {r} or x = {num(s)}. The sum is {num(r + s)}, the opposite of the x coefficient.",
        f"Ajrating: ({poly(X - r)})({poly(X - s)}) = 0, x = {r} yoki x = {num(s)}. Yig'indi {num(r + s)} — x oldidagi koeffitsientning teskari ishoralisi.",
        c_num(r + s),
    )


def b_factor(k: int) -> dict:
    return staged(k, (g_factor,), (g_factor,), (fa_match, fa_sum))


def ar_change(j: int) -> dict:
    area = pick((15, 12, 20, 18, 24, 30, 10), j)
    p, q = pick(((2, 3), (3, 2), (2, 2), (4, 1), (3, 3), (2, 5)), j, 3)
    new = area * p * q
    return item(
        f"A rectangle has an area of {area}. Its length is multiplied by {p} and its width by {q}. What is the new area?",
        f"To'g'ri to'rtburchakning yuzi {area}. Bo'yi {p} marta, eni {q} marta oshiriladi. Yangi yuza necha?",
        str(new),
        f"Area is length × width, so it is multiplied by {p} × {q} = {p * q}: {area} × {p * q} = {new}.",
        f"Yuza = bo'y × en, demak u {p} × {q} = {p * q} marta oshadi: {area} × {p * q} = {new}.",
        c_num(new),
    )


def ar_perimeter(j: int) -> dict:
    length = 6 + (j * 3) % 12
    width = 2 + (j * 5) % 9
    return item(
        f"A rectangle has an area of {length * width} and a length of {length}. What is its perimeter?",
        f"To'g'ri to'rtburchakning yuzi {length * width}, bo'yi {length}. Uning perimetri necha?",
        str(2 * (length + width)),
        f"Width = {length * width} ÷ {length} = {width}. Perimeter = 2({length} + {width}) = {2 * (length + width)}.",
        f"Eni = {length * width} ÷ {length} = {width}. Perimetr = 2({length} + {width}) = {2 * (length + width)}.",
        c_num(2 * (length + width)),
    )


def b_area(k: int) -> dict:
    return staged(k, (g_area,), (g_area,), (ar_change, ar_perimeter))


def vo_scale(j: int) -> dict:
    edge = 2 + j % 6
    factor = pick((2, 3), j, 1)
    old, new = edge**3, (edge * factor) ** 3
    return item(
        f"A cube has a volume of {old}. Each edge is multiplied by {factor}. What is the new volume?",
        f"Kubning hajmi {old}. Har bir qirrasi {factor} marta oshiriladi. Yangi hajm necha?",
        str(new),
        f"Volume grows by {factor}³ = {factor ** 3}: {old} × {factor ** 3} = {new}.",
        f"Hajm {factor}³ = {factor ** 3} marta oshadi: {old} × {factor ** 3} = {new}.",
        c_num(new),
    )


def vo_tank(j: int) -> dict:
    a = 20 + 10 * (j % 5)
    b = 20 + 10 * ((j * 3) % 4)
    depth = 10 + 5 * ((j * 7) % 7)
    liters = sp.Rational(a * b * depth, 1000)
    return item(
        f"A rectangular tank is {a} cm long and {b} cm wide. It is filled with water to a depth of {depth} cm. How many liters of water are in the tank? (1 liter = 1000 cubic centimeters)",
        f"To'g'ri burchakli idishning bo'yi {a} sm, eni {b} sm. Unga {depth} sm chuqurlikkacha suv quyilgan. Idishda necha litr suv bor? (1 litr = 1000 kub santimetr)",
        num(liters),
        f"Volume = {a} × {b} × {depth} = {a * b * depth} cm³. Divide by 1000: {num(liters)} liters.",
        f"Hajm = {a} × {b} × {depth} = {a * b * depth} sm³. 1000 ga bo'ling: {num(liters)} litr.",
        c_num(liters),
    )


def b_volume(k: int) -> dict:
    return staged(k, (g_volume,), (g_volume,), (vo_scale, vo_tank))


def ti_left(j: int) -> dict:
    total, count = pick(((35, 22), (32, 27), (35, 22), (70, 44)), j)
    first = 8 + (j * 3) % 10
    pace = pick((sp.Rational(3, 2), sp.Rational(1, 1), sp.Rational(5, 4), sp.Rational(1, 2)), j, 3)
    used = first * pace
    left = total - used
    return item(
        f"A {total}-minute module has {count} questions. You spend {dec(pace)} minutes on each of the first {first} questions. How many minutes are left for the other {count - first}?",
        f"{total} daqiqalik modulda {count} ta savol bor. Birinchi {first} ta savolning har biriga {dec(pace)} daqiqa sarfladingiz. Qolgan {count - first} tasiga necha daqiqa qoldi?",
        num(left),
        f"Used: {first} × {dec(pace)} = {num(used)} minutes. Left: {total} {MINUS} {num(used)} = {num(left)}.",
        f"Sarflangan: {first} × {dec(pace)} = {num(used)} daqiqa. Qolgan: {total} {MINUS} {num(used)} = {num(left)}.",
        c_num(left),
    )


def ti_pace(j: int) -> dict:
    total, count = pick(((35, 22), (32, 27)), j)
    done = 8 + (j * 3) % 10
    spent = done + (j * 5) % 8
    left_q = count - done
    left_t = total - spent
    value = sp.Rational(left_t, left_q)
    return item(
        f"A {total}-minute module has {count} questions. After {spent} minutes you have answered {done}. How many minutes per question do you have for the rest?",
        f"{total} daqiqalik modulda {count} ta savol bor. {spent} daqiqada {done} tasiga javob berdingiz. Qolganlarining har biriga necha daqiqa bor?",
        num(value),
        f"Time left: {total} {MINUS} {spent} = {left_t}. Questions left: {count} {MINUS} {done} = {left_q}. {left_t}/{left_q} = {num(value)} minutes each.",
        f"Qolgan vaqt: {total} {MINUS} {spent} = {left_t}. Qolgan savol: {count} {MINUS} {done} = {left_q}. {left_t}/{left_q} = {num(value)} daqiqa.",
        c_num(value),
    )


def b_timing(k: int) -> dict:
    return staged(k, (g_timing,), (g_timing,), (ti_left, ti_pace))


def sm_value(j: int) -> dict:
    a = pick((2, 3, 4, 5), j)
    b = (j * 3) % 9 - 4
    x0 = (j * 5) % 9 - 2
    c = a * x0 + b
    m = pick((2, 3, -1), j, 2)
    target = poly(m * (a * X + b) + (j % 3))
    value = m * c + (j % 3)
    return item(
        f"If {poly(a * X + b)} = {num(c)}, what is the value of {target}?",
        f"Agar {poly(a * X + b)} = {num(c)} bo'lsa, {target} ning qiymati necha?",
        num(value),
        f"The question asks for {target}, not x. Since x = {num(x0)}, {target} = {num(value)}. Or use {target} = {num(m)}({poly(a * X + b)}){' + ' + str(j % 3) if j % 3 else ''}.",
        f"Savol x ni emas, {target} ni so'rayapti. x = {num(x0)}, demak {target} = {num(value)}. Yoki {target} = {num(m)}({poly(a * X + b)}){' + ' + str(j % 3) if j % 3 else ''}.",
        c_num(value),
    )


def sm_terms(j: int) -> dict:
    a = pick((2, 3, 4, 5), j)
    m = 1 + (j * 3) % 5
    b = (j * 5) % 11 - 5
    left = f"{a}y"
    right = poly(a * m * X + a * b)
    expr = m * X + b
    return item(
        f"If {left} = {right}, what is y in terms of x?",
        f"Agar {left} = {right} bo'lsa, y ni x orqali ifodalang.",
        poly(expr),
        f"'In terms of x' means the answer keeps x. Divide both sides by {a}: y = {poly(expr)}.",
        f"'In terms of x' — javobda x qoladi. Ikki tomonni {a} ga bo'ling: y = {poly(expr)}.",
        c_expr(expr),
    )


def b_stems(k: int) -> dict:
    return staged(k, (g_stems,), (g_stems,), (sm_value, sm_terms))


# 2.2 Linear equations -----------------------------------------------------


def le_both(j: int) -> dict:
    a = 3 + j % 6
    c = 1 + (j * 2) % (a - 1)
    x0 = (j * 5) % 13 - 6
    b = (j * 3) % 15 - 7
    d = (a - c) * x0 + b
    return item(
        f"Solve {poly(a * X + b)} = {poly(c * X + d)}.",
        f"{poly(a * X + b)} = {poly(c * X + d)} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Move x to one side: {a}x {MINUS} {c}x = {num(d)} {MINUS} {par(b)}, so {a - c}x = {num(d - b)} and x = {num(x0)}.",
        f"x larni bir tomonga o'tkazing: {a}x {MINUS} {c}x = {num(d)} {MINUS} {par(b)}, demak {a - c}x = {num(d - b)} va x = {num(x0)}.",
        c_num(x0),
    )


def le_paren(j: int) -> dict:
    a = 2 + j % 6
    b = (j * 3) % 11 - 5
    if b == 0:
        b = 4
    x0 = (j * 7) % 13 - 6
    c = a * (x0 + b)
    return item(
        f"Solve {a}({poly(X + b)}) = {num(c)}.",
        f"{a}({poly(X + b)}) = {num(c)} tenglamasini yeching.",
        f"x = {num(x0)}",
        f"Divide by {a}: {poly(X + b)} = {num(c // a)}. Then x = {num(x0)}.",
        f"{a} ga bo'ling: {poly(X + b)} = {num(c // a)}. So'ng x = {num(x0)}.",
        c_num(x0),
    )


def le_gym(j: int) -> dict:
    fee = 20 + 5 * (j % 7)
    rate = 10 + 5 * ((j * 3) % 5)
    months = 3 + (j * 5) % 10
    total = fee + rate * months
    return item(
        f"A gym charges a ${fee} joining fee and ${rate} per month. After how many months will the total cost be ${total}?",
        f"Sport zali a'zolik uchun {fee} dollar va oyiga {rate} dollar oladi. Necha oydan keyin jami to'lov {total} dollar bo'ladi?",
        str(months),
        f"{fee} + {rate}m = {total}, so {rate}m = {total - fee} and m = {months}.",
        f"{fee} + {rate}m = {total}, demak {rate}m = {total - fee} va m = {months}.",
        c_num(months),
    )


def le_infinite(j: int) -> dict:
    a = 2 + j % 7
    b = (j * 3) % 13 - 6
    m = 2 + j % 3
    rhs = "kx" if b == 0 else f"kx {'+' if b > 0 else MINUS} {abs(m * b)}"
    return item(
        f"For what value of k does the equation {m}({poly(a * X + b)}) = {rhs} have infinitely many solutions?",
        f"k ning qanday qiymatida {m}({poly(a * X + b)}) = {rhs} tenglamasi cheksiz ko'p yechimga ega?",
        str(m * a),
        f"Infinitely many solutions means both sides are the same expression. The left side is {poly(m * a * X + m * b)}, so k = {m * a}.",
        f"Cheksiz ko'p yechim — ikki tomon bir xil ifoda. Chap tomon {poly(m * a * X + m * b)}, demak k = {m * a}.",
        c_num(m * a),
    )


def b_linear(k: int) -> dict:
    return staged(k, (g_linear,), (le_both, le_paren), (le_gym, le_infinite))


# 2.4 Inequalities ---------------------------------------------------------


def in_both(j: int) -> dict:
    a = 3 + j % 5
    c = 1 + (j * 2) % (a - 1)
    x0 = (j * 5) % 11 - 5
    b = (j * 3) % 13 - 6
    d = (a - c) * x0 + b
    op = pick(("<", ">", "<=", ">="), j)
    return item(
        f"Solve {poly(a * X + b)} {INEQ_SHOW[op]} {poly(c * X + d)}.",
        f"{poly(a * X + b)} {INEQ_SHOW[op]} {poly(c * X + d)} tengsizligini yeching.",
        f"x {INEQ_SHOW[op]} {num(x0)}",
        f"Collect x on the left: {a - c}x {INEQ_SHOW[op]} {num(d - b)}. Divide by {a - c} (positive, so the sign stays): x {INEQ_SHOW[op]} {num(x0)}.",
        f"x larni chapga yig'ing: {a - c}x {INEQ_SHOW[op]} {num(d - b)}. {a - c} ga bo'ling (musbat, belgi o'zgarmaydi): x {INEQ_SHOW[op]} {num(x0)}.",
        c_ineq(op, x0),
    )


def in_neg(j: int) -> dict:
    a = 2 + j % 5
    x0 = (j * 3) % 11 - 5
    b = (j * 7) % 13 - 6
    op = pick((">=", "<", ">", "<="), j)
    c = -a * x0 + b
    return item(
        f"Solve {poly(-a * X + b)} {INEQ_SHOW[op]} {num(c)}.",
        f"{poly(-a * X + b)} {INEQ_SHOW[op]} {num(c)} tengsizligini yeching.",
        f"x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}",
        f"{MINUS}{a}x {INEQ_SHOW[op]} {num(c - b)}. Dividing by a negative number flips the sign: x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}.",
        f"{MINUS}{a}x {INEQ_SHOW[op]} {num(c - b)}. Manfiy songa bo'linganda belgi teskari bo'ladi: x {INEQ_SHOW[INEQ_FLIP[op]]} {num(x0)}.",
        c_ineq(INEQ_FLIP[op], x0),
    )


def in_budget(j: int) -> dict:
    base = 15 + 5 * (j % 5)
    per = pick((2, 3, 4, 5), j, 3)
    budget = base + per * (5 + (j * 3) % 12) + (j % per)
    most = (budget - base) // per
    return item(
        f"A phone plan costs ${base} a month plus ${per} for each gigabyte of data. What is the greatest whole number of gigabytes you can use if the monthly bill must be at most ${budget}?",
        f"Telefon tarifi oyiga {base} dollar va har gigabayt uchun {per} dollar. Oylik to'lov {budget} dollardan oshmasligi kerak bo'lsa, eng ko'pi bilan necha butun gigabayt ishlatish mumkin?",
        str(most),
        f"{base} + {per}g ≤ {budget}, so g ≤ {num(sp.Rational(budget - base, per))}. The greatest whole number is {most}.",
        f"{base} + {per}g ≤ {budget}, demak g ≤ {num(sp.Rational(budget - base, per))}. Eng katta butun son {most}.",
        c_num(most),
    )


def in_integer(j: int) -> dict:
    a = 2 + j % 6
    b = (j * 3) % 15 - 7
    bound = (j * 5) % 23 - 4
    c = a * bound + b + (1 + j % (a - 1) if a > 2 else 1)
    greatest = sp.ceiling(sp.Rational(c - b, a)) - 1
    return item(
        f"What is the greatest integer x that satisfies {poly(a * X + b)} < {num(c)}?",
        f"{poly(a * X + b)} < {num(c)} tengsizligini qanoatlantiradigan eng katta butun x necha?",
        num(greatest),
        f"{a}x < {num(c - b)}, so x < {num(sp.Rational(c - b, a))}. The greatest integer below that is {num(greatest)}.",
        f"{a}x < {num(c - b)}, demak x < {num(sp.Rational(c - b, a))}. Undan kichik eng katta butun son {num(greatest)}.",
        c_num(greatest),
    )


def b_ineq(k: int) -> dict:
    return staged(k, (g_ineq,), (in_both, in_neg), (in_budget, in_integer))


# 2.8 Functions ------------------------------------------------------------


def fn_input(j: int) -> dict:
    a = pick((2, 3, 4, 5, -2, -3), j)
    b = (j * 3) % 13 - 6
    x0 = (j * 5) % 11 - 5
    value = a * x0 + b
    return item(
        f"If f(x) = {poly(a * X + b)} and f(a) = {num(value)}, what is the value of a?",
        f"Agar f(x) = {poly(a * X + b)} va f(a) = {num(value)} bo'lsa, a ning qiymati necha?",
        num(x0),
        f"Set the rule equal to the output: {poly(a * X + b)} = {num(value)}, so x = {num(x0)}. That input is a.",
        f"Qoidani natijaga tenglang: {poly(a * X + b)} = {num(value)}, demak x = {num(x0)}. Shu kirish a.",
        c_num(x0),
    )


def fn_quad(j: int) -> dict:
    b = (j * 3) % 9 - 4
    c = (j * 5) % 11 - 5
    x0 = (j * 7) % 9 - 4
    expr = X**2 + b * X + c
    value = expr.subs(X, x0)
    return item(
        f"If g(x) = {poly(expr)}, what is g({num(x0)})?",
        f"Agar g(x) = {poly(expr)} bo'lsa, g({num(x0)}) necha?",
        num(value),
        f"Replace every x with {par(x0)}: {par(x0)}² {'+' if b >= 0 else MINUS} {abs(b)} × {par(x0)} {'+' if c >= 0 else MINUS} {abs(c)} = {num(value)}.",
        f"Har bir x o'rniga {par(x0)} qo'ying: {par(x0)}² {'+' if b >= 0 else MINUS} {abs(b)} × {par(x0)} {'+' if c >= 0 else MINUS} {abs(c)} = {num(value)}.",
        c_num(value),
    )


def fn_comp(j: int) -> dict:
    a = pick((2, 3, -1, 4), j)
    b = (j * 3) % 9 - 4
    x0 = (j * 5) % 7 - 3
    inner = x0 * x0
    value = a * inner + b
    return item(
        f"If f(x) = {poly(a * X + b)} and g(x) = x², what is f(g({num(x0)}))?",
        f"Agar f(x) = {poly(a * X + b)} va g(x) = x² bo'lsa, f(g({num(x0)})) necha?",
        num(value),
        f"Work from the inside: g({num(x0)}) = {inner}. Then f({inner}) = {num(a)} × {inner} {'+' if b >= 0 else MINUS} {abs(b)} = {num(value)}.",
        f"Ichkaridan boshlang: g({num(x0)}) = {inner}. So'ng f({inner}) = {num(a)} × {inner} {'+' if b >= 0 else MINUS} {abs(b)} = {num(value)}.",
        c_num(value),
    )


def fn_linear(j: int) -> dict:
    m = pick((3, 2, -2, 4, 5, -3), j)
    b = (j * 3) % 11 - 5
    x1 = 1 + j % 4
    x2 = x1 + 2 + (j * 3) % 4
    x3 = x2 + 3 + j % 6
    y1, y2, y3 = m * x1 + b, m * x2 + b, m * x3 + b
    return item(
        f"f is a linear function with f({x1}) = {num(y1)} and f({x2}) = {num(y2)}. What is f({x3})?",
        f"f chiziqli funksiya, f({x1}) = {num(y1)} va f({x2}) = {num(y2)}. f({x3}) necha?",
        num(y3),
        f"Slope = ({num(y2)} {MINUS} {par(y1)})/({x2} {MINUS} {x1}) = {num(m)}. From x = {x2} to {x3} is {x3 - x2} steps: {num(y2)} + {num(m)} × {x3 - x2} = {num(y3)}.",
        f"Burchak koeffitsienti = ({num(y2)} {MINUS} {par(y1)})/({x2} {MINUS} {x1}) = {num(m)}. x = {x2} dan {x3} gacha {x3 - x2} qadam: {num(y2)} + {num(m)} × {x3 - x2} = {num(y3)}.",
        c_num(y3),
    )


def b_func(k: int) -> dict:
    return staged(k, (g_func,), (fn_input, fn_quad), (fn_comp, fn_linear))


# 4.2 Tables and rates -----------------------------------------------------


def tb_pattern(j: int) -> dict:
    m = 2 + j % 5
    b = (j * 3) % 11 - 2
    xs = [1, 2, 3, 4]
    ys = [m * x + b for x in xs]
    target = 8 + (j * 3) % 13
    return item(
        f"In a table, x = 1, 2, 3, 4 gives y = {', '.join(num(v) for v in ys)}. The pattern is linear. What is y when x = {target}?",
        f"Jadvalda x = 1, 2, 3, 4 uchun y = {', '.join(num(v) for v in ys)}. Bog'lanish chiziqli. x = {target} bo'lganda y necha?",
        num(m * target + b),
        f"y grows by {m} each step, and y = {num(b)} at x = 0: y = {poly(m * X + b)}. At x = {target}: {num(m * target + b)}.",
        f"y har qadamda {m} ga oshadi, x = 0 da y = {num(b)}: y = {poly(m * X + b)}. x = {target} da: {num(m * target + b)}.",
        c_num(m * target + b),
    )


def tb_input(j: int) -> dict:
    m = 2 + j % 6
    b = (j * 5) % 13 - 4
    x0 = 3 + (j * 3) % 12
    y0 = m * x0 + b
    return item(
        f"The rule y = {poly(m * X + b)} fits a table of values. For what value of x is y = {num(y0)}?",
        f"y = {poly(m * X + b)} qoidasi jadvalga mos keladi. x ning qanday qiymatida y = {num(y0)}?",
        str(x0),
        f"{poly(m * X + b)} = {num(y0)}, so {m}x = {num(y0 - b)} and x = {x0}.",
        f"{poly(m * X + b)} = {num(y0)}, demak {m}x = {num(y0 - b)} va x = {x0}.",
        c_num(x0),
    )


def tb_rate(j: int) -> dict:
    h1 = 1 + j % 3
    h2 = h1 + 2 + (j * 3) % 4
    start = 5 + (j * 7) % 30
    rate = 4 + (j * 3) % 9
    y1, y2 = start + rate * h1, start + rate * h2
    return item(
        f"A table shows that a tank holds {y1} liters after {h1} hours and {y2} liters after {h2} hours, filling at a constant rate. How many liters did it hold at the start?",
        f"Jadvalga ko'ra idishda {h1} soatdan keyin {y1} litr, {h2} soatdan keyin {y2} litr suv bor; u o'zgarmas tezlikda to'ladi. Boshida idishda necha litr bo'lgan?",
        str(start),
        f"Rate = ({y2} {MINUS} {y1})/({h2} {MINUS} {h1}) = {rate} liters per hour. Go back {h1} hours: {y1} {MINUS} {rate} × {h1} = {start}.",
        f"Tezlik = ({y2} {MINUS} {y1})/({h2} {MINUS} {h1}) = soatiga {rate} litr. {h1} soat orqaga: {y1} {MINUS} {rate} × {h1} = {start}.",
        c_num(start),
    )


def tb_share(j: int) -> dict:
    total = pick((200, 120, 240, 80, 400, 160), j)
    share = pick((30, 45, 25, 60, 15, 35, 40), j, 3)
    part = total * share // 100
    return item(
        f"A table shows that {part} of the {total} students surveyed chose science as their favorite subject. What percent of the students chose science?",
        f"Jadvalga ko'ra so'ralgan {total} o'quvchidan {part} tasi sevimli fan sifatida tabiiy fanni tanlagan. O'quvchilarning necha foizi tabiiy fanni tanlagan?",
        pct(sp.Rational(part * 100, total)),
        f"({part}/{total}) × 100 = {pct(sp.Rational(part * 100, total))}.",
        f"({part}/{total}) × 100 = {pct(sp.Rational(part * 100, total))}.",
        c_num(sp.Rational(part * 100, total), percent=True),
    )


def b_table(k: int) -> dict:
    return staged(k, (g_table,), (tb_pattern, tb_input), (tb_rate, tb_share))


# 4.4 Scatterplots and lines of fit ----------------------------------------


def ft_meaning(j: int) -> dict:
    slope = pick((sp.Rational(5, 2), 3, sp.Rational(3, 2), 4, sp.Rational(1, 2), 6), j)
    start = 20 + 5 * ((j * 3) % 9)
    if j % 2 == 0:
        return item(
            f"The line of best fit y = {dec(slope)}x + {start} models the price y, in dollars, of a collectible x months after it was released. By how many dollars does the predicted price increase each month?",
            f"Eng mos chiziq y = {dec(slope)}x + {start} kolleksiya buyumining chiqqanidan x oy keyingi narxini (y, dollar) beradi. Bashorat qilingan narx har oy necha dollarga oshadi?",
            dec(slope),
            f"The slope is the change in y per unit of x: {dec(slope)} dollars per month.",
            f"Burchak koeffitsienti — x bir birlikka oshganda y ning o'zgarishi: oyiga {dec(slope)} dollar.",
            c_num(slope),
        )
    return item(
        f"The line of best fit y = {dec(slope)}x + {start} models the price y, in dollars, of a collectible x months after it was released. What is the predicted price at release?",
        f"Eng mos chiziq y = {dec(slope)}x + {start} kolleksiya buyumining chiqqanidan x oy keyingi narxini (y, dollar) beradi. Chiqqan paytdagi bashorat narx necha dollar?",
        str(start),
        f"At release x = 0, so y = {start}: the y-intercept.",
        f"Chiqqan paytda x = 0, demak y = {start} — y o'qini kesish nuqtasi.",
        c_num(start),
    )


def ft_residual(j: int) -> dict:
    m = 2 + j % 4
    b = (j * 3) % 9 + 1
    x0 = 2 + (j * 5) % 9
    predicted = m * x0 + b
    actual = predicted + ((j * 7) % 9 - 4)
    return item(
        f"A line of best fit is y = {poly(m * X + b)}. At x = {x0}, the actual value is {actual}. What is the residual (actual minus predicted)?",
        f"Eng mos chiziq y = {poly(m * X + b)}. x = {x0} da haqiqiy qiymat {actual}. Qoldiq (haqiqiy minus bashorat) necha?",
        num(actual - predicted),
        f"Predicted: {m} × {x0} + {b} = {predicted}. Residual = {actual} {MINUS} {predicted} = {num(actual - predicted)}.",
        f"Bashorat: {m} × {x0} + {b} = {predicted}. Qoldiq = {actual} {MINUS} {predicted} = {num(actual - predicted)}.",
        c_num(actual - predicted),
    )


def ft_points(j: int) -> dict:
    m = pick((3, 2, 4, sp.Rational(1, 2), 5, -2), j)
    x1 = 2 * (1 + j % 3)
    x2 = x1 + 4
    b = 5 + (j * 3) % 10
    y1, y2 = m * x1 + b, m * x2 + b
    x3 = x2 + 4 + 2 * (j % 3)
    return item(
        f"A line of best fit passes through ({x1}, {num(y1)}) and ({x2}, {num(y2)}). What does it predict at x = {x3}?",
        f"Eng mos chiziq ({x1}, {num(y1)}) va ({x2}, {num(y2)}) nuqtalardan o'tadi. x = {x3} da u nimani bashorat qiladi?",
        num(m * x3 + b),
        f"Slope = ({num(y2)} {MINUS} {par(y1)})/({x2} {MINUS} {x1}) = {num(m)}. y = {num(y2)} + {num(m)} × ({x3} {MINUS} {x2}) = {num(m * x3 + b)}.",
        f"Burchak koeffitsienti = ({num(y2)} {MINUS} {par(y1)})/({x2} {MINUS} {x1}) = {num(m)}. y = {num(y2)} + {num(m)} × ({x3} {MINUS} {x2}) = {num(m * x3 + b)}.",
        c_num(m * x3 + b),
    )


def ft_count(j: int) -> dict:
    n = 12 + j % 9
    above = 3 + (j * 3) % (n - 6)
    on = 1 + j % 3
    below = n - above - on
    return item(
        f"A scatterplot has {n} points. {above} lie above the line of best fit and {on} lie exactly on it. How many points have a negative residual?",
        f"Nuqtali diagrammada {n} ta nuqta bor. {above} tasi eng mos chiziqdan yuqorida, {on} tasi aynan chiziq ustida. Nechta nuqtaning qoldig'i manfiy?",
        str(below),
        f"A negative residual means the point is below the line: {n} {MINUS} {above} {MINUS} {on} = {below}.",
        f"Manfiy qoldiq — nuqta chiziqdan pastda: {n} {MINUS} {above} {MINUS} {on} = {below}.",
        c_num(below),
    )


def b_fit(k: int) -> dict:
    return staged(k, (g_fit,), (ft_meaning, ft_residual), (ft_points, ft_count))


BUILDERS = {
    "0.1": b_fractions,
    "1.1": b_abs,
    "1.2": b_order,
    "1.3": b_decimals,
    "1.4": g_percent,
    "1.5": b_change,
    "1.6": b_ratio,
    "1.7": b_prop,
    "1.8": b_exp,
    "1.9": b_roots,
    "1.10": b_sci,
    "2.1": b_expr,
    "2.2": b_linear,
    "2.3": b_frac_eq,
    "2.4": b_ineq,
    "2.5": b_words,
    "2.6": b_slope,
    "2.7": b_system,
    "2.8": b_func,
    "3.1": g_poly,
    "3.2": b_factor,
    "3.3": g_quad,
    "3.4": g_vertex,
    "3.5": b_equiv,
    "3.6": b_rational,
    "3.7": b_radical,
    "3.8": b_exp_growth,
    "4.1": b_context_ratio,
    "4.2": b_table,
    "4.3": b_stats,
    "4.4": b_fit,
    "4.5": b_prob,
    "4.6": b_margin,
    "5.1": b_angles,
    "5.2": b_similar,
    "5.3": b_pythag,
    "5.4": b_trig,
    "5.5": b_area,
    "5.6": b_volume,
    "5.7": g_circle,
    "6.1": b_timing,
    "6.2": b_stems,
    "6.3": b_hand,
    "6.4": b_traps,
}


# --------------------------------------------------------------------------
# Independent recheck: read the prompt as a student would and recompute.
# --------------------------------------------------------------------------

_TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)


def to_sympy(text: str):
    """Parse the math a student sees: −, ×, ÷, ², ³, ^, √, π, implicit products."""
    t = text.strip().replace(MINUS, "-").replace("×", "*").replace("÷", "/").replace("π", "pi")
    t = t.replace("²", "**2").replace("³", "**3")
    t = re.sub(r"(?<![\w.])(\d+)/(\d+)(?![\w.])", r"(\1/\2)", t)  # 2/3 ÷ 4/5 is (2/3)/(4/5)
    t = re.sub(r"√\(", "sqrt(", t)
    t = re.sub(r"√(\d+|x)", r"sqrt(\1)", t)
    return parse_expr(t, transformations=_TRANSFORMS, local_dict={"x": X, "y": Y, "pi": sp.pi, "sqrt": sp.sqrt})


def spec_value(check: dict):
    """The exact value a numeric spec stands for."""
    kind = check["kind"]
    if kind == "number":
        return sp.Rational(check["value"])
    if kind == "pi":
        return sp.Rational(check["value"]) * sp.pi
    if kind == "radical":
        return check["coef"] * sp.sqrt(check["rad"])
    raise ValueError(kind)


def _solve_set(equation: str) -> set:
    lhs, rhs = equation.split("=")
    return {sp.nsimplify(root) for root in sp.solve(to_sympy(lhs) - to_sympy(rhs), X)}


def _eq(text: str):
    lhs, rhs = text.split("=")
    return to_sympy(lhs) - to_sympy(rhs)


_RULES: list[tuple[str, object]] = []


def _rule(pattern: str):
    def wrap(fn):
        _RULES.append((pattern, fn))
        return fn

    return wrap


@_rule(r"^Simplify \((.+)\)/\((.+)\), where x ≠ (\S+)\.$")
def _(top, bottom, excluded):
    if to_sympy(bottom).subs(X, to_sympy(excluded)) != 0:
        raise AssertionError("the excluded value does not zero the denominator")
    return sp.cancel(to_sympy(top) / to_sympy(bottom))


@_rule(r"^Solve x\^\((\d+)/(\d+)\) = (\d+) for x > 0\.$")
def _(p, q, v):
    return {sp.Integer(v) ** sp.Rational(int(q), int(p))}


@_rule(r"^Write (\S+) × 10\^([−-]?\d+) as an ordinary number\.$")
def _(coef, exp):
    return sp.Rational(coef) * sp.Rational(10) ** int(exp.replace(MINUS, "-"))


@_rule(r"^Evaluate √(\d+) × √(\d+)\.$")
def _(a, b):
    return sp.sqrt(int(a)) * sp.sqrt(int(b))


@_rule(r"^Evaluate (\d+)\^\(([−-]?\d+)/(\d+)\)\.$")
def _(base, p, q):
    return sp.Integer(base) ** sp.Rational(int(p.replace(MINUS, "-")), int(q))


@_rule(r"^A square has an area of (\d+) square units\. What is the length of its side\?")
def _(area):
    return sp.sqrt(int(area))


@_rule(r"^A number is divided by (\d+), and then (\d+) is added\. The result is (\d+)\. What is the number\?$")
def _(a, b, c):
    return (int(c) - int(b)) * int(a)


@_rule(r"^What is the (slope|y-intercept) of the line (.+ = .+)\?$")
def _(what, equation):
    y = sp.solve(_eq(equation), Y)[0]
    return sp.diff(y, X) if what == "slope" else y.subs(X, 0)


@_rule(r"^A line has slope (\S+) and passes through the point \((\S+), (\S+)\)\. What is its y-intercept\?$")
def _(m, x1, y1):
    return to_sympy(y1) - to_sympy(m) * to_sympy(x1)


@_rule(r"^At what value of x does the line y = (.+) cross the x-axis\?$")
def _(line):
    return {sp.solve(to_sympy(line), X)[0]}


@_rule(r"^Line ℓ is parallel to the line y = (.+) and passes through \((\S+), (\S+)\)\. What is the y-intercept of line ℓ\?$")
def _(line, x1, y1):
    m = sp.diff(to_sympy(line), X)
    return to_sympy(y1) - m * to_sympy(x1)


@_rule(r"^What is the slope of a line perpendicular to y = (.+)\?$")
def _(line):
    return -1 / sp.diff(to_sympy(line), X)


@_rule(r"^A plumber charges .* A (\d+)-hour job costs \$(\d+) and a (\d+)-hour job costs \$(\d+)\.")
def _(h1, c1, h2, c2):
    return sp.Rational(int(c2) - int(c1), int(h2) - int(h1))


@_rule(r"^Solve the system (.+ = .+) and (.+ = .+)\.$")
def _(first, second):
    sol = sp.solve([_eq(first), _eq(second)], [X, Y], dict=True)
    if len(sol) != 1:
        raise AssertionError(f"the system has {len(sol)} solutions")
    return (sol[0][X], sol[0][Y])


@_rule(r"^If (.+ = .+) and (.+ = .+), what is the value of (.+)\?$")
def _(first, second, target):
    sol = sp.solve([_eq(first), _eq(second)], [X, Y], dict=True)[0]
    return to_sympy(target).subs(sol)


@_rule(r"^A school sold (\d+) tickets\. Student tickets cost \$(\d+) and adult tickets cost \$(\d+)\. The tickets brought in \$(\d+)\.")
def _(total, s, a, money):
    students, adults = sp.symbols("students adults")
    sol = sp.solve([students + adults - int(total), int(s) * students + int(a) * adults - int(money)], [students, adults])
    return sol[students]


@_rule(r"^Pipe A alone fills a tank in (\d+) hours\. Pipe B alone fills it in (\d+) hours\.")
def _(a, b):
    return 1 / (sp.Rational(1, int(a)) + sp.Rational(1, int(b)))


@_rule(r"^A car travels (\d+) kilometers in (\d+) hours at a constant speed\. How many kilometers does it travel in (\d+) hours\?$")
def _(d, t1, t2):
    return sp.Rational(int(d), int(t1)) * int(t2)


@_rule(r"^A recipe uses (\d+) cups of flour for (\d+) cookies\. How many cups of flour are needed for (\d+) cookies\?$")
def _(cups, n1, n2):
    return sp.Rational(int(cups) * int(n2), int(n1))


@_rule(r"^On a map, (\d+) cm represents (\d+) km\. Two towns are (\d+) cm apart")
def _(a, b, c):
    return sp.Rational(int(b) * int(c), int(a))


@_rule(r"^The ratio of boys to girls in a club is (\d+):(\d+)\. There are (\d+) more girls than boys\.")
def _(a, b, d):
    boys = sp.Symbol("boys")
    girls = boys + int(d)
    value = sp.solve(int(b) * boys - int(a) * girls, boys)[0]
    return 2 * value + int(d)


@_rule(r"^A machine fills (\d+) bottles per minute\. How many bottles does it fill in (\S+) hours\?$")
def _(rate, hours):
    return int(rate) * 60 * sp.Rational(hours)


@_rule(r"^Two angles of a triangle measure (\d+)° and (\d+)°\.")
def _(a, b):
    return 180 - int(a) - int(b)


@_rule(r"^Triangle ABC is similar to triangle DEF, .* AB = (\S+), BC = (\S+), and DE = (\S+)\. What is EF\?$")
def _(ab, bc, de):
    return to_sympy(bc) * to_sympy(de) / to_sympy(ab)


@_rule(r"^A (\d+)-foot pole casts a (\d+)-foot shadow\. At the same time, a tree casts a (\d+)-foot shadow\.")
def _(h, s, big):
    return sp.Rational(int(h) * int(big), int(s))


@_rule(r"^An isosceles triangle has a vertex angle of (\d+)°\.")
def _(v):
    return sp.Rational(180 - int(v), 2)


@_rule(r"^Two triangles are similar\. Each side of the larger triangle is (\S+) times .* area of (\d+)\.")
def _(k, area):
    return to_sympy(k) ** 2 * int(area)


@_rule(r"^Triangle P has sides (\d+), (\d+), and (\d+)\. Triangle Q is similar to triangle P, and its longest side is (\d+)\.")
def _(a, b, c, longest):
    sides = sorted((int(a), int(b), int(c)))
    return sp.Rational(sum(sides) * int(longest), sides[-1])


@_rule(r"^An isosceles right triangle has legs of length (\d+)\.")
def _(leg):
    return int(leg) * sp.sqrt(2)


@_rule(r"^An isosceles right triangle has a hypotenuse of length (\S+)\.")
def _(hyp):
    return to_sympy(hyp) / sp.sqrt(2)


@_rule(r"^In a 30°-60°-90° triangle, the shorter leg is (\d+)\. What is the length of the (longer leg|hypotenuse)\?")
def _(short, which):
    return int(short) * (sp.sqrt(3) if which == "longer leg" else 2)


@_rule(r"^A rectangle is (\d+) units long and (\d+) units wide\. How long is its diagonal\?$")
def _(a, b):
    return sp.sqrt(int(a) ** 2 + int(b) ** 2)


@_rule(r"^A (\d+)-foot ladder leans against a wall\. Its foot is (\d+) feet from the wall\.")
def _(ladder, foot):
    return sp.sqrt(int(ladder) ** 2 - int(foot) ** 2)


@_rule(r"^What is the distance between the points \((\S+), (\S+)\) and \((\S+), (\S+)\)\?$")
def _(x1, y1, x2, y2):
    x1, y1, x2, y2 = (to_sympy(v) for v in (x1, y1, x2, y2))
    return sp.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)


_UNITS = {"kilometers": 1000, "meters": 1, "centimeters": sp.Rational(1, 100), "grams": 1, "kilograms": 1000, "liters": 1000, "milliliters": 1}


@_rule(r"^Convert (\S+) (kilometers|meters|centimeters|grams|kilograms|liters|milliliters) to (kilometers|meters|centimeters|grams|kilograms|liters|milliliters)\.$")
def _(amount, src, dst):
    return sp.Rational(amount) * _UNITS[src] / _UNITS[dst]


@_rule(r"^When (\S+) is written in scientific notation as a × 10\^n with 1 ≤ a < 10, what is n\?$")
def _(value):
    return sp.floor(sp.log(sp.Rational(value), 10))


@_rule(r"^Compute (.+)\. Write the result as an ordinary number\.$")
def _(expr):
    return to_sympy(expr)


@_rule(r"^A car travels at (\d+) kilometers per hour\. What is its speed in meters per second\?$")
def _(v):
    return sp.Rational(int(v) * 1000, 3600)


@_rule(r"^A pump moves (\d+) liters of water per minute\. How many liters does it move in (\d+) hours\?$")
def _(rate, hours):
    return int(rate) * 60 * int(hours)


@_rule(r"^(\d+) notebooks cost \$(\d+)\. What is the cost of one notebook")
def _(n, cost):
    return sp.Rational(int(cost), int(n))


@_rule(r"^A runner covers (\d+) meters in (\d+) seconds\. What is the runner's speed")
def _(d, t):
    return sp.Rational(int(d), int(t))


@_rule(r"^If (\d+) notebooks cost \$(\d+), how much do (\d+) notebooks cost")
def _(n1, c1, n2):
    return sp.Rational(int(c1), int(n1)) * int(n2)


@_rule(r"^Two quantities are in the ratio (\d+):(\d+)\. The larger quantity is (\d+)\. What is the sum")
def _(a, b, larger):
    return sp.Rational(int(larger), max(int(a), int(b))) * (int(a) + int(b))


@_rule(r"^Three parts are in the ratio (\d+):(\d+):(\d+) and add up to (\d+)\. What is the middle part\?$")
def _(a, b, c, total):
    return sp.Rational(int(total) * int(b), int(a) + int(b) + int(c))


@_rule(r"^A runner covers (\d+) meters in (\d+) seconds\. At the same rate, how many seconds does it take to cover (\d+) meters\?$")
def _(d1, t1, d2):
    return sp.Rational(int(d2) * int(t1), int(d1))


@_rule(r"^y varies (directly|inversely) with x, and y = (\S+) when x = (\S+)\. What is y when x = (\S+)\?$")
def _(how, y1, x1, x2):
    y1, x1, x2 = to_sympy(y1), to_sympy(x1), to_sympy(x2)
    return y1 / x1 * x2 if how == "directly" else y1 * x1 / x2


@_rule(r"^(\d+) painters finish a job in (\d+) days\. How many days do (\d+) painters need\?$")
def _(w1, d1, w2):
    return sp.Rational(int(w1) * int(d1), int(w2))


@_rule(r"^At (\d+) km per hour, a trip takes (\d+) hours\. How many hours does the same trip take at (\d+) km per hour\?$")
def _(v1, t1, v2):
    return sp.Rational(int(v1) * int(t1), int(v2))


@_rule(r"^For what value of k is (.+) equivalent to (.+) for all x\?$")
def _(left, right):
    k = sp.Symbol("k")
    diff = sp.expand(to_sympy(left) - to_sympy(right))
    sol = sp.solve(sp.Poly(diff, X).all_coeffs(), k, dict=True)
    if len(sol) != 1:
        raise AssertionError("no single k")
    return sol[0][k]


@_rule(r"^If (.+) = (\S+), what is the value of (.+)\?$")
def _(left, value, target):
    x0 = sp.solve(to_sympy(left) - to_sympy(value), X)[0]
    return to_sympy(target).subs(X, x0)


@_rule(r"^Without a calculator, evaluate (.+)\.$")
def _(expr):
    return to_sympy(expr)


@_rule(r"^The lines y = (.+) and y = (.+) intersect at one point\.")
def _(first, second):
    return {sp.solve(to_sympy(first) - to_sympy(second), X)[0]}


@_rule(r"^How many real solutions does the equation (.+ = .+) have\?$")
def _(equation):
    return len([r for r in sp.solve(_eq(equation), X) if r.is_real])


@_rule(r"^What is the positive x-intercept of the graph of y = (.+)\?$")
def _(expr):
    roots = [r for r in sp.solve(to_sympy(expr), X) if r.is_positive]
    if len(roots) != 1:
        raise AssertionError("not one positive intercept")
    return roots[0]


@_rule(r"^Evaluate (\S+) − (\S+) \+ (\S+)\.$")
def _(a, b, c):
    return to_sympy(a) - to_sympy(b) + to_sympy(c)


@_rule(r"^Evaluate \|(\d+) − (\d+)\| − \|(\S+)\|\.$")
def _(a, b, c):
    return abs(int(a) - int(b)) - abs(to_sympy(c))


@_rule(r"^At 6 a\.m\. the temperature was (\S+)°C\. By noon it rose (\d+) degrees, and by evening it fell (\d+) degrees\.")
def _(start, up, down):
    return to_sympy(start) + int(up) - int(down)


@_rule(r"^The equation \|(.+)\| = (\d+) has two solutions\. What is the (larger|smaller) one\?$")
def _(inside, b, which):
    roots = sp.solve(to_sympy(inside) - int(b), X) + sp.solve(to_sympy(inside) + int(b), X)
    return max(roots) if which == "larger" else min(roots)


@_rule(r"^Evaluate (\d*\.?\d+) ([×÷]) (\d*\.?\d+)\.$")
def _(a, op, b):
    return sp.Rational(a) * sp.Rational(b) if op == "×" else sp.Rational(a) / sp.Rational(b)


@_rule(r"^Evaluate (\S+) \+ (\d+)/(\d+)\. Give the answer as a decimal\.$")
def _(a, p, q):
    return sp.Rational(a) + sp.Rational(int(p), int(q))


@_rule(r"^A notebook costs \$(\S+) and a pen costs \$(\S+)\. How much do (\d+) notebooks and (\d+) pens? cost")
def _(book, pen, n, m):
    return int(n) * sp.Rational(book) + int(m) * sp.Rational(pen)


@_rule(r"^Which is greater, (\d+)/(\d+) or (\S+)\?")
def _(p, q, d):
    return max(sp.Rational(int(p), int(q)), sp.Rational(d))


@_rule(r"^A jacket that costs \$(\d+) is on sale for (\d+)% off\.")
def _(price, off):
    return int(price) * (1 - sp.Rational(int(off), 100))


@_rule(r"^After a (\d+)% increase, a price is \$(\S+)\. What was the original price")
def _(up, new):
    return sp.Rational(new) / (1 + sp.Rational(int(up), 100))


@_rule(r"^A population of (\d+) grows by (\d+)% each year\. What is the population after (\d+) years\?$")
def _(start, rate, years):
    return int(start) * (1 + sp.Rational(int(rate), 100)) ** int(years)


@_rule(r"^A price rises by (\d+)% and then falls by (\d+)%\. By what percent is the final price lower")
def _(up, down):
    return (1 - (1 + sp.Rational(int(up), 100)) * (1 - sp.Rational(int(down), 100))) * 100


@_rule(r"^Evaluate (\d+)\^(\d+) ÷ (\d+)\^(\d+)\.$")
def _(b1, m, b2, n):
    return sp.Rational(int(b1) ** int(m), int(b2) ** int(n))


@_rule(r"^Evaluate (\d+)\^0 \+ (\d+)\^\(−(\d+)\)\.$")
def _(b1, b2, m):
    return 1 + sp.Rational(1, int(b2) ** int(m))


@_rule(r"^If (\d+)\^x × (\d+)\^(\d+) = (\d+)\^(\d+), what is x\?$")
def _(b1, b2, e2, b3, e3):
    if not b1 == b2 == b3:
        raise AssertionError("bases differ")
    return int(e3) - int(e2)


@_rule(r"^If (\d+)\^x = (\d+)\^(\d+), what is x\?$")
def _(b1, b2, n):
    # b1^x = b2^n  ⇔  x = n·log(b2)/log(b1); both are powers of one prime here.
    x = sp.nsimplify(int(n) * sp.log(int(b2)) / sp.log(int(b1)), rational=True)
    if sp.Integer(int(b1)) ** x != sp.Integer(int(b2)) ** int(n):
        raise AssertionError("not an exact power")
    return x


@_rule(r"^The sum of three consecutive integers is (\d+)\. What is the largest")
def _(total):
    return sp.Rational(int(total) - 3, 3) + 2


@_rule(r"^Ali is (\d+) years older than Vali\. Together their ages add up to (\d+)\.")
def _(gap, total):
    return sp.Rational(int(total) - int(gap), 2)


@_rule(r"^Plan A costs \$(\d+) a month plus \$(\S+) per text\. Plan B costs \$(\S+) a month")
def _(base_a, extra, base_b):
    return (sp.Rational(base_b) - int(base_a)) / sp.Rational(extra)


@_rule(r"^A rectangle's length is (\d+) more than (twice|three times) its width\. Its perimeter is (\d+)\.")
def _(plus, times, perim):
    m = 2 if times == "twice" else 3
    w = sp.Symbol("w")
    return sp.solve(2 * (w + m * w + int(plus)) - int(perim), w)[0]


@_rule(r"^A quantity of (\d+) (grows|shrinks) by (\d+)% each year\. What is it after (\d+) years\?$")
def _(start, how, rate, years):
    r = sp.Rational(int(rate), 100)
    return int(start) * (1 + r if how == "grows" else 1 - r) ** int(years)


@_rule(r"^A substance loses half its mass every (\d+) hours\. Starting with (\d+) grams, how many grams remain after (\d+) hours\?$")
def _(period, start, hours):
    return int(start) * sp.Rational(1, 2) ** sp.Rational(int(hours), int(period))


@_rule(r"^The graphs of y = x² and y = (.+) intersect at two points\. What is the larger x-coordinate\?$")
def _(line):
    return max(sp.solve(X**2 - to_sympy(line), X))


@_rule(r"^The function f\(t\) = (\d+)\((\S+)\)\^t models a value after t years\. By what percent does the value (increase|decrease)")
def _(a, factor, how):
    change = (sp.Rational(factor) - 1) * 100
    return change if how == "increase" else -change


@_rule(r"^The mean of four numbers is (\d+)\. Three of them are (\d+), (\d+), and (\d+)\.")
def _(mean, a, b, c):
    return 4 * int(mean) - int(a) - int(b) - int(c)


@_rule(r"^What is the mode of ([\d, ]+)\?$")
def _(values):
    counts = collections.Counter(int(v) for v in values.split(","))
    (value, top), *rest = counts.most_common()
    if rest and rest[0][1] == top:
        raise AssertionError("no single mode")
    return value


@_rule(r"^What is the median of ([\d, ]+)\?$")
def _(values):
    data = sorted(int(v) for v in values.split(","))
    mid = len(data) // 2
    return data[mid] if len(data) % 2 else sp.Rational(data[mid - 1] + data[mid], 2)


@_rule(r"^The mean of (\d+) test scores is (\d+)\. What score on test \d+ would make the mean of all (\d+) scores equal to (\d+)\?$")
def _(n, mean, n1, target):
    return int(n1) * int(target) - int(n) * int(mean)


@_rule(r"^A bag has (\d+) red, (\d+) blue, and (\d+) green marbles\. One marble is drawn at random\. What is the probability that it is not red\?$")
def _(red, blue, green):
    return sp.Rational(int(blue) + int(green), int(red) + int(blue) + int(green))


@_rule(r"^A fair coin is flipped and a fair six-sided die is rolled\. What is the probability of getting heads and a number greater than (\d+)\?$")
def _(k):
    return sp.Rational(1, 2) * sp.Rational(len([v for v in range(1, 7) if v > int(k)]), 6)


@_rule(r"^A class has (\d+) girls and (\d+) boys\. (\d+) of the girls and (\d+) of the boys wear glasses\.")
def _(girls, boys, g_yes, b_yes):
    return sp.Rational(int(g_yes), int(g_yes) + int(b_yes))


@_rule(r"^A bag has (\d+) red and (\d+) blue marbles\. Two marbles are drawn at random without replacement\.")
def _(red, blue):
    r, n = int(red), int(red) + int(blue)
    return sp.Rational(r, n) * sp.Rational(r - 1, n - 1)


@_rule(r"^In a random sample of (\d+) students, (\d+) prefer online classes\. .* school's (\d+) students")
def _(sample, part, population):
    return sp.Rational(int(part), int(sample)) * int(population)


@_rule(r"^A survey reports an interval from (\d+)% to (\d+)%\.")
def _(low, high):
    return sp.Rational(int(high) - int(low), 2)


@_rule(r"^In a random sample of (\d+) voters, (\d+) support a new park\.")
def _(sample, count):
    return sp.Rational(int(count), int(sample)) * 100


@_rule(r"^A survey estimates that (\d+)% of a town's (\d+) residents .* margin of error of (\d+) percentage points\. What is the (largest|smallest) number")
def _(estimate, population, margin, which):
    share = int(estimate) + (int(margin) if which == "largest" else -int(margin))
    return sp.Rational(share * int(population), 100)


@_rule(r"^Two parallel lines are cut by a transversal\. One angle measures (\d+)°\. What is the measure of its (same-side interior|alternate interior) angle")
def _(a, which):
    return 180 - int(a) if which == "same-side interior" else int(a)


@_rule(r"^An exterior angle of a triangle measures (\d+)°\. One of the two remote interior angles measures (\d+)°\.")
def _(ext, known):
    return int(ext) - int(known)


@_rule(r"^Two (supplementary|complementary) angles measure \((.+)\)° and \((.+)\)°\. What is the value of x\?$")
def _(kind, first, second):
    total = 180 if kind == "supplementary" else 90
    return sp.solve(to_sympy(first) + to_sympy(second) - total, X)[0]


@_rule(r"^What is the sum of the interior angles of a polygon with (\d+) sides")
def _(n):
    return 180 * (int(n) - 2)


@_rule(r"^What is the measure of each interior angle of a regular polygon with (\d+) sides")
def _(n):
    return sp.Rational(180 * (int(n) - 2), int(n))


@_rule(r"^In right triangle ABC, angle C is the right angle and (sin|cos) A = (\d+)/(\d+)\. What is (sin|cos) B\?$")
def _(fn_a, p, q, fn_b):
    if fn_a == fn_b:
        raise AssertionError("expected the cofunction")
    return sp.Rational(int(p), int(q))


@_rule(r"^In a right triangle, the hypotenuse is (\d+) and sin A = (\d+)/(\d+)\.")
def _(hyp, p, q):
    return int(hyp) * sp.Rational(int(p), int(q))


@_rule(r"^Angle A is acute and (sin|cos|tan) A = (\d+)/(\d+)\. What is (sin|tan) A\?$")
def _(fn, p, q, ask):
    angle = sp.Symbol("A")
    value = sp.Rational(int(p), int(q))
    solved = [r for r in sp.solve(getattr(sp, fn)(angle) - value, angle) if 0 < r.evalf() < sp.pi / 2]
    return sp.nsimplify(getattr(sp, ask)(solved[0]))


@_rule(r"^If (sin|cos)\(x°\) = (sin|cos)\((\d+)°\) and 0 < x < 90")
def _(f1, f2, given):
    if f1 == f2:
        raise AssertionError("expected the cofunction")
    return 90 - int(given)


@_rule(r"^A rectangle is (\d+) meters? long and (\d+) centimeters wide\. What is its area in square centimeters\?$")
def _(m, cm):
    return int(m) * 100 * int(cm)


@_rule(r"^A rate rises from (\d+)% to (\d+)%\. By what percent did the rate increase\?$")
def _(old, new):
    return sp.Rational(int(new) - int(old), int(old)) * 100


@_rule(r"^A number increased by (\d+) is (\d+)\. What is the number\?$")
def _(extra, total):
    return int(total) - int(extra)


@_rule(r"^Tickets cost \$(\d+) each plus a \$(\d+) fee\. The total is \$(\d+)\.")
def _(rate, fee, total):
    return sp.Rational(int(total) - int(fee), int(rate))


@_rule(r"^Three times a number, decreased by (\d+), is (\S+)\. What is the number\?$")
def _(gap, total):
    return (to_sympy(total) + int(gap)) / 3


@_rule(r"^Two lines cross and one angle is (\d+)°\. What is the vertical angle")
def _(a):
    return int(a)


@_rule(r"^Convert (\S+) hours to minutes\.$")
def _(hours):
    return sp.Rational(hours) * 60


@_rule(r"^Triangle B is similar to triangle A with scale factor (\d+)\. A side of triangle A is (\d+)\.")
def _(factor, side):
    return int(factor) * int(side)


@_rule(r"^If a = (\S+) and b = (\S+), what is the value of a² − 2ab \+ b\?$")
def _(a, b):
    a, b = to_sympy(a), to_sympy(b)
    return a**2 - 2 * a * b + b


_RULES.insert(0, _RULES.pop())  # before the general "If … and …" system rule


@_rule(r"^A club spends (\d+)/(\d+) of its budget on books and (\d+)/(\d+) on food\.")
def _(a, b, c, d):
    return 1 - sp.Rational(int(a), int(b)) - sp.Rational(int(c), int(d))


@_rule(r"^(\d+)/(\d+) of a number is (\d+)\. What is the number\?$")
def _(a, b, part):
    return int(part) / sp.Rational(int(a), int(b))


@_rule(r"^What is the value of (.+) when x = (\S+)\?$")
def _(expr, x0):
    return to_sympy(expr).subs(X, to_sympy(x0))


@_rule(r"^A rectangle has length (.+) and width (.+)\. Write an expression for its perimeter\.$")
def _(length, width):
    return sp.expand(2 * (to_sympy(length) + to_sympy(width)))


@_rule(r"^What is the sum of the solutions of (.+ = .+)\?$")
def _(equation):
    return sum(sp.solve(_eq(equation), X))


@_rule(r"^A rectangle has an area of (\d+)\. Its length is multiplied by (\d+) and its width by (\d+)\.")
def _(area, p, q):
    return int(area) * int(p) * int(q)


@_rule(r"^A rectangle has an area of (\d+) and a length of (\d+)\. What is its perimeter\?$")
def _(area, length):
    return 2 * (int(length) + sp.Rational(int(area), int(length)))


@_rule(r"^A cube has a volume of (\d+)\. Each edge is multiplied by (\d+)\.")
def _(volume, factor):
    return int(volume) * int(factor) ** 3


@_rule(r"^A rectangular tank is (\d+) cm long and (\d+) cm wide\. It is filled with water to a depth of (\d+) cm\.")
def _(a, b, depth):
    return sp.Rational(int(a) * int(b) * int(depth), 1000)


@_rule(r"^A (\d+)-minute module has (\d+) questions\. You spend (\S+) minutes on each of the first (\d+) questions\.")
def _(total, count, pace, first):
    return int(total) - int(first) * sp.Rational(pace)


@_rule(r"^A (\d+)-minute module has (\d+) questions\. After (\d+) minutes you have answered (\d+)\.")
def _(total, count, spent, done):
    return sp.Rational(int(total) - int(spent), int(count) - int(done))


@_rule(r"^If (\S+) = (.+), what is y in terms of x\?$")
def _(left, right):
    return sp.solve(to_sympy(left) - to_sympy(right), Y)[0]


@_rule(r"^A \$(\d+) item is discounted by (\d+)%\. How many dollars are taken off\?$")
def _(price, p):
    return sp.Rational(int(price) * int(p), 100)


@_rule(r"^A \$(\d+) jacket is (\d+)% off\. What is the sale price")
def _(price, p):
    return sp.Rational(int(price) * (100 - int(p)), 100)


@_rule(r"^Sales tax is (\S+)%\. How many dollars of tax are collected on a \$(\d+) purchase\?$")
def _(p, price):
    return sp.Rational(p) * int(price) / 100


@_rule(r"^A class has (\d+) students and (\d+)% are absent\. How many students are present\?$")
def _(total, p):
    return sp.Rational(int(total) * (100 - int(p)), 100)


@_rule(r"^A model predicts (\S+), and the actual value is (\S+)\. What is the residual\?$")
def _(predicted, actual):
    return to_sympy(actual) - to_sympy(predicted)


@_rule(r"^A triangle has base (\d+) and height (\d+)\. What is its area\?$")
def _(base, height):
    return sp.Rational(int(base) * int(height), 2)


@_rule(r"^A rectangle is (\d+) by (\d+)\. What is its area\?$")
def _(a, b):
    return int(a) * int(b)


@_rule(r"^A trapezoid has bases (\d+) and (\d+) and height (\d+)\. What is its area\?$")
def _(b1, b2, h):
    return sp.Rational((int(b1) + int(b2)) * int(h), 2)


@_rule(r"^A box is (\d+) by (\d+) by (\d+)\. What is its volume\?$")
def _(a, b, c):
    return int(a) * int(b) * int(c)


@_rule(r"^A test has (\d+) modules of (\d+) questions each\.")
def _(modules, each):
    return int(modules) * int(each)


@_rule(r"^How many seconds are in (\d+) minutes\?$")
def _(minutes):
    return int(minutes) * 60


@_rule(r"^(\d+) minutes remain for (\d+) questions\.")
def _(minutes, questions):
    return sp.Rational(int(minutes), int(questions))


@_rule(r"^A (\d+)-question module has (\d+) answers filled in\.")
def _(count, answered):
    return int(count) - int(answered)


@_rule(r"^What value of x satisfies x \+ (\d+) = (\d+)\?$")
def _(add, right):
    return int(right) - int(add)


def _recompute_more(prompt: str):
    for pattern, fn in _RULES:
        m = re.match(pattern, prompt)
        if m:
            return fn(*m.groups())
    return None


_FIRST = len(_RULES)


@_rule(r"^A gym charges a \$(\d+) joining fee and \$(\d+) per month\. After how many months will the total cost be \$(\d+)\?$")
def _(fee, rate, total):
    return sp.Rational(int(total) - int(fee), int(rate))


@_rule(r"^For what value of k does the equation (\d+)\((.+)\) = kx(?: ([+−]) (\d+))? have infinitely many solutions\?$")
def _(m, inner, sign, const):
    const = 0 if const is None else (int(const) if sign == "+" else -int(const))
    left = sp.expand(int(m) * to_sympy(inner))
    if left.subs(X, 0) != const:
        raise AssertionError("constants differ: no k works")
    return left.coeff(X)


@_rule(r"^A phone plan costs \$(\d+) a month plus \$(\d+) for each gigabyte of data\. .* at most \$(\d+)\?$")
def _(base, per, budget):
    return sp.floor(sp.Rational(int(budget) - int(base), int(per)))


@_rule(r"^What is the greatest integer x that satisfies (.+) < (\S+)\?$")
def _(lhs, rhs):
    expr = to_sympy(lhs) - to_sympy(rhs)
    if expr.coeff(X) <= 0:
        raise AssertionError("expected a positive x coefficient")
    return sp.ceiling(sp.solve(expr, X)[0]) - 1


@_rule(r"^If f\(x\) = (.+) and f\(a\) = (\S+), what is the value of a\?$")
def _(rule, value):
    (root,) = sp.solve(to_sympy(rule) - to_sympy(value), X)
    return root


@_rule(r"^If g\(x\) = (.+), what is g\((\S+)\)\?$")
def _(rule, x0):
    return to_sympy(rule).subs(X, to_sympy(x0))


@_rule(r"^If f\(x\) = (.+) and g\(x\) = x², what is f\(g\((\S+)\)\)\?$")
def _(rule, x0):
    return to_sympy(rule).subs(X, to_sympy(x0) ** 2)


@_rule(r"^f is a linear function with f\((\S+)\) = (\S+) and f\((\S+)\) = (\S+)\. What is f\((\S+)\)\?$")
def _(x1, y1, x2, y2, x3):
    x1, y1, x2, y2, x3 = (to_sympy(v) for v in (x1, y1, x2, y2, x3))
    return y1 + (y2 - y1) / (x2 - x1) * (x3 - x1)


@_rule(r"^In a table, x = 1, 2, 3, 4 gives y = (.+)\. The pattern is linear\. What is y when x = (\d+)\?$")
def _(values, target):
    ys = [to_sympy(v) for v in values.split(", ")]
    steps = {b - a for a, b in zip(ys, ys[1:])}
    if len(steps) != 1:
        raise AssertionError("table is not linear")
    return ys[0] + steps.pop() * (int(target) - 1)


@_rule(r"^The rule y = (.+) fits a table of values\. For what value of x is y = (\S+)\?$")
def _(rule, value):
    (root,) = sp.solve(to_sympy(rule) - to_sympy(value), X)
    return root


@_rule(r"^A table shows that a tank holds (\d+) liters after (\d+) hours and (\d+) liters after (\d+) hours")
def _(y1, h1, y2, h2):
    rate = sp.Rational(int(y2) - int(y1), int(h2) - int(h1))
    return int(y1) - rate * int(h1)


@_rule(r"^A table shows that (\d+) of the (\d+) students surveyed chose science")
def _(part, total):
    return sp.Rational(int(part) * 100, int(total))


@_rule(r"^The line of best fit y = (\S+)x \+ (\d+) models .* (increase each month|price at release)\?$")
def _(slope, start, ask):
    return sp.Rational(slope) if ask.startswith("increase") else int(start)


@_rule(r"^A line of best fit is y = (.+)\. At x = (\d+), the actual value is (\d+)\. What is the residual")
def _(rule, x0, actual):
    return int(actual) - to_sympy(rule).subs(X, int(x0))


@_rule(r"^A line of best fit passes through \((\S+), (\S+)\) and \((\S+), (\S+)\)\. What does it predict at x = (\d+)\?$")
def _(x1, y1, x2, y2, x3):
    x1, y1, x2, y2, x3 = (to_sympy(v) for v in (x1, y1, x2, y2, x3))
    return y1 + (y2 - y1) / (x2 - x1) * (x3 - x1)


@_rule(r"^A scatterplot has (\d+) points\. (\d+) lie above the line of best fit and (\d+) lie exactly on it\.")
def _(n, above, on):
    return int(n) - int(above) - int(on)


_NEW = _RULES[_FIRST:]
del _RULES[_FIRST:]
_RULES[:0] = _NEW  # these specific shapes go before the general rules


def _recompute(code: str, prompt: str):
    """Return what the prompt asks for, computed from the prompt text alone, or None."""
    found = _recompute_more(prompt)
    if found is not None:
        return found
    m = re.match(r"^Find the \w+ (.+) as a simplified fraction\.$", prompt)
    if m:
        return to_sympy(m.group(1))
    m = re.match(r"^Evaluate (.+)\.$", prompt)
    if m and code in ("1.1", "1.2", "1.8"):
        return to_sympy(m.group(1).replace("|", "Abs(", 1).replace("|", ")", 1).replace("|", "Abs(", 1).replace("|", ")", 1))
    m = re.match(r"^What is the distance on the number line between (\S+) and (\S+)\?$", prompt)
    if m:
        return abs(to_sympy(m.group(2)) - to_sympy(m.group(1)))
    m = re.match(r"^Write (\S+) as a simplified fraction\.$", prompt)
    if m and code == "1.8":
        return to_sympy(m.group(1))
    m = re.match(r"^Simplify √(\d+)\.$", prompt)
    if m:
        return sp.sqrt(int(m.group(1)))
    m = re.match(r"^Write (\S+) × 10\^(\d+) as an ordinary number\.$", prompt)
    if m:
        return sp.Rational(m.group(1)) * 10 ** int(m.group(2))
    m = re.match(r"^(?:Simplify|Expand|Write an expression equivalent to) (.+?)(?: with no parentheses)?\.$", prompt)
    if m:
        return sp.expand(to_sympy(m.group(1)))
    m = re.match(r"^Factor (.+)\.$", prompt)
    if m:
        return sp.expand(to_sympy(m.group(1)))
    m = re.match(r"^Solve the system x \+ y = (\S+) and x − y = (\S+)\.$", prompt)
    if m:
        sol = sp.solve([X + Y - to_sympy(m.group(1)), X - Y - to_sympy(m.group(2))], [X, Y], dict=True)[0]
        return (sol[X], sol[Y])
    m = re.match(r"^Solve (.+) ([<>≤≥]) (.+)\.$", prompt)
    if m:
        relation = {"<": "<", ">": ">", "≤": "<=", "≥": ">="}[m.group(2)]
        solved = sp.solve_univariate_inequality(sp.Rel(to_sympy(m.group(1)), to_sympy(m.group(3)), relation), X, relational=False)
        return solved
    m = re.match(r"^Solve (.+ = .+)\.$", prompt)
    if m and code in ("2.2", "2.3", "3.3", "3.6", "3.7", "1.7", "6.3", "6.4"):
        return _solve_set(m.group(1))
    m = re.match(r"^What is the slope of the line through \((\S+), (\S+)\) and \((\S+), (\S+)\)\?$", prompt)
    if m:
        x1, y1, x2, y2 = (to_sympy(g) for g in m.groups())
        return (y2 - y1) / (x2 - x1)
    m = re.match(r"^If f\(x\) = (.+), what is f\((\S+)\)\?$", prompt)
    if m:
        return to_sympy(m.group(1)).subs(X, to_sympy(m.group(2)))
    m = re.match(r"^What is the (minimum|maximum) value of y = (.+)\?$", prompt)
    if m:
        expr = to_sympy(m.group(2))
        vertex = sp.solve(sp.diff(expr, X), X)[0]
        lead = sp.Poly(expr, X).LC()
        if (lead > 0) != (m.group(1) == "minimum"):
            raise AssertionError(f"{prompt}: the parabola opens the wrong way")
        return expr.subs(X, vertex)
    m = re.match(r"^The rule y = (.+) fits a table of values\. What is y when x = (\S+)\?$", prompt)
    if m:
        return to_sympy(m.group(1)).subs(X, to_sympy(m.group(2)))
    m = re.match(r"^A line of best fit is y = (.+)\. What does it predict at x = (\S+)\?$", prompt)
    if m:
        return to_sympy(m.group(1)).subs(X, to_sympy(m.group(2)))
    m = re.match(r"^In a right triangle, the side opposite angle A is (\d+), the side adjacent to angle A is (\d+), and the hypotenuse is (\d+)\. What is (sin|cos|tan) A\?$", prompt)
    if m:
        a, b, c, fn = int(m.group(1)), int(m.group(2)), int(m.group(3)), m.group(4)
        if a * a + b * b != c * c:
            raise AssertionError(f"{prompt}: not a right triangle")
        return {"sin": sp.Rational(a, c), "cos": sp.Rational(b, c), "tan": sp.Rational(a, b)}[fn]
    m = re.match(r"^What is the radius of the circle (.+) = (\d+)\?$", prompt)
    if m:
        return sp.sqrt(int(m.group(2)))
    m = re.match(r"^A circle has radius (\d+)\. What is its area\?", prompt)
    if m:
        return sp.pi * int(m.group(1)) ** 2
    m = re.match(r"^A cylinder has radius (\d+) and height (\d+)\.", prompt)
    if m:
        return sp.pi * int(m.group(1)) ** 2 * int(m.group(2))
    m = re.match(r"^A cone has radius (\d+) and height (\d+)\.", prompt)
    if m:
        return sp.pi * int(m.group(1)) ** 2 * int(m.group(2)) / 3
    m = re.match(r"^A sphere has radius (\d+)\.", prompt)
    if m:
        return sp.Rational(4, 3) * sp.pi * int(m.group(1)) ** 3
    m = re.match(r"^A circle has radius (\d+)\. What is the length of a (\d+)° arc\?", prompt)
    if m:
        return sp.Rational(int(m.group(2)), 360) * 2 * sp.pi * int(m.group(1))
    m = re.match(r"^A sector has radius (\d+) and central angle (\d+)°\.", prompt)
    if m:
        return sp.Rational(int(m.group(2)), 360) * sp.pi * int(m.group(1)) ** 2
    m = re.match(r"^A circle has radius (\d+)\. A student squares the diameter", prompt)
    if m:
        return sp.pi * int(m.group(1)) ** 2
    m = re.match(r"^What is (\d+)% of (\d+)\?", prompt)
    if m:
        return sp.Rational(int(m.group(1)), 100) * int(m.group(2))
    m = re.match(r"^(\S+) is what percent of (\d+)\?$", prompt)
    if m:
        return to_sympy(m.group(1)) / int(m.group(2)) * 100
    m = re.match(r"^Write (\d+)/(\d+) as a percent\.$", prompt)
    if m:
        return sp.Rational(int(m.group(1)), int(m.group(2))) * 100
    m = re.match(r"^Write (\d+)% as a simplified fraction\.$", prompt)
    if m:
        return sp.Rational(int(m.group(1)), 100)
    m = re.match(r"^(\S+) is (\d+)% of what number\?$", prompt)
    if m:
        return to_sympy(m.group(1)) * 100 / int(m.group(2))
    m = re.match(r"^Write the fraction (\d+)/(\d+) as a decimal\.$", prompt)
    if m:
        return sp.Rational(int(m.group(1)), int(m.group(2)))
    m = re.match(r"^Write the decimal (\S+) as a simplified fraction\.$", prompt)
    if m:
        return sp.Rational(m.group(1))
    m = re.match(r"^Add (\d+)/(\d+) and (\d+)/(\d+)\. Give a simplified fraction\.$", prompt)
    if m:
        a, b, c, d = (int(g) for g in m.groups())
        return sp.Rational(a, b) + sp.Rational(c, d)
    m = re.match(r"^A value goes from (\d+) to (\d+)\. By what percent did it (?:increase|decrease)\?$", prompt)
    if m:
        old, new = int(m.group(1)), int(m.group(2))
        return sp.Rational(abs(new - old), old) * 100
    m = re.match(r"^A value goes from (\d+) to (\d+)\. A student divides the change by \d+\. What is the correct percent increase\?$", prompt)
    if m:
        old, new = int(m.group(1)), int(m.group(2))
        return sp.Rational(new - old, old) * 100
    m = re.match(r"^To find (\d+)% of (\d+), a student", prompt)
    if m:
        return sp.Rational(int(m.group(1)), 100) * int(m.group(2))
    m = re.match(r"^A price of (\d+) rises by (\d+)% and then falls by (\d+)%\.", prompt)
    if m:
        start, up, down = (int(g) for g in m.groups())
        return start * sp.Rational(100 + up, 100) * sp.Rational(100 - down, 100)
    m = re.match(r"^What is the (mean|median|range) of (\d+), (\d+), and (\d+)\?$", prompt)
    if m:
        values = sorted(int(g) for g in m.groups()[1:])
        return {"mean": sp.Rational(sum(values), 3), "median": values[1], "range": values[2] - values[0]}[m.group(1)]
    m = re.match(r"^A bag has (\d+) red, (\d+) blue, and (\d+) green marbles\. .* that it is (red|blue|green)\?$", prompt)
    if m:
        counts = dict(zip(("red", "blue", "green"), (int(g) for g in m.groups()[:3])))
        return sp.Rational(counts[m.group(4)], sum(counts.values()))
    m = re.match(r"^A survey estimate is (\d+)% with a margin of error of (\d+) percentage points?\. What is the (lower|upper) end", prompt)
    if m:
        estimate, margin = int(m.group(1)), int(m.group(2))
        return estimate - margin if m.group(3) == "lower" else estimate + margin
    m = re.match(r"^Two adjacent angles form a straight line\. One measures (\d+)°", prompt)
    if m:
        return 180 - int(m.group(1))
    m = re.match(r"^What is the complement of a (\d+)° angle", prompt)
    if m:
        return 90 - int(m.group(1))
    m = re.match(r"^A right triangle has legs (\d+) and (\d+)\. What is the hypotenuse\?$", prompt)
    if m:
        return sp.sqrt(int(m.group(1)) ** 2 + int(m.group(2)) ** 2)
    m = re.match(r"^A right triangle has hypotenuse (\d+) and one leg (\d+)\. What is the other leg\?$", prompt)
    if m:
        return sp.sqrt(int(m.group(1)) ** 2 - int(m.group(2)) ** 2)
    m = re.match(r"^Two parts are in the ratio (\d+):(\d+) and total (\d+)\. What is the (smaller|larger) part\?$", prompt)
    if m:
        a, b, total = int(m.group(1)), int(m.group(2)), int(m.group(3))
        return sp.Rational(total * (a if m.group(4) == "smaller" else b), a + b)
    m = re.match(r"^Red and blue paint are mixed in the ratio (\d+):(\d+)\. How many liters of red are in (\d+) liters", prompt)
    if m:
        red, blue, total = (int(g) for g in m.groups())
        return sp.Rational(red * total, red + blue)
    m = re.match(r"^A quantity starts at (\d+) and doubles (once|twice|\d+ times)\.", prompt)
    if m:
        times = {"once": 1, "twice": 2}.get(m.group(2)) or int(m.group(2).split()[0])
        return int(m.group(1)) * 2**times
    m = re.match(r"^If x ([+−]) (\d+) = y, what is x in terms of y\?$", prompt)
    if m:
        c = int(m.group(2))
        return Y - c if m.group(1) == "+" else Y + c
    return None


def _same(got, check: dict) -> bool:
    kind = check["kind"]
    if kind in ("number", "pi", "radical"):
        return sp.simplify(got - spec_value(check)) == 0
    if kind == "expression":
        var = Y if check["var"] == "y" else X
        expected = sp.sympify(check["expr"], locals={check["var"]: var})
        return sp.expand(got - expected) == 0
    if kind == "set":
        return set(got) == {sp.Rational(v) for v in check["values"]}
    if kind == "pair":
        return tuple(got) == tuple(sp.Rational(v) for v in check["values"])
    if kind == "inequality":
        bound = sp.Rational(check["value"])
        expected = {
            "<": sp.Interval.open(-sp.oo, bound),
            "<=": sp.Interval(-sp.oo, bound),
            ">": sp.Interval.open(bound, sp.oo),
            ">=": sp.Interval(bound, sp.oo),
        }[check["op"]]
        return got == expected
    raise ValueError(kind)


def _is_squarefree(n: int) -> bool:
    return all(n % (i * i) for i in range(2, math.isqrt(n) + 1))


def _answer_matches_spec(row: dict) -> str | None:
    """Parse the displayed answer on its own and compare it with the spec.

    This never reuses the formatter that wrote the answer, so a formatting bug
    shows up as a disagreement instead of agreeing with itself.
    """
    check, answer = row["check"], row["answer"]
    kind = check["kind"]
    plain = answer.replace(MINUS, "-")
    if kind == "number":
        value = sp.Rational(check["value"])
        shown = plain.removeprefix("x = ").removesuffix("%").removesuffix("°")
        if sp.Rational(shown) != value:
            return f"answer {answer!r} is not {value}"
        if bool(check.get("percent")) != answer.endswith("%"):
            return f"percent flag and answer {answer!r} disagree"
        if check.get("simplest") and "/" in shown and sp.Rational(shown).q != int(shown.split("/")[1]):
            return f"answer {answer!r} is not in lowest terms"
        if check.get("form") == "decimal" and "/" in shown:
            return f"decimal answer {answer!r} is a fraction"
        if check.get("form") == "fraction" and "." in shown:
            return f"fraction answer {answer!r} is a decimal"
        return None
    if kind == "pi":
        if "π" not in answer or sp.simplify(to_sympy(answer) - spec_value(check)) != 0:
            return f"answer {answer!r} is not {spec_value(check)}"
        return None
    if kind == "radical":
        m = re.fullmatch(r"(\d*)√(\d+)|(\d+)", answer)
        if not m:
            return f"radical answer {answer!r} is not of the form a√b"
        if m.group(3):
            coef, rad = int(m.group(3)), 1
        else:
            coef, rad = int(m.group(1) or 1), int(m.group(2))
        if not _is_squarefree(rad) or (coef, rad) != (check["coef"], check["rad"]):
            return f"answer {answer!r} is not the simplified radical {check}"
        return None
    if kind == "expression":
        var = Y if check["var"] == "y" else X
        expected = sp.sympify(check["expr"], locals={check["var"]: var})
        if sp.expand(to_sympy(answer) - expected) != 0:
            return f"answer {answer!r} is not {expected}"
        if check["form"] == "factored":
            factors = re.findall(r"\(([^()]+)\)", answer)
            if len(factors) != 2 or any(sp.Poly(to_sympy(f), var).degree() != 1 for f in factors):
                return f"factored answer {answer!r} is not two linear factors"
        elif "(" in answer:
            return f"simplified answer {answer!r} still has parentheses"
        return None
    if kind == "set":
        shown = re.fullmatch(r"x = (\S+) or x = (\S+)", answer)
        if not shown or {to_sympy(v) for v in shown.groups()} != {sp.Rational(v) for v in check["values"]}:
            return f"answer {answer!r} does not list {check['values']}"
        return None
    if kind == "pair":
        shown = re.fullmatch(r"x = (\S+), y = (\S+)", answer)
        if not shown or tuple(to_sympy(v) for v in shown.groups()) != tuple(sp.Rational(v) for v in check["values"]):
            return f"answer {answer!r} != pair {check['values']}"
        return None
    if kind == "inequality":
        shown = re.fullmatch(r"x ([<>≤≥]) (\S+)", answer)
        ops = {"<": "<", ">": ">", "≤": "<=", "≥": ">="}
        if not shown or ops[shown.group(1)] != check["op"] or to_sympy(shown.group(2)) != sp.Rational(check["value"]):
            return f"answer {answer!r} != inequality {check}"
        return None
    return f"unknown check kind {kind}"


def recheck_bank(bank: dict[str, list[dict]]) -> list[str]:
    errors: list[str] = []
    recomputed = 0
    for code, rows in bank.items():
        for row in rows:
            where = f"bank {code} #{row['id']}"
            problem = _answer_matches_spec(row)
            if problem:
                errors.append(f"{where}: {problem}")
            try:
                got = _recompute(code, row["promptEn"])
            except Exception as exc:  # noqa: BLE001 — report the prompt that would not parse
                errors.append(f"{where}: could not read the prompt {row['promptEn']!r}: {exc}")
                continue
            if got is None:
                continue
            recomputed += 1
            if row["check"]["kind"] == "number" and isinstance(got, set):
                if len(got) != 1:
                    errors.append(f"{where}: prompt {row['promptEn']!r} has solutions {got}, key says one number")
                    continue
                got = next(iter(got))
            if not _same(got, row["check"]):
                errors.append(f"{where}: prompt {row['promptEn']!r} gives {got}, key says {row['check']}")
    if recomputed < 2000:
        errors.append(f"only {recomputed} bank prompts were recomputed independently")
    return errors


# Registers more question types and their recheck rules in BUILDERS and _RULES.
from guide import bank_varied  # noqa: E402, F401


def question_type(prompt: str) -> str:
    """The prompt without its numbers and signs: two prompts of one type differ only in values."""
    text = re.sub(r"\d+([.,]\d+)?", "N", prompt)
    text = re.sub(r"[+−-]", "±", text)
    text = re.sub(r"\bN(?=[a-z(√])", "", text)  # 3x and x are the same type
    return re.sub(r"\s+", " ", text)


MIN_TYPES = 6


def check_variety(bank: dict[str, list[dict]]) -> list[str]:
    """Every lesson needs several question types, and the SAT level needs its own."""
    errors = []
    for code, rows in bank.items():
        types = {question_type(row["promptEn"]) for row in rows}
        if len(types) < MIN_TYPES:
            errors.append(f"bank {code}: only {len(types)} question types, need {MIN_TYPES}")
        lower = {question_type(row["promptEn"]) for row in rows if row["level"] != "sat"}
        for row in rows:
            if row["level"] == "sat" and question_type(row["promptEn"]) in lower:
                errors.append(f"bank {code} #{row['id']}: SAT item repeats an easier type: {row['promptEn']!r}")
    return errors


def build_bank() -> dict[str, list[dict]]:
    if set(BUILDERS) != set(CODES):
        raise RuntimeError(f"builder mismatch {set(CODES) ^ set(BUILDERS)}")
    bank = {code: take(builder) for code, builder in BUILDERS.items()}
    errors = recheck_bank(bank) + check_variety(bank)
    if errors:
        raise RuntimeError(f"{len(errors)} bank item(s) failed the recheck:\n" + "\n".join(errors[:40]))
    return bank


if __name__ == "__main__":
    # bank_varied registers into guide.bank, not into this __main__ copy.
    from guide.bank import build_bank as build

    data = build()
    print(len(data), "lessons,", sum(len(rows) for rows in data.values()), "items, all rechecked")
