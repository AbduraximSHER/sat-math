"""More question types for the lessons whose bank was too uniform.

Same contract as guide/bank.py: a function takes a running number j and returns
one item, `staged` puts the functions into the easy, medium and SAT pools, and a
rule reads the English prompt back and recomputes the answer on its own.

guide/bank.py imports this module at the bottom, so BUILDERS and the rules below
are always registered.
"""

from __future__ import annotations

import itertools
import math
import re

import sympy as sp

from guide.bank import (
    BUILDERS, MINUS, X, Y, _RULES, _eq, _rule, _solve_set, binomial, c_expr, c_num, c_pi, c_set, combo, dec, item, num,
    par, pct, pi_text, poly, staged, to_sympy, IN_TERMS_OF_PI,
    d_greater, d_mixed, d_money, d_mult, eg_factor, eg_half, eg_rate, eg_system, ex_base, ex_div, ex_solve, ex_zero,
    fa_match, fa_sum, g_change, g_circle, g_decimals, g_exp_growth, g_expr, g_factor, g_hand, g_percent, g_prob,
    g_radical, g_rational, g_roots, g_vertex, g_volume, h_count, h_dec, h_frac, h_meet, h_xint, pc_compound, pc_net,
    pc_original, pc_sale, pr_coin_die, pr_not, pr_table, pr_two_draws, q_cancel, q_plus, q_shift, q_two, q_work, r_mult,
    r_product, r_quot, r_square_side, r_sum, v_binom, v_direct, v_inverse, v_painters, v_prop, v_speed, vo_scale, vo_tank,
    x_coef, x_extr, x_frac_exp, x_negpow, x_pow, xe_perimeter, xe_value,
)

R = sp.Rational
_OLD_RULES = len(_RULES)


def rows(*table):
    """Turn a hand-picked table into an item function: @rows((1, 2), (3, 4)) def f(a, b)."""

    def wrap(fn):
        return lambda j: fn(*table[j % len(table)])

    return wrap


def grid(*ranges, keep=lambda *_: True):
    """All allowed parameter combinations, spread out so neighbours look different."""
    found = [combo_ for combo_ in itertools.product(*ranges) if keep(*combo_)]
    step = max(1, int(len(found) * 0.618))
    while math.gcd(step, len(found)) != 1:
        step += 1
    return [found[(i * step) % len(found)] for i in range(len(found))]


def only(fn, ok):
    """The same item function without the items that fail `ok`."""
    good: list[dict] = []
    state = {"next": 0}

    def pick_good(j: int) -> dict:
        while len(good) <= j:
            row = fn(state["next"])
            state["next"] += 1
            if state["next"] > 20_000:
                raise RuntimeError("no items pass the filter")
            if ok(row):
                good.append(row)
        # Items are shared between calls, and `take` writes the id into them.
        return dict(good[j])

    return pick_good


def signed(value) -> str:
    """+ 3 or − 3, to follow another term."""
    return f"{MINUS if value < 0 else '+'} {num(abs(value))}"


# --------------------------------------------------------------------------
# 1.3 Decimals
# --------------------------------------------------------------------------


@rows((R(9, 2), R(3, 4)), (R(18, 5), R(2, 5)), (R(21, 2), R(5, 4)), (R(63, 10), R(9, 10)), (R(39, 5), R(3, 5)))
def dh_speed(km, hours):
    speed = km / hours
    return item(
        f"A runner covers {dec(km)} km in {dec(hours)} hours. What is the runner's average speed, in km per hour?",
        f"Yuguruvchi {dec(km)} km masofani {dec(hours)} soatda bosib o'tdi. O'rtacha tezligi soatiga necha km?",
        dec(speed),
        f"Speed = distance ÷ time = {dec(km)} ÷ {dec(hours)} = {dec(speed)}.",
        f"Tezlik = masofa ÷ vaqt = {dec(km)} ÷ {dec(hours)} = {dec(speed)}.",
        c_num(speed),
    )


@rows((R(12, 5), 3, 20), (R(18, 5), 9, 20), (R(21, 5), 7, 20), (R(27, 5), 9, 25), (R(33, 10), 3, 20))
def dh_pieces(length, p, q):
    count = length / R(p, q)
    return item(
        f"A rope {dec(length)} meters long is cut into equal pieces, each {p}/{q} meter long. How many pieces are there?",
        f"Uzunligi {dec(length)} metr arqon har biri {p}/{q} metr bo'lgan teng bo'laklarga kesildi. Nechta bo'lak chiqdi?",
        num(count),
        f"Write {p}/{q} as {dec(R(p, q))}. Then {dec(length)} ÷ {dec(R(p, q))} = {num(count)}.",
        f"{p}/{q} ni {dec(R(p, q))} deb yozing. So'ng {dec(length)} ÷ {dec(R(p, q))} = {num(count)}.",
        c_num(count),
    )


@rows((R(6, 5), R(2, 25), 150), (R(3, 2), R(3, 50), 200), (R(5, 4), R(1, 10), 120), (R(7, 5), R(1, 20), 300), (R(11, 10), R(9, 100), 200))
def dh_fuel(price, use, km):
    cost = price * use * km
    return item(
        f"A car uses {dec(use)} liters of fuel per km, and fuel costs ${dec(price)} per liter. What does the fuel for a {km}-km trip cost, in dollars?",
        f"Mashina har km ga {dec(use)} litr yoqilg'i sarflaydi, bir litri {dec(price)} dollar. {km} km yo'l uchun yoqilg'i necha dollar turadi?",
        dec(cost),
        f"Liters: {dec(use)} × {km} = {dec(use * km)}. Cost: {dec(use * km)} × {dec(price)} = {dec(cost)}.",
        f"Litrlar: {dec(use)} × {km} = {dec(use * km)}. Narxi: {dec(use * km)} × {dec(price)} = {dec(cost)}.",
        c_num(cost),
    )


@rows((R(2, 5), 3, 5), (R(1, 4), 3, 8), (R(3, 10), 3, 4), (R(3, 25), 3, 5), (R(1, 20), 7, 10))
def dh_solve(a, p, q):
    x = R(p, q) / a
    return item(
        f"If {dec(a)}x = {p}/{q}, what is the value of x?",
        f"Agar {dec(a)}x = {p}/{q} bo'lsa, x ning qiymati necha?",
        dec(x),
        f"{p}/{q} = {dec(R(p, q))}. Divide both sides by {dec(a)}: x = {dec(R(p, q))} ÷ {dec(a)} = {dec(x)}.",
        f"{p}/{q} = {dec(R(p, q))}. Ikki tomonni {dec(a)} ga bo'ling: x = {dec(R(p, q))} ÷ {dec(a)} = {dec(x)}.",
        c_num(x),
    )


def no_whole_fraction(row: dict) -> bool:
    """6/6 is just 1, not a fraction worth adding."""
    return not re.search(r"\b(\d+)/\1\b", row["promptEn"])


BUILDERS["1.3"] = lambda k, basics=only(g_decimals, no_whole_fraction): staged(
    k, (basics,), (d_mult, d_mixed, d_money, d_greater), (dh_speed, dh_pieces, dh_fuel, dh_solve)
)


@_rule(r"^A runner covers (\S+) km in (\S+) hours\. What is the runner's average speed, in km per hour\?$")
def _(km, hours):
    return sp.solve(R(hours) * X - R(km), X)[0]


@_rule(r"^A rope (\S+) meters long is cut into equal pieces, each (\d+)/(\d+) meter long\. How many pieces are there\?$")
def _(length, p, q):
    return sp.solve(X * R(int(p), int(q)) - R(length), X)[0]


@_rule(r"^A car uses (\S+) liters of fuel per km, and fuel costs \$(\S+) per liter\. .* a (\d+)-km trip")
def _(use, price, km):
    return R(price) * int(km) * R(use)


@_rule(r"^If (\d*\.\d+)x = (\d+)/(\d+), what is the value of x\?$")
def _(a, p, q):
    return sp.solve(R(a) * X - R(int(p), int(q)), X)[0]


# --------------------------------------------------------------------------
# 1.4 Percent
# --------------------------------------------------------------------------


@rows((20, 45, 200), (40, 25, 180), (30, 50, 240), (60, 35, 300), (25, 80, 90))
def ph_nested(p, q, n):
    part = R(p * q * n, 10_000)
    return item(
        f"{p}% of {q}% of a number is {num(part)}. What is the number?",
        f"Biror sonning {q} foizining {p} foizi {num(part)} ga teng. Bu son necha?",
        str(n),
        f"{p}% of {q}% is {dec(R(p, 100))} × {dec(R(q, 100))} = {dec(R(p * q, 10_000))} of the number. {num(part)} ÷ {dec(R(p * q, 10_000))} = {n}.",
        f"{q} foizning {p} foizi — sonning {dec(R(p, 100))} × {dec(R(q, 100))} = {dec(R(p * q, 10_000))} qismi. {num(part)} ÷ {dec(R(p * q, 10_000))} = {n}.",
        c_num(n),
    )


def ph_reverse(j: int) -> dict:
    p = (125, 250, 160, 400, 80)[j % 5]
    back = R(10_000, p)
    return item(
        f"If a is {p}% of b, then b is what percent of a?",
        f"Agar a soni b ning {p} foizi bo'lsa, b soni a ning necha foizi?",
        pct(back),
        f"a = {dec(R(p, 100))}b, so b = a ÷ {dec(R(p, 100))} = {dec(R(100, p))}a. That is {pct(back)}.",
        f"a = {dec(R(p, 100))}b, demak b = a ÷ {dec(R(p, 100))} = {dec(R(100, p))}a. Bu {pct(back)}.",
        c_num(back, percent=True),
    )


@rows((400, 45, 30), (500, 40, 35), (600, 55, 20), (800, 25, 45), (300, 60, 15))
def ph_group(total, girls, chess):
    first = R(total * girls, 100)
    value = first * R(chess, 100)
    return item(
        f"A school has {total} students. {girls}% of them are girls, and {chess}% of the girls play chess. How many girls play chess?",
        f"Maktabda {total} o'quvchi bor. Ularning {girls} foizi qizlar, qizlarning {chess} foizi shaxmat o'ynaydi. Nechta qiz shaxmat o'ynaydi?",
        num(value),
        f"Girls: {girls}% of {total} = {num(first)}. Chess players: {chess}% of {num(first)} = {num(value)}.",
        f"Qizlar: {total} ning {girls} foizi = {num(first)}. Shaxmatchilar: {num(first)} ning {chess} foizi = {num(value)}.",
        c_num(value),
    )


@rows((20, 15, 5), (30, 20, 10), (12, 25, 3), (40, 18, 5), (16, 30, 8))
def ph_dilute(liters, p, water):
    salt = R(liters * p, 100)
    new = salt / (liters + water) * 100
    return item(
        f"A tank has {liters} liters of a solution that is {p}% acid. Then {water} liters of water are added. What percent of the new solution is acid?",
        f"Idishda {liters} litr {p} foizli kislota eritmasi bor. Unga {water} litr suv qo'shildi. Yangi eritmaning necha foizi kislota?",
        pct(new),
        f"The acid stays {dec(salt)} liters, but the total is now {liters + water}. {dec(salt)} ÷ {liters + water} = {pct(new)}.",
        f"Kislota {dec(salt)} litrligicha qoladi, jami esa {liters + water} litr. {dec(salt)} ÷ {liters + water} = {pct(new)}.",
        c_num(new, percent=True),
    )


BUILDERS["1.4"] = lambda k: staged(k, (g_percent,), (g_percent,), (ph_nested, ph_reverse, ph_group, ph_dilute))


@_rule(r"^(\d+)% of (\d+)% of a number is (\S+)\. What is the number\?$")
def _(p, q, part):
    return sp.solve(X * R(int(q), 100) * R(int(p), 100) - to_sympy(part), X)[0]


@_rule(r"^If a is (\d+)% of b, then b is what percent of a\?$")
def _(p):
    b = 700
    return R(b) / (b * R(int(p), 100)) * 100


@_rule(r"^A school has (\d+) students\. (\d+)% of them are girls, and (\d+)% of the girls play chess\.")
def _(total, girls, chess):
    return int(total) * R(int(girls) * int(chess), 10_000)


@_rule(r"^A tank has (\d+) liters of a solution that is (\d+)% acid\. Then (\d+) liters of water")
def _(liters, p, water):
    return R(int(liters) * int(p), int(liters) + int(water))


# --------------------------------------------------------------------------
# 1.5 Percent change
# --------------------------------------------------------------------------


@rows((20, 25), (50, 40), (25, 20), (40, 15), (60, 30))
def ch_of_original(up, down):
    value = R((100 + up) * (100 - down), 100)
    return item(
        f"A price rises by {up}% and then falls by {down}%. The final price is what percent of the original price?",
        f"Narx {up}% ga oshdi, so'ng {down}% ga tushdi. Oxirgi narx dastlabki narxning necha foizi?",
        pct(value),
        f"Multiply the factors: {dec(R(100 + up, 100))} × {dec(R(100 - down, 100))} = {dec(value / 100)}, which is {pct(value)}.",
        f"Ko'paytuvchilarni ko'paytiring: {dec(R(100 + up, 100))} × {dec(R(100 - down, 100))} = {dec(value / 100)}, ya'ni {pct(value)}.",
        c_num(value, percent=True),
    )


@rows((150, 20, 10), (200, 30, 10), (80, 25, 20), (250, 40, 20), (120, 50, 10))
def ch_two_discounts(start, first, second):
    factor = R((100 - first) * (100 - second), 10_000)
    paid = start * factor
    return item(
        f"A coat is marked down {first}%. An extra {second}% is then taken off the sale price, and the coat costs ${dec(paid)}. What was the original price, in dollars?",
        f"Palto {first}% arzonlashtirildi. So'ng chegirmadagi narxdan yana {second}% olib tashlandi va palto {dec(paid)} dollar bo'ldi. Dastlabki narx necha dollar edi?",
        str(start),
        f"The coat costs {dec(R(100 - first, 100))} × {dec(R(100 - second, 100))} = {dec(factor)} of the original. {dec(paid)} ÷ {dec(factor)} = {start}.",
        f"Palto dastlabki narxning {dec(R(100 - first, 100))} × {dec(R(100 - second, 100))} = {dec(factor)} qismi turadi. {dec(paid)} ÷ {dec(factor)} = {start}.",
        c_num(start),
    )


@rows((20, 10), (50, 20), (30, 10), (25, 40), (10, 40))
def ch_area(length, width):
    value = R((100 + length) * (100 + width), 100) - 100
    return item(
        f"The length of a rectangle increases by {length}% and its width increases by {width}%. By what percent does its area increase?",
        f"To'g'ri to'rtburchakning bo'yi {length}% ga, eni {width}% ga oshdi. Yuzi necha foizga oshadi?",
        pct(value),
        f"Area is multiplied by {dec(R(100 + length, 100))} × {dec(R(100 + width, 100))} = {dec(value / 100 + 1)}, an increase of {pct(value)}.",
        f"Yuza {dec(R(100 + length, 100))} × {dec(R(100 + width, 100))} = {dec(value / 100 + 1)} ga ko'paytiriladi, ya'ni {pct(value)} ga oshadi.",
        c_num(value, percent=True),
    )


@rows((5000, 4500, 20), (8000, 7200, 25), (4000, 3000, 40), (6000, 4800, 50), (2000, 1600, 30))
def ch_two_years(start, middle, up):
    end = middle * R(100 + up, 100)
    value = (end / start - 1) * 100
    return item(
        f"A town's population falls from {start} to {middle} in one year and then grows by {up}% the next year. By what percent did it grow over the two years?",
        f"Shahar aholisi bir yilda {start} dan {middle} ga kamaydi, keyingi yili {up}% ga o'sdi. Ikki yilda aholi necha foizga o'sgan?",
        pct(value),
        f"After two years: {middle} × {dec(R(100 + up, 100))} = {num(end)}. Compare with {start}: {num(end)} ÷ {start} = {dec(end / start)}, so {pct(value)}.",
        f"Ikki yildan keyin: {middle} × {dec(R(100 + up, 100))} = {num(end)}. {start} bilan solishtiring: {num(end)} ÷ {start} = {dec(end / start)}, demak {pct(value)}.",
        c_num(value, percent=True),
    )


def whole_number(row: dict) -> bool:
    return "/" not in row["answer"] and "." not in row["answer"]


BUILDERS["1.5"] = lambda k, compound=only(pc_compound, whole_number): staged(
    k, (g_change,), (pc_sale, pc_original, compound, pc_net), (ch_of_original, ch_two_discounts, ch_area, ch_two_years)
)


@_rule(r"^A price rises by (\d+)% and then falls by (\d+)%\. The final price is what percent of the original price\?$")
def _(up, down):
    price = R(1000)
    price += price * int(up) / 100
    price -= price * int(down) / 100
    return price / 10


@_rule(r"^A coat is marked down (\d+)%\. An extra (\d+)% is then taken off the sale price, and the coat costs \$(\S+)\. What")
def _(first, second, paid):
    sale = X - X * R(int(first), 100)
    return sp.solve(sale - sale * R(int(second), 100) - R(paid), X)[0]


@_rule(r"^The length of a rectangle increases by (\d+)% and its width increases by (\d+)%\.")
def _(length, width):
    a, b = R(200), R(300)
    return ((a + a * int(length) / 100) * (b + b * int(width) / 100) - a * b) / (a * b) * 100


@_rule(r"^A town's population falls from (\d+) to (\d+) in one year and then grows by (\d+)% the next year\.")
def _(start, middle, up):
    end = R(int(middle)) + R(int(middle) * int(up), 100)
    return (end - int(start)) * 100 / int(start)


# --------------------------------------------------------------------------
# 1.7 Proportions
# --------------------------------------------------------------------------


@rows((6, 4, 21), (10, 4, 35), (9, 6, 24), (14, 8, 49), (15, 6, 40))
def vh_find_x(y1, x1, y2):
    x2 = R(y2 * x1, y1)
    k = R(y1, x1)
    return item(
        f"y varies directly with x, and y = {y1} when x = {x1}. For what value of x is y = {y2}?",
        f"y x ga to'g'ri proporsional va x = {x1} bo'lganda y = {y1}. x ning qanday qiymatida y = {y2} bo'ladi?",
        num(x2),
        f"y = kx with k = {y1}/{x1} = {num(k)}. Then x = {y2} ÷ ({num(k)}) = {num(x2)}.",
        f"y = kx, bunda k = {y1}/{x1} = {num(k)}. Demak x = {y2} ÷ ({num(k)}) = {num(x2)}.",
        c_num(x2),
    )


@rows((3, 2, 5), (2, 3, 7), (4, 5, 3), (6, 2, 4), (5, 3, 2))
def vh_square(x1, k, x2):
    return item(
        f"y varies directly with the square of x, and y = {k * x1 * x1} when x = {x1}. What is y when x = {x2}?",
        f"y x ning kvadratiga to'g'ri proporsional va x = {x1} bo'lganda y = {k * x1 * x1}. x = {x2} bo'lganda y necha?",
        str(k * x2 * x2),
        f"y = kx², so {k * x1 * x1} = k × {x1 * x1} and k = {k}. Then y = {k} × {x2 * x2} = {k * x2 * x2}.",
        f"y = kx², demak {k * x1 * x1} = k × {x1 * x1} va k = {k}. So'ng y = {k} × {x2 * x2} = {k * x2 * x2}.",
        c_num(k * x2 * x2),
    )


@rows((3, 4, 2, 5), (5, 6, 3, 10), (2, 7, 7, 9), (4, 9, 3, 8), (5, 8, 4, 15))
def vh_chain(a, b, c, d):
    value = R(a * c, b * d)
    return item(
        f"If x/y = {a}/{b} and y/z = {c}/{d}, what is x/z?",
        f"Agar x/y = {a}/{b} va y/z = {c}/{d} bo'lsa, x/z necha?",
        num(value),
        f"Multiply: (x/y) × (y/z) = x/z, because y cancels. ({a}/{b}) × ({c}/{d}) = {num(value)}.",
        f"Ko'paytiring: (x/y) × (y/z) = x/z, chunki y qisqaradi. ({a}/{b}) × ({c}/{d}) = {num(value)}.",
        c_num(value),
    )


@rows((2, -1, 3, 1, 4, 2), (3, 1, 5, 1, 2, 3), (2, 3, 7, 1, 1, 4), (4, -2, 6, 1, 5, 3), (5, -3, 8, 1, 6, 4))
def vh_both(a, b, p, c, d, q):
    # (ax + b)/p = (cx + d)/q
    left, right = a * X + b, c * X + d
    x = sp.solve(q * left - p * right, X)[0]
    return item(
        f"If ({poly(left)})/{p} = ({poly(right)})/{q}, what is the value of x?",
        f"Agar ({poly(left)})/{p} = ({poly(right)})/{q} bo'lsa, x ning qiymati necha?",
        num(x),
        f"Cross-multiply: {q}({poly(left)}) = {p}({poly(right)}), so {poly(sp.expand(q * left))} = {poly(sp.expand(p * right))} and x = {num(x)}.",
        f"Ayqash ko'paytiring: {q}({poly(left)}) = {p}({poly(right)}), demak {poly(sp.expand(q * left))} = {poly(sp.expand(p * right))} va x = {num(x)}.",
        c_num(x),
    )


BUILDERS["1.7"] = lambda k: staged(k, (v_prop, v_direct), (v_inverse, v_painters, v_speed, v_binom), (vh_find_x, vh_square, vh_chain, vh_both))


@_rule(r"^y varies directly with x, and y = (\d+) when x = (\d+)\. For what value of x is y = (\d+)\?$")
def _(y1, x1, y2):
    return sp.solve(R(int(y1), int(x1)) - int(y2) / X, X)[0]


@_rule(r"^y varies directly with the square of x, and y = (\d+) when x = (\d+)\. What is y when x = (\d+)\?$")
def _(y1, x1, x2):
    return int(y1) * R(int(x2), int(x1)) ** 2


@_rule(r"^If x/y = (\d+)/(\d+) and y/z = (\d+)/(\d+), what is x/z\?$")
def _(a, b, c, d):
    z = R(1000)
    y = z * R(int(c), int(d))
    return y * R(int(a), int(b)) / z


@_rule(r"^If (\(.+\)/\d+) = (\(.+\)/\d+), what is the value of x\?$")
def _(left, right):
    return set(sp.solve(to_sympy(left) - to_sympy(right), X))


# --------------------------------------------------------------------------
# 1.8 Exponent rules
# --------------------------------------------------------------------------


@rows(*grid(range(2, 11), range(2, 5), range(2, 5), keep=lambda b, m, n: m != n and (b ** (m + n) <= 1100 or b == 10)))
def xs_product(base, m, n):
    value = base ** (m + n)
    return item(
        f"Evaluate {base}^{m} × {base}^{n}.",
        f"{base}^{m} × {base}^{n} ning qiymatini toping.",
        str(value),
        f"Same base: add the exponents. {base}^{m + n} = {value}.",
        f"Asos bir xil: ko'rsatkichlarni qo'shing. {base}^{m + n} = {value}.",
        c_num(value),
    )


@rows(*grid(range(2, 11), range(2, 4), range(2, 4), keep=lambda b, m, n: b ** (m * n) <= 1300 or b == 10))
def xs_power(base, m, n):
    value = base ** (m * n)
    return item(
        f"Evaluate ({base}^{m})^{n}.",
        f"({base}^{m})^{n} ning qiymatini toping.",
        str(value),
        f"Power of a power: multiply the exponents. {base}^{m * n} = {value}.",
        f"Darajaning darajasi: ko'rsatkichlarni ko'paytiring. {base}^{m * n} = {value}.",
        c_num(value),
    )


@rows(*grid(range(2, 11), range(2, 5), keep=lambda b, m: b**m <= 1000))
def xs_negative(base, m):
    value = R(1, base**m)
    return item(
        f"Write {base}^({MINUS}{m}) as a simplified fraction.",
        f"{base}^({MINUS}{m}) ni qisqartirilgan kasr qilib yozing.",
        num(value),
        f"A negative exponent means the reciprocal: 1/{base}^{m} = {num(value)}.",
        f"Manfiy daraja — teskari son: 1/{base}^{m} = {num(value)}.",
        c_num(value, simplest=True, form="fraction"),
    )


@rows(*grid(range(2, 9), range(2, 8), range(1, 7), keep=lambda a, b, c: c < a + b and a != b and c not in (a, b)))
def xs_letters(a, b, c):
    n = a + b - c
    top = "x" if c == 1 else f"x^{c}"
    return item(
        f"If x^{a} × x^{b} ÷ {top} = x^n for all x > 1, what is n?",
        f"Agar barcha x > 1 uchun x^{a} × x^{b} ÷ {top} = x^n bo'lsa, n necha?",
        str(n),
        f"Add when you multiply, subtract when you divide: n = {a} + {b} {MINUS} {c} = {n}.",
        f"Ko'paytirishda qo'shing, bo'lishda ayiring: n = {a} + {b} {MINUS} {c} = {n}.",
        c_num(n),
    )


@rows((2, 5, 3), (3, 7, 2), (5, 4, 2), (2, 9, 4), (10, 6, 3))
def xh_shift(base, v, n):
    value = v * base**n
    return item(
        f"If {base}^x = {v}, what is the value of {base}^(x + {n})?",
        f"Agar {base}^x = {v} bo'lsa, {base}^(x + {n}) ning qiymati necha?",
        str(value),
        f"{base}^(x + {n}) = {base}^x × {base}^{n} = {v} × {base**n} = {value}. You do not need x itself.",
        f"{base}^(x + {n}) = {base}^x × {base}^{n} = {v} × {base**n} = {value}. x ning o'zini topish shart emas.",
        c_num(value),
    )


@rows((3, 2, -1, 3), (2, 3, 1, 7), (5, 2, 1, 5), (2, 4, -3, 9), (3, 5, -6, 4))
def xh_linear(base, a, b, n):
    x = R(n - b, a)
    return item(
        f"If {base}^({poly(a * X + b)}) = {base**n}, what is x?",
        f"Agar {base}^({poly(a * X + b)}) = {base**n} bo'lsa, x necha?",
        num(x),
        f"{base**n} = {base}^{n}, so {poly(a * X + b)} = {n} and x = {num(x)}.",
        f"{base**n} = {base}^{n}, demak {poly(a * X + b)} = {n} va x = {num(x)}.",
        c_num(x),
    )


@rows((2, 2, 3, 10), (2, 3, 2, 11), (3, 2, 2, 7), (2, 4, 2, 13), (5, 2, 3, 8))
def xh_mixed(p, m, b, n):
    a = n - m * b
    return item(
        f"If {p}^a × {p**m}^b = {p}^{n} and b = {b}, what is a?",
        f"Agar {p}^a × {p**m}^b = {p}^{n} va b = {b} bo'lsa, a necha?",
        str(a),
        f"{p**m} = {p}^{m}, so {p**m}^{b} = {p}^{m * b}. Then a + {m * b} = {n} and a = {a}.",
        f"{p**m} = {p}^{m}, demak {p**m}^{b} = {p}^{m * b}. So'ng a + {m * b} = {n} va a = {a}.",
        c_num(a),
    )


@rows((2, 4, 3, 5), (3, 2, 1, 4), (2, 3, 2, 6), (2, 5, 2, 4), (3, 3, 2, 2))
def xh_classic(p, a, b, c):
    value = p**c
    right = f"{p**b}^y"
    return item(
        f"If {combo((a, 'x'), (-b, 'y'))} = {c}, what is the value of {p**a}^x ÷ {right}?",
        f"Agar {combo((a, 'x'), (-b, 'y'))} = {c} bo'lsa, {p**a}^x ÷ {right} ning qiymati necha?",
        str(value),
        f"Use base {p}: {p**a}^x = {p}^({a}x) and {right} = {p}^({combo((b, 'y'))}). The quotient is {p}^({combo((a, 'x'), (-b, 'y'))}) = {p}^{c} = {value}.",
        f"{p} asosga keltiring: {p**a}^x = {p}^({a}x) va {right} = {p}^({combo((b, 'y'))}). Bo'linma {p}^({combo((a, 'x'), (-b, 'y'))}) = {p}^{c} = {value}.",
        c_num(value),
    )


BUILDERS["1.8"] = lambda k: staged(
    k, (xs_product, xs_power, xs_negative, xs_letters), (ex_div, ex_zero, ex_solve, ex_base), (xh_shift, xh_linear, xh_mixed, xh_classic)
)


@_rule(r"^If x\^(\d+) × x\^(\d+) ÷ x(?:\^(\d+))? = x\^n for all x > 1, what is n\?$")
def _(a, b, c):
    value = 2 ** int(a) * 2 ** int(b) // 2 ** int(c or 1)
    return value.bit_length() - 1


@_rule(r"^If (\d+)\^x = (\d+), what is the value of \d+\^\(x \+ (\d+)\)\?$")
def _(base, v, n):
    value = int(v)
    for _step in range(int(n)):
        value *= int(base)
    return value


@_rule(r"^If (\d+)\^\((.+)\) = (\d+), what is x\?$")
def _(base, exponent, value):
    n = next(i for i in range(20) if int(base) ** i == int(value))
    return sp.solve(to_sympy(exponent) - n, X)[0]


@_rule(r"^If (\d+)\^a × (\d+)\^b = (\d+)\^(\d+) and b = (\d+), what is a\?$")
def _(p, q, r, n, b):
    left = R(int(r)) ** int(n) / int(q) ** int(b)
    return next(i for i in range(40) if int(p) ** i == left)


@_rule(r"^If (.+) = (\d+), what is the value of (\d+)\^x ÷ (\d+)\^y\?$")
def _(left, c, p, q):
    # Any point on the line gives the same quotient: use y = 0 and y = 1.
    values = set()
    for y in (0, 1):
        x = sp.solve(to_sympy(left).subs(Y, y) - int(c), X)[0]
        values.add(sp.simplify(sp.Integer(int(p)) ** x / sp.Integer(int(q)) ** y))
    return values


# --------------------------------------------------------------------------
# 1.9 Square roots
# --------------------------------------------------------------------------


@rows((5, 3), (4, 7), (3, 11), (6, 5), (7, 2))
def rh_inside(a, b):
    n = a * a * b
    return item(
        f"If {a}√{b} = √n, what is the value of n?",
        f"Agar {a}√{b} = √n bo'lsa, n ning qiymati necha?",
        str(n),
        f"Square both sides: n = {a}² × {b} = {a * a} × {b} = {n}.",
        f"Ikki tomonni kvadratga ko'taring: n = {a}² × {b} = {a * a} × {b} = {n}.",
        c_num(n),
    )


@rows((7, 3), (11, 5), (13, 6), (10, 7), (15, 2))
def rh_conjugate(a, b):
    return item(
        f"What is the value of (√{a} + √{b})(√{a} {MINUS} √{b})?",
        f"(√{a} + √{b})(√{a} {MINUS} √{b}) ning qiymati necha?",
        str(a - b),
        f"This is a difference of squares: (√{a})² {MINUS} (√{b})² = {a} {MINUS} {b} = {a - b}.",
        f"Bu kvadratlar ayirmasi: (√{a})² {MINUS} (√{b})² = {a} {MINUS} {b} = {a - b}.",
        c_num(a - b),
    )


@rows((2, 3, 5), (3, 2, 4), (2, 5, 3), (5, 2, 2), (3, 7, 2))
def rh_area(a, b, k):
    side = sp.Integer(a) * k
    area = side * k * a * b
    return item(
        f"A rectangle has side lengths {a}√{b} and {a * k * k}√{b}. What is its area?",
        f"To'g'ri to'rtburchakning tomonlari {a}√{b} va {a * k * k}√{b}. Yuzi necha?",
        str(area),
        f"Multiply outside and inside: {a} × {a * k * k} = {a * a * k * k} and √{b} × √{b} = {b}. Area = {area}.",
        f"Ildiz oldidagi va ildizlarni alohida ko'paytiring: {a} × {a * k * k} = {a * a * k * k}, √{b} × √{b} = {b}. Yuza = {area}.",
        c_num(area),
    )


BUILDERS["1.9"] = lambda k, roots=only(g_roots, lambda row: row["check"]["coef"] != 1): staged(
    k, (roots, r_product), (r_mult, r_sum), (r_quot, r_square_side, rh_inside, rh_conjugate, rh_area)
)


@_rule(r"^If (\d+)√(\d+) = √n, what is the value of n\?$")
def _(a, b):
    return sp.expand((int(a) * sp.sqrt(int(b))) ** 2)


@_rule(r"^What is the value of (\(√\d+ \+ √\d+\)\(√\d+ − √\d+\))\?$")
def _(expr):
    return sp.expand(to_sympy(expr))


@_rule(r"^A rectangle has side lengths (\d+)√(\d+) and (\d+)√(\d+)\. What is its area\?$")
def _(a, b, c, d):
    return int(a) * sp.sqrt(int(b)) * int(c) * sp.sqrt(int(d))


# --------------------------------------------------------------------------
# 2.1 Expressions
# --------------------------------------------------------------------------


def simplify_item(expr: str, sen: str, suz: str) -> dict:
    value = sp.expand(to_sympy(expr))
    return item(f"Simplify {expr}.", f"{expr} ifodasini soddalashtiring.", poly(value), sen, suz, c_expr(value))


@rows(*grid(range(2, 7), (-5, -4, -3, -2, 2, 3, 4), range(1, 10), keep=lambda a, b, c: c != a and c != a * b))
def el_minus(a, b, c):
    expr = f"{c}x {MINUS} {a}{binomial(1, b)}"
    opened = f"{c}x {MINUS} {a}x {signed(-a * b)}" if c != 1 else f"x {MINUS} {a}x {signed(-a * b)}"
    expr = expr.replace("1x", "x", 1) if c == 1 else expr
    answer = poly(sp.expand(c * X - a * (X + b)))
    return simplify_item(
        expr,
        f"The minus reaches both terms: {opened}. Combine: {answer}.",
        f"Minus ikkala hadga ham tegadi: {opened}. Birlashtiring: {answer}.",
    )


@rows(*grid(range(2, 6), (-3, -1, 1, 2, 4), range(2, 6), (-4, -2, 1, 3), keep=lambda a, b, c, d: a != c and a * b != c * d))
def el_two(a, b, c, d):
    expr = f"{a}{binomial(1, b)} {MINUS} {c}{binomial(1, d)}"
    opened = f"{a}x {signed(a * b)} {MINUS} {c}x {signed(-c * d)}"
    answer = poly(sp.expand(a * (X + b) - c * (X + d)))
    return simplify_item(
        expr,
        f"Distribute both: {opened}. Combine: {answer}.",
        f"Ikkala qavsni oching: {opened}. Birlashtiring: {answer}.",
    )


@rows(*grid(range(3, 8), (-6, -4, 3, 5), range(1, 3), (-3, 2, 7), keep=lambda a, b, c, d: b + d != 0))
def el_squares(a, b, c, d):
    expr = combo((a, "x²"), (b, "x"), (-c, "x²"), (d, "x"))
    answer = poly(sp.expand((a - c) * X**2 + (b + d) * X))
    return simplify_item(
        expr,
        f"Combine x² with x² and x with x: {num(a)} {MINUS} {c} = {a - c}, and {num(b)} + {par(d)} = {num(b + d)}. Result: {answer}.",
        f"x² ni x² bilan, x ni x bilan birlashtiring: {num(a)} {MINUS} {c} = {a - c}, {num(b)} + {par(d)} = {num(b + d)}. Natija: {answer}.",
    )


@rows((3, 2, 7, 2), (2, 5, 11, 3), (4, -1, 9, 2), (5, 3, 18, 3), (2, -3, 8, 5))
def el_multiple(a, b, v, m):
    left, right = a * X + b, sp.expand(m * (a * X + b))
    return item(
        f"If {poly(left)} = {v}, what is the value of {poly(right)}?",
        f"Agar {poly(left)} = {v} bo'lsa, {poly(right)} ning qiymati necha?",
        str(m * v),
        f"{poly(right)} = {m}({poly(left)}), so it equals {m} × {v} = {m * v}. You do not need x.",
        f"{poly(right)} = {m}({poly(left)}), demak u {m} × {v} = {m * v}. x ni topish shart emas.",
        c_num(m * v),
    )


@rows((3, 2, 4), (4, 3, 5), (2, 5, -3), (5, 1, -2), (6, 2, 3))
def el_identity(a, c, k):
    total, const = a + c, a * k
    right = poly(total * X + const)
    return item(
        f"The equation {a}(x + k) + {'x' if c == 1 else f'{c}x'} = {right} is true for all values of x. What is the value of k?",
        f"{a}(x + k) + {'x' if c == 1 else f'{c}x'} = {right} tengligi x ning barcha qiymatlarida to'g'ri. k ning qiymati necha?",
        num(k),
        f"Distribute: {total}x + {a}k = {right}. The constants match: {a}k = {num(const)}, so k = {num(k)}.",
        f"Qavsni oching: {total}x + {a}k = {right}. O'zgarmas hadlar teng: {a}k = {num(const)}, demak k = {num(k)}.",
        c_num(k),
    )


BUILDERS["2.1"] = lambda k: staged(
    k, (g_expr,), (el_minus, el_two, el_squares, g_expr), (xe_value, xe_perimeter, el_multiple, el_identity)
)


@_rule(r"^The equation (\d+)\(x \+ k\) \+ (\d*)x = (.+) is true for all values of x\. What is the value of k\?$")
def _(a, c, right):
    k = sp.Symbol("k")
    at_two = int(a) * (2 + k) + int(c or 1) * 2 - to_sympy(right).subs(X, 2)
    return sp.solve(at_two, k)[0]


# --------------------------------------------------------------------------
# 3.1 Polynomials
# --------------------------------------------------------------------------


def expand_item(expr: str, sen: str, suz: str) -> dict:
    value = sp.expand(to_sympy(expr))
    return item(f"Expand {expr}.", f"{expr} ifodasini qavssiz yozing.", poly(value), sen, suz, c_expr(value))


@rows(*grid(range(2, 8), (-7, -4, -2, 3, 5), range(1, 7), (-6, -3, 1, 4, 8), keep=lambda a, b, c, d: b + d != 0))
def po_add(a, b, c, d):
    p, q = poly(a * X + b), poly(c * X + d)
    answer = poly((a + c) * X + b + d)
    return simplify_item(
        f"({p}) + ({q})",
        f"Add like terms: {combo((a, 'x'), (c, 'x'))} = {combo((a + c, 'x'))}, and {num(b)} + {par(d)} = {num(b + d)}. Result: {answer}.",
        f"O'xshash hadlarni qo'shing: {combo((a, 'x'), (c, 'x'))} = {combo((a + c, 'x'))}, {num(b)} + {par(d)} = {num(b + d)}. Natija: {answer}.",
    )


@rows(*grid(range(4, 10), (-7, -4, -2, 3, 5), range(1, 4), (-6, -3, 1, 4, 8), keep=lambda a, b, c, d: b != d))
def po_sub(a, b, c, d):
    p, q = poly(a * X + b), poly(c * X + d)
    answer = poly((a - c) * X + b - d)
    opened = combo((a, "x"), (b, ""), (-c, "x"), (-d, ""))
    return simplify_item(
        f"({p}) {MINUS} ({q})",
        f"The minus flips both signs in the second bracket: {opened}. Result: {answer}.",
        f"Minus ikkinchi qavsdagi ikkala ishorani ham o'zgartiradi: {opened}. Natija: {answer}.",
    )


@rows(*grid(range(1, 7), range(1, 5), (-7, -4, -3, 2, 5, 6)))
def po_mono(a, b, c):
    lead = "x" if a == 1 else f"{a}x"
    inner = poly(b * X + c)
    answer = poly(sp.expand(a * X * (b * X + c)))
    return expand_item(
        f"{lead}({inner})",
        f"Multiply {lead} by each term: {answer}.",
        f"{lead} ni har bir hadga ko'paytiring: {answer}.",
    )


def product_steps(a, b, c, d):
    parts = (poly(a * c * X**2), poly(a * d * X), poly(b * c * X), num(b * d))
    return ", ".join(parts), poly(sp.expand((a * X + b) * (c * X + d)))


@rows(*grid((-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7), (-5, -3, -2, 1, 2, 4, 6), keep=lambda b, d: b != d and b != -d))
def po_simple(b, d):
    parts, answer = product_steps(1, b, 1, d)
    return expand_item(
        f"{binomial(1, b)}{binomial(1, d)}",
        f"Each term meets each term: {parts}. Combine: {answer}.",
        f"Har bir had har bir had bilan ko'paytiriladi: {parts}. Birlashtiring: {answer}.",
    )


@rows(*grid(range(2, 6), (-5, -3, -1, 2, 4), range(1, 5), (-4, -2, 1, 3), keep=lambda a, b, c, d: a != c and math.gcd(a, b) == 1))
def po_general(a, b, c, d):
    parts, answer = product_steps(a, b, c, d)
    return expand_item(
        f"{binomial(a, b)}{binomial(c, d)}",
        f"Each term meets each term: {parts}. Combine: {answer}.",
        f"Har bir had har bir had bilan ko'paytiriladi: {parts}. Birlashtiring: {answer}.",
    )


@rows(*grid(range(1, 5), (-7, -5, -3, -1, 2, 3, 5, 6), keep=lambda a, b: math.gcd(a, b) == 1))
def po_square(a, b):
    first, middle = poly(a * a * X**2), poly(2 * a * b * X)
    answer = poly(sp.expand((a * X + b) ** 2))
    return expand_item(
        f"{binomial(a, b)}²",
        f"Square, double product, square: {first}, {middle}, {b * b}. Result: {answer}. The middle term is easy to forget.",
        f"Kvadrat, ikkilangan ko'paytma, kvadrat: {first}, {middle}, {b * b}. Natija: {answer}. O'rta hadni unutmang.",
    )


@rows(*grid(range(1, 7), (2, 3, 4, 5, 7, 9), keep=lambda a, b: math.gcd(a, b) == 1))
def po_diff(a, b):
    lead = "x" if a == 1 else f"{a}x"
    answer = poly(a * a * X**2 - b * b)
    return expand_item(
        f"{binomial(a, b)}{binomial(a, -b)}",
        f"Difference of squares: ({lead})² {MINUS} {b}² = {answer}. The middle terms cancel.",
        f"Kvadratlar ayirmasi: ({lead})² {MINUS} {b}² = {answer}. O'rta hadlar yo'qoladi.",
    )


@rows(*grid(range(3, 8), (-4, -1, 2, 5), (-3, 2, 6), (1, 2), (-5, 3), (-4, 1), keep=lambda a, b, c, d, e, f: b != e and c != f))
def po_quads(a, b, c, d, e, f):
    p, q = a * X**2 + b * X + c, d * X**2 + e * X + f
    answer = poly(sp.expand(p - q))
    return simplify_item(
        f"({poly(p)}) {MINUS} ({poly(q)})",
        f"Subtract matching powers: x²: {a - d}, x: {num(b)} {MINUS} {par(e)} = {num(b - e)}, constant: {num(c)} {MINUS} {par(f)} = {num(c - f)}. Result: {answer}.",
        f"Mos darajalarni ayiring: x²: {a - d}, x: {num(b)} {MINUS} {par(e)} = {num(b - e)}, o'zgarmas: {num(c)} {MINUS} {par(f)} = {num(c - f)}. Natija: {answer}.",
    )


@rows((2, -3, 5), (4, 2, -1), (-3, 5, 2), (5, -2, 4), (-2, -4, 3))
def po_coefficient(a, b, c):
    second = X**2 + b * X + c
    value = a + b
    expr = f"{binomial(1, a)}({poly(second)})"
    return item(
        f"What is the coefficient of x² when {expr} is expanded?",
        f"{expr} qavssiz yozilganda x² ning koeffitsienti necha bo'ladi?",
        num(value),
        f"Only two products give x²: x × {par_term(b)} and {par(a)} × x². The coefficient is {num(b)} + {par(a)} = {num(value)}.",
        f"x² ni faqat ikki ko'paytma beradi: x × {par_term(b)} va {par(a)} × x². Koeffitsient {num(b)} + {par(a)} = {num(value)}.",
        c_num(value),
    )


def par_term(b) -> str:
    text = combo((b, "x"))
    return f"({text})" if b < 0 else text


@rows((3, 1), (5, 2), (4, 1), (6, 2), (2, 3))
def po_two_squares(a, b):
    expr = f"{binomial(1, a)}² {MINUS} {binomial(1, -b)}²"
    answer = poly(sp.expand((X + a) ** 2 - (X - b) ** 2))
    return simplify_item(
        expr,
        f"Difference of squares: the bracket difference is {a + b} and the sum is {poly(2 * X + a - b)}. {a + b}({poly(2 * X + a - b)}) = {answer}.",
        f"Kvadratlar ayirmasi: qavslar ayirmasi {a + b}, yig'indisi {poly(2 * X + a - b)}. {a + b}({poly(2 * X + a - b)}) = {answer}.",
    )


@rows((3, 3, 2, -5), (4, -1, 3, 2), (5, 2, 2, -3), (2, 7, 3, -4), (6, -5, 1, 3))
def po_match(a, b, c, d):
    middle = a * d + b * c
    left = f"({'ax'} {signed(b)}){binomial(c, d)}"
    right = f"{poly(a * c * X**2)} + bx {signed(b * d)}"
    return item(
        f"The equation {left} = {right} is true for all values of x, where a and b are constants. What is the value of b?",
        f"a va b o'zgarmas sonlar bo'lib, {left} = {right} tengligi x ning barcha qiymatlarida to'g'ri. b ning qiymati necha?",
        num(middle),
        f"Match x²: {combo((c, 'a'))} = {a * c}, so a = {a}. The x terms: {a} × {par(d)} + {par(b)} × {c} = {num(middle)}.",
        f"x² ni tenglang: {combo((c, 'a'))} = {a * c}, demak a = {a}. x li hadlar: {a} × {par(d)} + {par(b)} × {c} = {num(middle)}.",
        c_num(middle),
    )


@rows((40, 4), (54, 6), (35, 5), (72, 8), (63, 7))
def po_sum_from_diff(product, diff):
    total = product // diff
    return item(
        f"If x² {MINUS} y² = {product} and x {MINUS} y = {diff}, what is the value of x + y?",
        f"Agar x² {MINUS} y² = {product} va x {MINUS} y = {diff} bo'lsa, x + y ning qiymati necha?",
        str(total),
        f"x² {MINUS} y² = (x {MINUS} y)(x + y), so x + y = {product} ÷ {diff} = {total}.",
        f"x² {MINUS} y² = (x {MINUS} y)(x + y), demak x + y = {product} ÷ {diff} = {total}.",
        c_num(total),
    )


BUILDERS["3.1"] = lambda k: staged(
    k, (po_add, po_sub, po_mono, po_simple), (po_general, po_square, po_diff, po_quads),
    (po_coefficient, po_two_squares, po_match, po_sum_from_diff),
)


@_rule(r"^What is the coefficient of x² when (.+) is expanded\?$")
def _(expr):
    return sp.diff(to_sympy(expr), X, 2).subs(X, 0) / 2


@_rule(r"^The equation \(ax ([+−] \d+)\)\((.+)\) = (.+) \+ bx ([+−] \d+) is true for all values of x, where a and b")
def _(b0, second, square, const):
    a, b = sp.symbols("a b")
    gap = (a * X + to_sympy(b0)) * to_sympy(second) - (to_sympy(square) + b * X + to_sympy(const))
    return sp.solve([gap.subs(X, 1), gap.subs(X, 2)], [a, b])[b]


@_rule(r"^If x² − y² = (\d+) and x − y = (\d+), what is the value of x \+ y\?$")
def _(product, diff):
    found = sp.solve([X**2 - Y**2 - int(product), X - Y - int(diff)], [X, Y], dict=True)[0]
    return found[X] + found[Y]


# --------------------------------------------------------------------------
# 3.2 Factoring
# --------------------------------------------------------------------------


def factor_item(expr, factors: str, sen: str, suz: str) -> dict:
    return item(
        f"Factor {poly(expr)}.", f"{poly(expr)} ni ko'paytuvchilarga ajrating.", factors, sen, suz, c_expr(sp.expand(expr), form="factored")
    )


@rows(*[(n,) for n in (3, 7, 5, 10, 2, 8, 12, 4, 9, 6, 11, 1, 13, 15)])
def fc_squares(n):
    return factor_item(
        X**2 - n * n,
        f"{binomial(1, n)}{binomial(1, -n)}",
        f"Difference of squares: {n * n} = {n}², so the factors are x + {n} and x {MINUS} {n}.",
        f"Kvadratlar ayirmasi: {n * n} = {n}², demak ko'paytuvchilar x + {n} va x {MINUS} {n}.",
    )


@rows(*grid(range(1, 9), range(1, 9), keep=lambda r, s: r < s and r * s <= 48))
def fc_positive(r, s):
    return factor_item(
        (X + r) * (X + s),
        f"{binomial(1, r)}{binomial(1, s)}",
        f"Find two numbers that multiply to {r * s} and add to {r + s}: {r} and {s}.",
        f"Ko'paytmasi {r * s}, yig'indisi {r + s} bo'lgan ikki son: {r} va {s}.",
    )


@rows(*[(n,) for n in (5, -4, 7, -6, 3, -9, 8, -2, 10, -11)])
def fc_perfect(n):
    return factor_item(
        (X + n) ** 2,
        f"{binomial(1, n)}{binomial(1, n)}",
        f"{n * n} = {abs(n)}² and the middle term is 2 × {par(n)} × x, so this is a perfect square: {binomial(1, n)}².",
        f"{n * n} = {abs(n)}² va o'rta had 2 × {par(n)} × x, demak bu to'la kvadrat: {binomial(1, n)}².",
    )


@rows(*grid((2, 3, 5), (-5, -3, -1, 1, 2, 4), (-4, -2, 1, 3, 5), keep=lambda a, b, d: math.gcd(a, b) == 1 and a * d + b != 0))
def fc_leading(a, b, d):
    value = sp.expand((a * X + b) * (X + d))
    middle = a * d + b
    return factor_item(
        value,
        f"{binomial(a, b)}{binomial(1, d)}",
        f"Multiply {a} × {par(b * d)} = {num(a * b * d)}. Two numbers with that product and sum {num(middle)}: {num(a * d)} and {num(b)}. Split the middle term and group.",
        f"{a} × {par(b * d)} = {num(a * b * d)}. Ko'paytmasi shunga, yig'indisi {num(middle)} ga teng sonlar: {num(a * d)} va {num(b)}. O'rta hadni ajratib, guruhlang.",
    )


@rows(*grid((2, 3, 4, 5), (2, 3, 4, 5, 6)))
def fc_common(m, a):
    expr = poly(m * X**2 - m * a * a)
    return item(
        f"If {expr} = {m}(x + a)(x {MINUS} a) for all x and a > 0, what is the value of a?",
        f"Agar barcha x uchun {expr} = {m}(x + a)(x {MINUS} a) va a > 0 bo'lsa, a ning qiymati necha?",
        str(a),
        f"Take out {m}: {m}({poly(X**2 - a * a)}). Then {a * a} = {a}², so a = {a}.",
        f"{m} ni qavsdan chiqaring: {m}({poly(X**2 - a * a)}). So'ng {a * a} = {a}², demak a = {a}.",
        c_num(a),
    )


@rows((3, 2), (-2, 5), (4, -1), (-5, 3), (2, -7))
def fh_factor(root, b):
    c = -(root * root + b * root)
    return item(
        f"If {poly(X - root)} is a factor of x² {MINUS if b < 0 else '+'} {'' if abs(b) == 1 else abs(b)}x + c, what is the value of c?",
        f"Agar {poly(X - root)} ifodasi x² {MINUS if b < 0 else '+'} {'' if abs(b) == 1 else abs(b)}x + c ning ko'paytuvchisi bo'lsa, c ning qiymati necha?",
        num(c),
        f"The expression must be 0 at x = {num(root)}: {root * root} + {par(b * root)} + c = 0, so c = {num(c)}.",
        f"x = {num(root)} da ifoda 0 bo'lishi kerak: {root * root} + {par(b * root)} + c = 0, demak c = {num(c)}.",
        c_num(c),
    )


@rows((2, 1, 3), (3, 2, 4), (2, 5, 1), (5, 1, 2), (3, 1, 6))
def fh_sum_ab(m, a, b):
    expr = poly(sp.expand((m * X + a) * (X + b)))
    return item(
        f"If {expr} = ({m}x + a)(x + b) for all x, where a and b are positive integers, what is the value of a + b?",
        f"Agar barcha x uchun {expr} = ({m}x + a)(x + b) bo'lib, a va b musbat butun sonlar bo'lsa, a + b necha?",
        str(a + b),
        f"Factor: {expr} = ({m}x + {a})(x + {b}). So a = {a}, b = {b}, and a + b = {a + b}.",
        f"Ko'paytuvchilarga ajrating: {expr} = ({m}x + {a})(x + {b}). Demak a = {a}, b = {b}, a + b = {a + b}.",
        c_num(a + b),
    )


BUILDERS["3.2"] = lambda k: staged(
    k, (fc_positive, g_factor, fc_squares), (fc_leading, fc_perfect, fc_common, g_factor), (fa_match, fa_sum, fh_factor, fh_sum_ab)
)


@_rule(r"^If (.+) = (\d+)\(x \+ a\)\(x − a\) for all x and a > 0, what is the value of a\?$")
def _(expr, m):
    return max(sp.solve(to_sympy(expr), X))


@_rule(r"^If (x [+−] \d+) is a factor of (.+) \+ c, what is the value of c\?$")
def _(factor, rest):
    return sp.rem(-to_sympy(rest), to_sympy(factor), X)


@_rule(r"^If (.+) = \((\d+)x \+ a\)\(x \+ b\) for all x, where a and b are positive integers")
def _(expr, m):
    m = int(m)
    target = sp.expand(to_sympy(expr))
    found = {a + b for a in range(1, 40) for b in range(1, 40) if sp.expand((m * X + a) * (X + b)) == target}
    return {sp.Integer(v) for v in found}


# --------------------------------------------------------------------------
# 3.3 Quadratic equations
# --------------------------------------------------------------------------


def roots_item(equation: str, r, s, sen: str, suz: str) -> dict:
    r, s = sorted((R(r), R(s)))
    answer = f"x = {num(r)} or x = {num(s)}"
    shown_uz = f"x = {num(r)} yoki x = {num(s)}"
    return item(
        f"Solve {equation}.",
        f"{equation} tenglamasini yeching.",
        answer,
        sen.replace("ROOTS", answer),
        suz.replace("ROOTS", shown_uz),
        c_set(r, s),
    )


@rows(*[(n,) for n in (7, 3, 9, 5, 12, 4, 10, 6, 11, 8, 2, 13, 15)])
def qe_square(n):
    return roots_item(
        f"x² = {n * n}", -n, n,
        "Take the square root of both sides and keep both signs: ROOTS.",
        "Ikki tomondan ildiz oling va ikkala ishorani saqlang: ROOTS.",
    )


@rows(*grid((1, 2, 3, 4, 5), (-8, -6, -5, -3, 2, 4, 7, 9)))
def qe_zero(a, r):
    lead = "x" if a == 1 else f"{a}x"
    return roots_item(
        f"{poly(a * X**2 - a * r * X)} = 0", 0, r,
        f"Take out {lead}: {lead}({poly(X - r)}) = 0. ROOTS. Do not divide by x, because that loses 0.",
        f"{lead} ni qavsdan chiqaring: {lead}({poly(X - r)}) = 0. ROOTS. x ga bo'lib yubormang, 0 ildizi yo'qoladi.",
    )


@rows(*grid(range(-7, 9), range(-7, 9), keep=lambda r, s: r < s and r * s != 0 and r + s != 0 and abs(r * s) <= 40))
def qe_factor(r, s):
    product, total = r * s, -(r + s)
    return roots_item(
        f"{poly(sp.expand((X - r) * (X - s)))} = 0", r, s,
        f"Two numbers with product {num(product)} and sum {num(total)}: {num(-r)} and {num(-s)}. So {binomial(1, -r)}{binomial(1, -s)} = 0 and ROOTS.",
        f"Ko'paytmasi {num(product)}, yig'indisi {num(total)} bo'lgan sonlar: {num(-r)} va {num(-s)}. Demak {binomial(1, -r)}{binomial(1, -s)} = 0 va ROOTS.",
    )


@rows(*grid(range(-7, 8), range(2, 8), keep=lambda h, n: h != 0 and abs(h) != n))
def qe_shift(h, n):
    return roots_item(
        f"{binomial(1, -h)}² = {n * n}", h - n, h + n,
        f"Take roots: {poly(X - h)} = {n} or {poly(X - h)} = {MINUS}{n}. ROOTS.",
        f"Ildiz oling: {poly(X - h)} = {n} yoki {poly(X - h)} = {MINUS}{n}. ROOTS.",
    )


@rows(*grid((2, 3, 5), (-5, -3, -1, 1, 2, 4), (-4, -2, 1, 3, 5), keep=lambda a, b, d: math.gcd(a, b) == 1 and a * d + b != 0))
def qe_leading(a, b, d):
    return roots_item(
        f"{poly(sp.expand((a * X + b) * (X + d)))} = 0", R(-b, a), -d,
        f"Factor: {binomial(a, b)}{binomial(1, d)} = 0. Set each factor to zero: ROOTS.",
        f"Ko'paytuvchilarga ajrating: {binomial(a, b)}{binomial(1, d)} = 0. Har birini nolga tenglang: ROOTS.",
    )


@rows(*grid(range(-7, 9), range(1, 9), keep=lambda r, s: r < 0 and r + s != 0 and abs(r * s) <= 40))
def qe_move(r, s):
    left = X**2 - (r + s) * X
    full = poly(sp.expand((X - r) * (X - s)))
    return roots_item(
        f"{poly(left)} = {-r * s}", r, s,
        f"Move everything to one side: {full} = 0. Factor: {binomial(1, -r)}{binomial(1, -s)} = 0. ROOTS.",
        f"Hammasini bir tomonga o'tkazing: {full} = 0. Ajrating: {binomial(1, -r)}{binomial(1, -s)} = 0. ROOTS.",
    )


@rows((1, 36), (1, 49), (4, 9), (1, 100), (9, 4))
def qh_one_solution(a, c):
    k = 2 * math.isqrt(a * c)
    lead = "x²" if a == 1 else f"{a}x²"
    return item(
        f"For what positive value of k does the equation {lead} + kx + {c} = 0 have exactly one real solution?",
        f"k ning qanday musbat qiymatida {lead} + kx + {c} = 0 tenglamasi roppa-rosa bitta haqiqiy yechimga ega?",
        str(k),
        f"One solution means b² {MINUS} 4ac = 0: k² = 4 × {a} × {c} = {4 * a * c}, so k = {k}.",
        f"Bitta yechim — diskriminant nol: k² = 4 × {a} × {c} = {4 * a * c}, demak k = {k}.",
        c_num(k),
    )


@rows((3, 2), (4, 5), (5, 3), (2, 7), (6, 11))
def qh_surd(h, k):
    expr = poly(X**2 - 2 * h * X + h * h - k)
    return item(
        f"The solutions of {expr} = 0 are {h} + √k and {h} {MINUS} √k. What is the value of k?",
        f"{expr} = 0 tenglamasining yechimlari {h} + √k va {h} {MINUS} √k. k ning qiymati necha?",
        str(k),
        f"Complete the square: (x {MINUS} {h})² = {h * h} {MINUS} {par(h * h - k)} = {k}. So x = {h} ± √{k} and k = {k}.",
        f"To'la kvadratga keltiring: (x {MINUS} {h})² = {h * h} {MINUS} {par(h * h - k)} = {k}. Demak x = {h} ± √{k} va k = {k}.",
        c_num(k),
    )


@rows((2, -5, -12), (3, 7, -6), (2, 9, 5), (4, -3, -10), (5, 8, -4))
def qh_product(a, b, c):
    expr = poly(a * X**2 + b * X + c)
    value = R(c, a)
    return item(
        f"What is the product of the solutions of {expr} = 0?",
        f"{expr} = 0 tenglamasi yechimlarining ko'paytmasi necha?",
        num(value),
        f"The product of the solutions is c/a = {num(c)}/{a} = {num(value)}. You do not need to solve.",
        f"Yechimlar ko'paytmasi c/a = {num(c)}/{a} = {num(value)}. Tenglamani yechish shart emas.",
        c_num(value),
    )


@rows((3, 5), (4, 8), (2, 9), (5, 7), (6, 4))
def qh_rectangle(gap, width):
    area = width * (width + gap)
    return item(
        f"A rectangle's length is {gap} more than its width, and its area is {area}. What is its width?",
        f"To'g'ri to'rtburchakning bo'yi enidan {gap} ga ortiq, yuzi {area}. Eni necha?",
        str(width),
        f"w(w + {gap}) = {area}, so w² + {gap}w {MINUS} {area} = 0 and (w {MINUS} {width})(w + {width + gap}) = 0. A width is positive: {width}.",
        f"w(w + {gap}) = {area}, demak w² + {gap}w {MINUS} {area} = 0 va (w {MINUS} {width})(w + {width + gap}) = 0. En musbat: {width}.",
        c_num(width),
    )


BUILDERS["3.3"] = lambda k: staged(
    k, (qe_factor, qe_square, qe_zero), (qe_leading, qe_shift, qe_move, qe_factor), (qh_one_solution, qh_surd, qh_product, qh_rectangle)
)


@_rule(r"^For what positive value of k does the equation (\d*)x² \+ kx \+ (\d+) = 0 have exactly one real solution\?$")
def _(a, c):
    k = sp.Symbol("k", positive=True)
    return set(sp.solve(sp.discriminant(int(a or 1) * X**2 + k * X + int(c), X), k))


@_rule(r"^The solutions of (.+) = 0 are (\d+) \+ √k and \d+ − √k\. What is the value of k\?$")
def _(expr, h):
    return {sp.expand((root - int(h)) ** 2) for root in sp.solve(to_sympy(expr), X)}


@_rule(r"^What is the product of the solutions of (.+ = .+)\?$")
def _(equation):
    return sp.prod(_solve_set(equation))


@_rule(r"^A rectangle's length is (\d+) more than its width, and its area is (\d+)\. What is its width\?$")
def _(gap, area):
    return {root for root in sp.solve(X * (X + int(gap)) - int(area), X) if root > 0}


# --------------------------------------------------------------------------
# 3.4 Parabolas
# --------------------------------------------------------------------------


@rows(*grid(range(-5, 7), range(-6, 9), keep=lambda h, c: h != 0 and c != 0))
def pa_axis(h, c):
    expr = poly(X**2 - 2 * h * X + c)
    return item(
        f"What is the x-coordinate of the vertex of y = {expr}?",
        f"y = {expr} parabolasi uchining x-koordinatasi necha?",
        num(h),
        f"Use x = {MINUS}b/(2a): x = {num(2 * h)}/2 = {num(h)}.",
        f"x = {MINUS}b/(2a) dan foydalaning: x = {num(2 * h)}/2 = {num(h)}.",
        c_num(h),
    )


@rows(*grid(range(-4, 6), range(-6, 8), keep=lambda h, v: h != 0 and v != 0))
def pa_min(h, v):
    c = h * h + v
    expr = poly(X**2 - 2 * h * X + c)
    return item(
        f"What is the minimum value of y = {expr}?",
        f"y = {expr} ning eng kichik qiymati necha?",
        num(v),
        f"The vertex is at x = {num(h)}. There y = {h * h} {MINUS} {par(2 * h * h)} {signed(c)} = {num(v)}." if c
        else f"The vertex is at x = {num(h)}. There y = {h * h} {MINUS} {2 * h * h} = {num(v)}.",
        f"Uchi x = {num(h)} da. U yerda y = {h * h} {MINUS} {par(2 * h * h)} {signed(c)} = {num(v)}." if c
        else f"Uchi x = {num(h)} da. U yerda y = {h * h} {MINUS} {2 * h * h} = {num(v)}.",
        c_num(v),
    )


@rows(*grid(range(-6, 5), range(-3, 11), keep=lambda r, s: r < s and (r + s) % 2 == 0 and r * s != 0))
def pa_between(r, s):
    rule = f"{binomial(1, -r)}{binomial(1, -s)}"
    h = R(r + s, 2)
    return item(
        f"What is the x-coordinate of the vertex of y = {rule}?",
        f"y = {rule} parabolasi uchining x-koordinatasi necha?",
        num(h),
        f"The x-intercepts are {num(r)} and {num(s)}. The vertex is halfway: ({num(r)} + {par(s)})/2 = {num(h)}.",
        f"x o'qini {num(r)} va {num(s)} da kesadi. Uchi o'rtada: ({num(r)} + {par(s)})/2 = {num(h)}.",
        c_num(h),
    )


@rows((5, 2, 3), (5, 3, 1), (2, 4, 5), (4, 3, 2), (3, 5, 4))
def ph_height(a, t, start):
    top = start + a * t * t
    rule = f"{MINUS}{a}t² + {2 * a * t}t + {start}"
    return item(
        f"A ball's height in meters after t seconds is h(t) = {rule}. What is the ball's maximum height, in meters?",
        f"To'pning t sekunddan keyingi balandligi (metrda) h(t) = {rule}. To'pning eng katta balandligi necha metr?",
        str(top),
        f"The vertex is at t = {2 * a * t}/{2 * a} = {t}. h({t}) = {MINUS}{a * t * t} + {2 * a * t * t} + {start} = {top}.",
        f"Uchi t = {2 * a * t}/{2 * a} = {t} da. h({t}) = {MINUS}{a * t * t} + {2 * a * t * t} + {start} = {top}.",
        c_num(top),
    )


@rows((2, -3, 4, 5), (1, 4, 3, -8), (-2, 1, 1, 10), (3, -5, 5, 3), (-1, 6, 2, -12))
def ph_through(h, k, x1, y1):
    a = R(y1 - k, (x1 - h) ** 2)
    return item(
        f"The parabola y = a{binomial(1, -h)}² {signed(k)} passes through the point ({num(x1)}, {num(y1)}). What is the value of a?",
        f"y = a{binomial(1, -h)}² {signed(k)} parabolasi ({num(x1)}, {num(y1)}) nuqtadan o'tadi. a ning qiymati necha?",
        num(a),
        f"Substitute the point: {num(y1)} = a × {(x1 - h) ** 2} {signed(k)}, so a = {num(y1 - k)}/{(x1 - h) ** 2} = {num(a)}.",
        f"Nuqtani qo'ying: {num(y1)} = a × {(x1 - h) ** 2} {signed(k)}, demak a = {num(y1 - k)}/{(x1 - h) ** 2} = {num(a)}.",
        c_num(a),
    )


@rows((3, 7), (-2, 5), (5, 11), (-4, 3), (6, 2))
def ph_find_b(h, c):
    return item(
        f"The vertex of the parabola y = x² + bx + {c} is at x = {num(h)}. What is the value of b?",
        f"y = x² + bx + {c} parabolasining uchi x = {num(h)} da joylashgan. b ning qiymati necha?",
        num(-2 * h),
        f"The vertex is at x = {MINUS}b/2 = {num(h)}, so b = {num(-2 * h)}.",
        f"Uchi x = {MINUS}b/2 = {num(h)} da, demak b = {num(-2 * h)}.",
        c_num(-2 * h),
    )


@rows((3, 4), (2, -5), (5, 1), (-4, 6), (-1, -3))
def ph_find_c(h, v):
    c = h * h + v
    left = combo((1, "x²"), (-2 * h, "x"))
    return item(
        f"The minimum value of y = {left} + c is {num(v)}. What is the value of c?",
        f"y = {left} + c ning eng kichik qiymati {num(v)}. c ning qiymati necha?",
        num(c),
        f"At the vertex x = {num(h)}, y = {num(-h * h)} + c. Set it equal to {num(v)}: c = {num(c)}.",
        f"Uchida x = {num(h)}, y = {num(-h * h)} + c. Buni {num(v)} ga tenglang: c = {num(c)}.",
        c_num(c),
    )


BUILDERS["3.4"] = lambda k: staged(
    k, (g_vertex,), (pa_axis, pa_min, pa_between, g_vertex), (ph_height, ph_through, ph_find_b, ph_find_c)
)


@_rule(r"^What is the x-coordinate of the vertex of y = (.+)\?$")
def _(rule):
    return sp.solve(sp.diff(to_sympy(rule), X), X)[0]


@_rule(r"^A ball's height in meters after t seconds is h\(t\) = (.+)\. What is the ball's maximum height, in meters\?$")
def _(rule):
    height = to_sympy(rule.replace("t", "x"))
    return sp.maximum(height, X, sp.Interval(0, 100))


@_rule(r"^The parabola y = a(\(.+\)²) ([+−] \d+) passes through the point \((\S+), (\S+)\)\. What is the value of a\?$")
def _(square, k, x1, y1):
    a = sp.Symbol("a")
    return sp.solve(a * to_sympy(square).subs(X, to_sympy(x1)) + to_sympy(k) - to_sympy(y1), a)[0]


@_rule(r"^The vertex of the parabola y = x² \+ bx \+ (\d+) is at x = (\S+)\. What is the value of b\?$")
def _(c, h):
    b = sp.Symbol("b")
    h = to_sympy(h)
    # Points one step to each side of the vertex have the same height.
    f = lambda x: x**2 + b * x + int(c)  # noqa: E731
    return sp.solve(f(h + 1) - f(h - 1), b)[0]


@_rule(r"^The minimum value of y = (.+) \+ c is (\S+)\. What is the value of c\?$")
def _(rest, v):
    return to_sympy(v) - sp.minimum(to_sympy(rest), X, sp.S.Reals)


# --------------------------------------------------------------------------
# 3.6 Rational equations
# --------------------------------------------------------------------------


@rows((3, 2, 5, 4), (2, -1, 6, 7), (4, 3, 7, 6), (5, -2, 8, 1), (3, 5, 9, -7))
def ra_cross(p, a, q, b):
    left, right = X - a, X + b
    x = sp.solve(p * right - q * left, X)[0]
    return item(
        f"Solve {p}/({poly(left)}) = {q}/({poly(right)}).",
        f"{p}/({poly(left)}) = {q}/({poly(right)}) tenglamasini yeching.",
        f"x = {num(x)}",
        f"Cross-multiply: {p}({poly(right)}) = {q}({poly(left)}), so {poly(sp.expand(p * right))} = {poly(sp.expand(q * left))} and x = {num(x)}. No denominator is zero there.",
        f"Ayqash ko'paytiring: {p}({poly(right)}) = {q}({poly(left)}), demak {poly(sp.expand(p * right))} = {poly(sp.expand(q * left))} va x = {num(x)}. Maxrajlar nol emas.",
        c_num(x),
    )


@rows((4, 6), (6, 10), (3, 4), (6, 9), (8, 12))
def ra_pipe_back(together, alone):
    other = 1 / (R(1, together) - R(1, alone))
    return item(
        f"Together, two pumps fill a pool in {together} hours. The first pump alone needs {alone} hours. How many hours does the second pump alone need?",
        f"Ikki nasos birga hovuzni {together} soatda to'ldiradi. Birinchi nasosning o'ziga {alone} soat kerak. Ikkinchi nasosning o'ziga necha soat kerak?",
        num(other),
        f"Rates add: 1/{alone} + 1/x = 1/{together}. So 1/x = {num(1 / other)} and x = {num(other)}.",
        f"Unumdorliklar qo'shiladi: 1/{alone} + 1/x = 1/{together}. Demak 1/x = {num(1 / other)} va x = {num(other)}.",
        c_num(other),
    )


@rows((3, 10), (5, 12), (-4, 3), (2, 9), (-6, 1))
def ra_hole(a, v):
    x = v - a
    top, bottom = poly(X**2 - a * a), poly(X - a)
    return item(
        f"If ({top})/({bottom}) = {v}, what is the value of x?",
        f"Agar ({top})/({bottom}) = {v} bo'lsa, x ning qiymati necha?",
        num(x),
        f"Factor and cancel: ({top})/({bottom}) = {poly(X + a)}. Then {poly(X + a)} = {v}, so x = {num(x)}.",
        f"Ajratib qisqartiring: ({top})/({bottom}) = {poly(X + a)}. So'ng {poly(X + a)} = {v}, demak x = {num(x)}.",
        c_num(x),
    )


@rows((3, 5), (4, 7), (2, 9), (5, 3), (7, 4))
def ra_undefined(r, s):
    expr = poly(sp.expand((X + r) * (X - s)))
    top = f"x + {r + s}"
    return item(
        f"For what positive value of x is ({top})/({expr}) undefined?",
        f"x ning qanday musbat qiymatida ({top})/({expr}) ifodasi ma'noga ega emas?",
        str(s),
        f"A fraction is undefined when its denominator is 0: {expr} = (x + {r})(x {MINUS} {s}) = 0. The positive solution is {s}.",
        f"Maxraj 0 bo'lsa, kasr ma'noga ega emas: {expr} = (x + {r})(x {MINUS} {s}) = 0. Musbat yechim {s}.",
        c_num(s),
    )


BUILDERS["3.6"] = lambda k: staged(k, (g_rational, q_cancel), (q_plus, q_shift, q_two, q_work), (ra_cross, ra_pipe_back, ra_hole, ra_undefined))


@_rule(r"^Together, two pumps fill a pool in (\d+) hours\. The first pump alone needs (\d+) hours\.")
def _(together, alone):
    return sp.solve(R(int(together), int(alone)) + int(together) / X - 1, X)[0]


@_rule(r"^If (\(.+\)/\(.+\)) = (\d+), what is the value of x\?$")
def _(left, v):
    return set(sp.solve(to_sympy(left) - int(v), X))


@_rule(r"^For what positive value of x is \(.+\)/\((.+)\) undefined\?$")
def _(bottom):
    return {root for root in sp.solve(to_sympy(bottom), X) if root > 0}


# --------------------------------------------------------------------------
# 3.7 Radicals and rational exponents
# --------------------------------------------------------------------------


@rows((6, 3), (12, 4), (2, 2), (20, 5), (30, 6))
def rx_extraneous(c, root):
    bad = 1 - root
    return item(
        f"What are all real solutions of √(x + {c}) = x? Give the sum of the solutions.",
        f"√(x + {c}) = x tenglamasining barcha haqiqiy yechimlarini toping. Yechimlar yig'indisini yozing.",
        str(root),
        f"Square: x² {MINUS} x {MINUS} {c} = 0 gives {root} and {num(bad)}. Check: √ is never negative, so {num(bad)} fails. Only {root} is left.",
        f"Kvadratga ko'taring: x² {MINUS} x {MINUS} {c} = 0, yechimlar {root} va {num(bad)}. Tekshiring: √ manfiy bo'lmaydi, {num(bad)} chet ildiz. Faqat {root} qoladi.",
        c_num(root),
    )


@rows((2, 7, 1, 4), (3, 4, 2, 3), (5, 1, 3, 3), (4, 5, -2, 7), (2, -3, 4, 1))
def rx_isolate(a, b, c, d):
    inside = poly(a * X + b)
    x = R((c + d) ** 2 - b, a)
    return item(
        f"If √({inside}) {signed(-c)} = {d}, what is the value of x?",
        f"Agar √({inside}) {signed(-c)} = {d} bo'lsa, x ning qiymati necha?",
        num(x),
        f"Isolate the root first: √({inside}) = {c + d}. Square: {inside} = {(c + d) ** 2}, so x = {num(x)}.",
        f"Avval ildizni yolg'iz qoldiring: √({inside}) = {c + d}. Kvadratga ko'taring: {inside} = {(c + d) ** 2}, demak x = {num(x)}.",
        c_num(x),
    )


@rows((1, 2, 1, 3), (2, 3, 1, 4), (3, 4, 1, 6), (1, 2, 2, 5), (5, 6, 1, 3))
def rx_add_exponents(a, b, c, d):
    n = R(a, b) + R(c, d)
    return item(
        f"If x^({a}/{b}) × x^({c}/{d}) = x^n for all x > 1, what is the value of n?",
        f"Agar barcha x > 1 uchun x^({a}/{b}) × x^({c}/{d}) = x^n bo'lsa, n ning qiymati necha?",
        num(n),
        f"Add the exponents: {a}/{b} + {c}/{d} = {num(n)}.",
        f"Ko'rsatkichlarni qo'shing: {a}/{b} + {c}/{d} = {num(n)}.",
        c_num(n),
    )


@rows((3, 5), (2, 7), (4, 3), (5, 6), (6, 2))
def rx_root_side(a, b):
    x = a * a * b
    return item(
        f"If √x = {a}√{b}, what is the value of x?",
        f"Agar √x = {a}√{b} bo'lsa, x ning qiymati necha?",
        str(x),
        f"Square both sides: x = {a}² × {b} = {x}. The {a} is squared too.",
        f"Ikki tomonni kvadratga ko'taring: x = {a}² × {b} = {x}. {a} ham kvadratga ko'tariladi.",
        c_num(x),
    )


BUILDERS["3.7"] = lambda k: staged(
    k, (g_radical, x_pow), (x_coef, x_frac_exp, x_extr, x_negpow), (rx_extraneous, rx_isolate, rx_add_exponents, rx_root_side)
)


@_rule(r"^What are all real solutions of √\(x \+ (\d+)\) = x\? Give the sum of the solutions\.$")
def _(c):
    return sum(n for n in range(0, 200) if math.isqrt(n + int(c)) == n and n * n == n + int(c))


@_rule(r"^If √\((.+)\) ([+−] \d+) = (\d+), what is the value of x\?$")
def _(inside, c, d):
    return set(sp.solve(sp.sqrt(to_sympy(inside)) + to_sympy(c) - int(d), X))


@_rule(r"^If x\^\((\d+)/(\d+)\) × x\^\((\d+)/(\d+)\) = x\^n for all x > 1, what is the value of n\?$")
def _(a, b, c, d):
    t = sp.Symbol("t", positive=True)
    return sp.powsimp(t ** R(int(a), int(b)) * t ** R(int(c), int(d))).as_base_exp()[1]


@_rule(r"^If √x = (\d+)√(\d+), what is the value of x\?$")
def _(a, b):
    return set(sp.solve(sp.sqrt(X) - int(a) * sp.sqrt(int(b)), X))


# --------------------------------------------------------------------------
# 3.8 Exponential change
# --------------------------------------------------------------------------


@rows((5, 3, 3), (4, 2, 5), (7, 2, 4), (2, 5, 3), (3, 4, 3))
def eh_model(a, b, x):
    value = a * b**x
    return item(
        f"The function f(x) = a × b^x has f(0) = {a} and f(1) = {a * b}. What is f({x})?",
        f"f(x) = a × b^x funksiyasida f(0) = {a} va f(1) = {a * b}. f({x}) necha?",
        str(value),
        f"f(0) = a = {a}. Then b = {a * b}/{a} = {b}. f({x}) = {a} × {b}^{x} = {value}.",
        f"f(0) = a = {a}. So'ng b = {a * b}/{a} = {b}. f({x}) = {a} × {b}^{x} = {value}.",
        c_num(value),
    )


@rows((50, 3, 12), (30, 4, 20), (25, 5, 20), (40, 6, 18), (15, 2, 12))
def eh_double(start, period, hours):
    times = hours // period
    value = start * 2**times
    return item(
        f"A sample of {start} bacteria doubles every {period} hours. How many bacteria are there after {hours} hours?",
        f"{start} ta bakteriya har {period} soatda ikki baravar ko'payadi. {hours} soatdan keyin nechta bakteriya bo'ladi?",
        str(value),
        f"{hours} ÷ {period} = {times} doublings: {start} × 2^{times} = {value}.",
        f"{hours} ÷ {period} = {times} marta ikki baravar: {start} × 2^{times} = {value}.",
        c_num(value),
    )


@rows((4,), (6,), (2,), (10,), (8,))
def eh_tangent(m):
    c = -(m * m) // 4
    return item(
        f"For what value of c does the line y = {m}x + c meet the parabola y = x² at exactly one point?",
        f"c ning qanday qiymatida y = {m}x + c to'g'ri chizig'i y = x² parabolasi bilan roppa-rosa bitta nuqtada uchrashadi?",
        num(c),
        f"x² {MINUS} {m}x {MINUS} c = 0 needs b² {MINUS} 4ac = 0: {m * m} + 4c = 0, so c = {num(c)}.",
        f"x² {MINUS} {m}x {MINUS} c = 0 da b² {MINUS} 4ac = 0 bo'lishi kerak: {m * m} + 4c = 0, demak c = {num(c)}.",
        c_num(c),
    )


@rows((2, 1, 4), (3, 2, 2), (1, 5, 2), (4, 1, 3), (2, 6, -1))
def eh_count(b, c, m):
    disc = m * m - 4 * (c - b)
    count = 2 if disc > 0 else 1 if disc == 0 else 0
    line = poly(m * X + b)
    return item(
        f"At how many points do the graphs of y = x² + {c} and y = {line} intersect?",
        f"y = x² + {c} va y = {line} grafiklari nechta nuqtada kesishadi?",
        str(count),
        f"Set them equal: {poly(X**2 - m * X + c - b)} = 0. The discriminant is {num(disc)}, so there {'is 1 point' if count == 1 else f'are {count} points'}.",
        f"Tenglashtiring: {poly(X**2 - m * X + c - b)} = 0. Diskriminant {num(disc)}, demak {count} ta nuqta.",
        c_num(count),
    )


BUILDERS["3.8"] = lambda k: staged(k, (g_exp_growth,), (eg_rate, eg_half, eg_system, eg_factor), (eh_model, eh_double, eh_tangent, eh_count))


@_rule(r"^The function f\(x\) = a × b\^x has f\(0\) = (\d+) and f\(1\) = (\d+)\. What is f\((\d+)\)\?$")
def _(f0, f1, x):
    value = R(int(f0))
    for _step in range(int(x)):
        value = value * int(f1) / int(f0)
    return value


@_rule(r"^A sample of (\d+) bacteria doubles every (\d+) hours\. How many bacteria are there after (\d+) hours\?$")
def _(start, period, hours):
    count, clock = int(start), 0
    while clock < int(hours):
        clock += int(period)
        count += count
    return count


@_rule(r"^For what value of c does the line y = (.+) \+ c meet the parabola y = x² at exactly one point\?$")
def _(line):
    # The line touches where the slope of x² equals the slope of the line.
    m = to_sympy(line)
    x = sp.solve(2 * X - sp.diff(m, X), X)[0]
    return x**2 - m.subs(X, x)


@_rule(r"^At how many points do the graphs of y = (.+) and y = (.+) intersect\?$")
def _(first, second):
    return len(sp.real_roots(sp.Poly(to_sympy(first) - to_sympy(second), X), multiple=False))


# --------------------------------------------------------------------------
# 4.5 Probability
# --------------------------------------------------------------------------


@rows((3, 5), (4, 6), (2, 6), (5, 4), (7, 3))
def pb_mixed(red, blue):
    total = red + blue
    value = R(2 * red * blue, total * (total - 1))
    return item(
        f"A bag has {red} red and {blue} blue marbles. Two are drawn at random without replacement. What is the probability that they have different colors?",
        f"Qopda {red} qizil va {blue} ko'k shar bor. Qaytarmasdan tasodifan ikkita olinadi. Ularning rangi har xil bo'lish ehtimoli necha?",
        num(value),
        f"Two orders are possible. Red then blue: {red}/{total} × {blue}/{total - 1}. Blue then red gives the same, so double it: {num(value)}.",
        f"Ikki tartib bor. Qizil, keyin ko'k: {red}/{total} × {blue}/{total - 1}. Ko'k, keyin qizil ham shuncha, ikkiga ko'paytiring: {num(value)}.",
        c_num(value),
    )


@rows((3, 8, 40), (2, 5, 60), (5, 12, 48), (4, 9, 54), (3, 7, 56))
def pb_count(p, q, total):
    red = total * p // q
    return item(
        f"A box has {total} pens, all red or black. The probability of drawing a red pen at random is {p}/{q}. How many black pens are in the box?",
        f"Qutida {total} ta ruchka bor, hammasi qizil yoki qora. Tasodifan qizil ruchka olish ehtimoli {p}/{q}. Qutida nechta qora ruchka bor?",
        str(total - red),
        f"Red pens: {total} × {p}/{q} = {red}. Black pens: {total} {MINUS} {red} = {total - red}.",
        f"Qizil ruchkalar: {total} × {p}/{q} = {red}. Qora ruchkalar: {total} {MINUS} {red} = {total - red}.",
        c_num(total - red),
    )


@rows((3, 9, 1, 2), (4, 11, 1, 2), (2, 10, 1, 3), (5, 8, 1, 2), (4, 6, 2, 3))
def pb_add(red, blue, p, q):
    # (red + x) / (red + blue + x) = p/q
    x = R(p * (red + blue) - q * red, q - p)
    assert x.q == 1 and x > 0
    return item(
        f"A bag has {red} red and {blue} blue marbles. How many red marbles must be added so that the probability of drawing a red marble is {p}/{q}?",
        f"Qopda {red} qizil va {blue} ko'k shar bor. Qizil shar olish ehtimoli {p}/{q} bo'lishi uchun nechta qizil shar qo'shish kerak?",
        num(x),
        f"({red} + x)/({red + blue} + x) = {p}/{q}. Cross-multiply and solve: x = {num(x)}. The total grows too.",
        f"({red} + x)/({red + blue} + x) = {p}/{q}. Ayqash ko'paytirib yeching: x = {num(x)}. Jami son ham oshadi.",
        c_num(x),
    )


BUILDERS["4.5"] = lambda k: staged(k, (g_prob,), (pr_not, pr_coin_die, pr_table), (pr_two_draws, pb_mixed, pb_count, pb_add))


@_rule(r"^A bag has (\d+) red and (\d+) blue marbles\. Two are drawn at random without replacement\. .* different colors\?$")
def _(red, blue):
    bag = ["r"] * int(red) + ["b"] * int(blue)
    pairs = list(itertools.permutations(range(len(bag)), 2))
    return R(sum(bag[i] != bag[j] for i, j in pairs), len(pairs))


@_rule(r"^A box has (\d+) pens, all red or black\. The probability of drawing a red pen at random is (\d+)/(\d+)\.")
def _(total, p, q):
    return int(total) * (1 - R(int(p), int(q)))


@_rule(r"^A bag has (\d+) red and (\d+) blue marbles\. How many red marbles must be added .* is (\d+)/(\d+)\?$")
def _(red, blue, p, q):
    return next(x for x in range(1, 200) if R(int(red) + x, int(red) + int(blue) + x) == R(int(p), int(q)))


# --------------------------------------------------------------------------
# 5.6 Volume
# --------------------------------------------------------------------------


@rows((3, 8), (4, 5), (5, 6), (2, 11), (6, 7))
def vl_height(r, h):
    volume = r * r * h
    return item(
        f"A cylinder has a volume of {volume}π and a radius of {r}. What is its height?",
        f"Silindrning hajmi {volume}π, radiusi {r}. Balandligi necha?",
        str(h),
        f"V = πr²h, so {volume}π = π × {r * r} × h and h = {volume} ÷ {r * r} = {h}.",
        f"V = πr²h, demak {volume}π = π × {r * r} × h va h = {volume} ÷ {r * r} = {h}.",
        c_num(h),
    )


@rows((4, 8), (3, 9), (5, 3), (2, 11), (6, 2))
def vl_density(edge, density):
    mass = edge**3 * density
    return item(
        f"A solid metal cube has an edge of {edge} cm and a density of {density} grams per cubic centimeter. What is its mass, in grams?",
        f"Yaxlit metall kubning qirrasi {edge} sm, zichligi har kub santimetrga {density} gramm. Massasi necha gramm?",
        str(mass),
        f"Volume: {edge}³ = {edge ** 3} cubic centimeters. Mass = density × volume = {density} × {edge ** 3} = {mass}.",
        f"Hajmi: {edge}³ = {edge ** 3} kub santimetr. Massa = zichlik × hajm = {density} × {edge ** 3} = {mass}.",
        c_num(mass),
    )


@rows((2,), (3,), (1,), (5,), (6,))
def vl_ball_in_can(r):
    empty = R(2, 3) * r**3
    en, uz = IN_TERMS_OF_PI
    return item(
        f"A ball of radius {r} fits exactly inside a cylinder of radius {r} and height {2 * r}. What is the volume of the empty space in the cylinder? {en}",
        f"Radiusi {r} bo'lgan shar radiusi {r}, balandligi {2 * r} bo'lgan silindr ichiga aynan sig'adi. Silindrdagi bo'sh joyning hajmi necha? {uz}",
        pi_text(empty),
        f"Cylinder: π × {r * r} × {2 * r} = {pi_text(2 * r**3)}. Ball: (4/3)π × {r ** 3} = {pi_text(R(4, 3) * r**3)}. Subtract: {pi_text(empty)}.",
        f"Silindr: π × {r * r} × {2 * r} = {pi_text(2 * r**3)}. Shar: (4/3)π × {r ** 3} = {pi_text(R(4, 3) * r**3)}. Ayiring: {pi_text(empty)}.",
        c_pi(empty),
    )


@rows((2, 3), (3, 2), (2, 5), (3, 4), (4, 3))
def vl_stretch(radius_factor, height_factor):
    value = radius_factor**2 * height_factor
    return item(
        f"The radius of a cylinder is multiplied by {radius_factor} and its height is multiplied by {height_factor}. By what number is its volume multiplied?",
        f"Silindrning radiusi {radius_factor} marta, balandligi {height_factor} marta oshirildi. Hajmi necha marta oshadi?",
        str(value),
        f"V = πr²h: the radius counts twice. {radius_factor}² × {height_factor} = {value}.",
        f"V = πr²h: radius ikki marta hisobga olinadi. {radius_factor}² × {height_factor} = {value}.",
        c_num(value),
    )


BUILDERS["5.6"] = lambda k: staged(k, (g_volume,), (g_volume, vo_scale, vo_tank), (vl_height, vl_density, vl_ball_in_can, vl_stretch))


@_rule(r"^A cylinder has a volume of (\d+)π and a radius of (\d+)\. What is its height\?$")
def _(volume, r):
    return sp.solve(sp.pi * int(r) ** 2 * X - int(volume) * sp.pi, X)[0]


@_rule(r"^A solid metal cube has an edge of (\d+) cm and a density of (\d+) grams per cubic centimeter\.")
def _(edge, density):
    return int(edge) * int(edge) * int(edge) * int(density)


@_rule(r"^A ball of radius (\d+) fits exactly inside a cylinder of radius (\d+) and height (\d+)\.")
def _(ball, r, h):
    return sp.pi * int(r) ** 2 * int(h) - R(4, 3) * sp.pi * int(ball) ** 3


@_rule(r"^The radius of a cylinder is multiplied by (\d+) and its height is multiplied by (\d+)\.")
def _(a, b):
    volume = lambda r, h: r * r * h  # noqa: E731
    return R(volume(7 * int(a), 5 * int(b)), volume(7, 5))


# --------------------------------------------------------------------------
# 5.7 Circles
# --------------------------------------------------------------------------


@rows(*[(r,) for r in (9, 5, 12, 7, 4, 11, 8, 15, 6, 10, 3, 13, 14, 20)])
def ci_area(r):
    en, uz = IN_TERMS_OF_PI
    return item(
        f"A circle has a circumference of {2 * r}π. What is its area? {en}",
        f"Aylana uzunligi {2 * r}π. Shu doiraning yuzi necha? {uz}",
        pi_text(r * r),
        f"2πr = {2 * r}π, so r = {r}. Area = π × {r}² = {pi_text(r * r)}.",
        f"2πr = {2 * r}π, demak r = {r}. Yuza = π × {r}² = {pi_text(r * r)}.",
        c_pi(r * r),
    )


@rows(*grid(range(-6, 7), range(-5, 6), (4, 5, 6, 7, 8), ("x", "y"), keep=lambda h, v, r, _: h * v != 0 and h != v))
def ci_center(h, v, r, which):
    equation = f"{binomial(1, -h)}² + ({poly(Y - v, Y)})² = {r * r}"
    value = h if which == "x" else v
    return item(
        f"What is the {which}-coordinate of the center of the circle {equation}?",
        f"{equation} aylanasi markazining {which}-koordinatasi necha?",
        num(value),
        f"The form is (x {MINUS} h)² + (y {MINUS} k)² = r², so the center is ({num(h)}, {num(v)}). The signs flip.",
        f"Ko'rinishi (x {MINUS} h)² + (y {MINUS} k)² = r², demak markaz ({num(h)}, {num(v)}). Ishoralar almashadi.",
        c_num(value),
    )


@rows((3, 4, 0), (2, -3, 3), (-1, 5, 10), (4, -2, -5), (-6, 1, 12))
def ch_complete(h, v, extra):
    # x² + y² − 2hx − 2vy = c, with r² = c + h² + v² a perfect square where possible.
    r = next(n for n in range(math.isqrt(h * h + v * v) + 1, 60) if n * n - h * h - v * v >= extra) if extra else math.isqrt(h * h + v * v)
    c = r * r - h * h - v * v
    left = combo((1, "x²"), (1, "y²"), (-2 * h, "x"), (-2 * v, "y"))
    return item(
        f"What is the radius of the circle {left} = {num(c)}?",
        f"{left} = {num(c)} aylananing radiusi necha?",
        str(r),
        f"Complete both squares by adding {h * h} and {v * v}: {binomial(1, -h)}² + ({poly(Y - v, Y)})² = {num(c)} + {h * h} + {v * v} = {r * r}. So r = {r}.",
        f"{h * h} va {v * v} ni qo'shib to'la kvadratga keltiring: {binomial(1, -h)}² + ({poly(Y - v, Y)})² = {num(c)} + {h * h} + {v * v} = {r * r}. Demak r = {r}.",
        c_num(r),
    )


@rows((15, 60), (12, 45), (9, 120), (10, 72), (18, 40))
def ch_angle(r, angle):
    arc = R(angle, 360) * 2 * r
    return item(
        f"In a circle of radius {r}, an arc has length {pi_text(arc)}. What is the measure of its central angle, in degrees?",
        f"Radiusi {r} bo'lgan aylanada yoy uzunligi {pi_text(arc)}. Uning markaziy burchagi necha gradus?",
        f"{angle}°",
        f"The whole circle is {2 * r}π. The arc is {pi_text(arc)} ÷ {2 * r}π = {num(arc / (2 * r))} of it, and {num(arc / (2 * r))} × 360 = {angle}.",
        f"Butun aylana {2 * r}π. Yoy uning {pi_text(arc)} ÷ {2 * r}π = {num(arc / (2 * r))} qismi, {num(arc / (2 * r))} × 360 = {angle}.",
        c_num(angle),
    )


@rows((1, 2, 4, 6), (-2, 1, 4, 9), (3, -1, -2, 11), (0, 5, 6, -3), (-4, -3, 4, 12))
def ch_through(h, v, x, y):
    r = math.isqrt((x - h) ** 2 + (y - v) ** 2)
    assert r * r == (x - h) ** 2 + (y - v) ** 2
    return item(
        f"A circle has center ({num(h)}, {num(v)}) and passes through ({num(x)}, {num(y)}). What is its radius?",
        f"Aylananing markazi ({num(h)}, {num(v)}) va u ({num(x)}, {num(y)}) nuqtadan o'tadi. Radiusi necha?",
        str(r),
        f"The radius is the distance between the points: √({abs(x - h)}² + {abs(y - v)}²) = √{r * r} = {r}.",
        f"Radius — ikki nuqta orasidagi masofa: √({abs(x - h)}² + {abs(y - v)}²) = √{r * r} = {r}.",
        c_num(r),
    )


@rows((6, 60), (12, 30), (10, 36), (9, 40), (8, 45))
def ch_sector_radius(r, angle):
    area = R(angle, 360) * r * r
    return item(
        f"A sector with a central angle of {angle}° has an area of {pi_text(area)}. What is the radius of the circle?",
        f"Markaziy burchagi {angle}° bo'lgan sektorning yuzi {pi_text(area)}. Aylananing radiusi necha?",
        str(r),
        f"The sector is {num(R(angle, 360))} of the circle, so πr² = {pi_text(area)} × {num(R(360, angle))} = {r * r}π and r = {r}.",
        f"Sektor doiraning {num(R(angle, 360))} qismi, demak πr² = {pi_text(area)} × {num(R(360, angle))} = {r * r}π va r = {r}.",
        c_num(r),
    )


BUILDERS["5.7"] = lambda k: staged(k, (g_circle,), (ci_area, ci_center, g_circle), (ch_complete, ch_angle, ch_through, ch_sector_radius))


@_rule(r"^A circle has a circumference of (\d+)π\. What is its area\?")
def _(length):
    return sp.pi * R(int(length), 2) ** 2


@_rule(r"^What is the (x|y)-coordinate of the center of the circle (.+ = .+)\?$")
def _(which, equation):
    var = X if which == "x" else Y
    return sp.solve(sp.diff(_eq(equation), var), var)[0]


@_rule(r"^What is the radius of the circle (x² \+ y² .+ = \S+)\?$")
def _(equation):
    gap = _eq(equation)
    cx, cy = sp.solve(sp.diff(gap, X), X)[0], sp.solve(sp.diff(gap, Y), Y)[0]
    return sp.sqrt(-gap.subs({X: cx, Y: cy}))


@_rule(r"^In a circle of radius (\d+), an arc has length (\S+)\. What is the measure of its central angle")
def _(r, arc):
    return to_sympy(arc) / int(r) * 180 / sp.pi


@_rule(r"^A circle has center \((\S+), (\S+)\) and passes through \((\S+), (\S+)\)\. What is its radius\?$")
def _(h, v, x, y):
    return sp.Point(to_sympy(h), to_sympy(v)).distance(sp.Point(to_sympy(x), to_sympy(y)))


@_rule(r"^A sector with a central angle of (\d+)° has an area of (\S+)\. What is the radius of the circle\?$")
def _(angle, area):
    return sp.sqrt(to_sympy(area) / sp.pi * 360 / int(angle))


# --------------------------------------------------------------------------
# 6.3 By hand, then Desmos
# --------------------------------------------------------------------------


@rows((2, 1, 7, 3), (3, -4, 1, 6), (-1, 9, 2, -3), (4, -5, -2, 13), (1, 6, -3, -2))
def dm_y(m1, b1, m2, b2):
    x = R(b2 - b1, m1 - m2)
    y = m1 * x + b1
    first, second = poly(m1 * X + b1), poly(m2 * X + b2)
    return item(
        f"The lines y = {first} and y = {second} meet at the point (a, b). What is the value of b?",
        f"y = {first} va y = {second} to'g'ri chiziqlari (a, b) nuqtada uchrashadi. b ning qiymati necha?",
        num(y),
        f"Set them equal to get x = {num(x)}. The question asks for y: b = {num(y)}. In Desmos, read the second coordinate.",
        f"Tenglashtiring: x = {num(x)}. Savol y ni so'rayapti: b = {num(y)}. Desmos'da ikkinchi koordinatani o'qing.",
        c_num(y),
    )


@rows((2, 8), (-3, 5), (4, 7), (-6, 2), (1, 10))
def dm_distance(r, s):
    expr = poly(sp.expand((X - r) * (X - s)))
    return item(
        f"The graph of y = {expr} crosses the x-axis at two points. What is the distance between them?",
        f"y = {expr} grafigi x o'qini ikki nuqtada kesadi. Ular orasidagi masofa necha?",
        str(s - r),
        f"The zeros are {num(r)} and {num(s)}, so the distance is {num(s)} {MINUS} {par(r)} = {s - r}.",
        f"Nollari {num(r)} va {num(s)}, demak masofa {num(s)} {MINUS} {par(r)} = {s - r}.",
        c_num(s - r),
    )


@rows((3, 5), (2, 6), (4, 1), (5, 8), (1, 4))
def dm_touch(h, v):
    c = h * h + v
    left = combo((1, "x²"), (-2 * h, "x"))
    return item(
        f"The graph of y = {left} + {c} and the line y = k meet at exactly one point. What is the value of k?",
        f"y = {left} + {c} grafigi va y = k to'g'ri chizig'i roppa-rosa bitta nuqtada uchrashadi. k ning qiymati necha?",
        str(v),
        f"A horizontal line touches a parabola once only at its vertex. The vertex is ({h}, {v}), so k = {v}.",
        f"Gorizontal chiziq parabolaga faqat uchida bir marta tegadi. Uchi ({h}, {v}), demak k = {v}.",
        c_num(v),
    )


@rows((3, 5), (6, 2), (4, 9), (2, 7), (8, 1))
def dm_abs(a, b):
    return item(
        f"The equation |x {MINUS} {a}| = {b} has two solutions. What is their product?",
        f"|x {MINUS} {a}| = {b} tenglamasining ikki yechimi bor. Ularning ko'paytmasi necha?",
        num((a + b) * (a - b)),
        f"x {MINUS} {a} = {b} or x {MINUS} {a} = {MINUS}{b}, so x = {a + b} or x = {num(a - b)}. Their product is {num((a + b) * (a - b))}.",
        f"x {MINUS} {a} = {b} yoki x {MINUS} {a} = {MINUS}{b}, demak x = {a + b} yoki x = {num(a - b)}. Ko'paytmasi {num((a + b) * (a - b))}.",
        c_num((a + b) * (a - b)),
    )


BUILDERS["6.3"] = lambda k: staged(k, (g_hand, h_frac), (h_dec, h_meet, h_count, h_xint), (dm_y, dm_distance, dm_touch, dm_abs))


@_rule(r"^The lines y = (.+) and y = (.+) meet at the point \(a, b\)\. What is the value of b\?$")
def _(first, second):
    return sp.solve([Y - to_sympy(first), Y - to_sympy(second)], [X, Y])[Y]


@_rule(r"^The graph of y = (.+) crosses the x-axis at two points\. What is the distance between them\?$")
def _(expr):
    p = sp.Poly(to_sympy(expr), X)
    return sp.sqrt(p.discriminant()) / p.LC()


@_rule(r"^The graph of y = (.+) and the line y = k meet at exactly one point\. What is the value of k\?$")
def _(expr):
    return sp.minimum(to_sympy(expr), X, sp.S.Reals)


@_rule(r"^The equation \|x − (\d+)\| = (\d+) has two solutions\. What is their product\?$")
def _(a, b):
    return sp.prod([n for n in range(-100, 101) if abs(n - int(a)) == int(b)])


# The rules above are more specific than the older ones, so they are tried first.
_RULES[:] = _RULES[_OLD_RULES:] + _RULES[:_OLD_RULES]
