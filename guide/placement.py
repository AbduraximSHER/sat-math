"""Placement test: 24 questions in four stages, from fractions to SAT level.

A student goes on to the next stage only after 4 of its 6 questions are right,
so a beginner stops early and a strong student sees all four stages. The level
is the number of stages passed plus one (1 to 5). Every answer below is
recomputed here with exact fractions before anything is written.

    python3 -m guide.placement   # writes site/data/placement.json and placement-keys.json
"""

from __future__ import annotations

import json
import math
from fractions import Fraction as F
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_PATH = ROOT / "site" / "data" / "placement.json"
KEYS_PATH = ROOT / "site" / "data" / "placement-keys.json"
OTHER_DATA = ["exams.json", "diagnostic.json", "sat-practice.json"]

M = "\u2212"  # the minus sign used everywhere on the site
PASS = 4

STAGES = [
    ("base", "Foundations: fractions, percents, exponents", "Asos: kasr, foiz, daraja"),
    ("algebra", "Algebra: linear equations and lines", "Algebra: chiziqli tenglama va to'g'ri chiziq"),
    ("advanced", "Advanced math and data", "Yuqori matematika va ma'lumot tahlili"),
    ("sat", "SAT level: mixed harder questions", "SAT darajasi: aralash qiyinroq savollar"),
]

LEVELS = [
    (1, "Beginner", "Boshlang'ich", "Kasr, foiz va darajadan boshlang: keyingi hamma mavzular shularga tayanadi."),
    (2, "Foundations", "Asos bor", "Son hissi yaxshi. Endi algebra: chiziqli tenglama va to'g'ri chiziq."),
    (3, "Intermediate", "O'rta", "Algebra mustahkam. Endi kvadrat tenglama, funksiya, foiz o'zgarishi va statistika."),
    (4, "Upper intermediate", "Yuqori", "Asosiy mavzular yaxshi. Endi SAT'ning qiyin savollari: parabola, ildizli tenglama, geometriya."),
    (5, "SAT ready", "SAT'ga tayyor", "Hamma bosqichdan o'tdingiz. To'liq amaliy testlar bilan ballingizni bilib oling."),
]


def mc(sid, skill, domain, en, uz, choices, correct, answer, sen, suz, choices_uz=None):
    """choices: four strings, in the order shown; correct: the letter."""
    letters = "ABCD"
    assert len(choices) == 4 and len(set(choices)) == 4, sid
    assert choices[letters.index(correct)] == answer, (sid, choices, correct, answer)
    uz_texts = choices_uz or choices
    return {
        "id": sid,
        "skill": skill,
        "domain": domain,
        "type": "mc",
        "promptEn": en,
        "promptUz": uz,
        "choices": [{"letter": letter, "en": text, "uz": uz_texts[i]} for i, (letter, text) in enumerate(zip(letters, choices))],
        "key": {"answer": answer, "solutionEn": sen, "solutionUz": suz, "correct": correct},
    }


def spr(sid, skill, domain, en, uz, value, sen, suz):
    text = str(value.numerator) if value.denominator == 1 else f"{value.numerator}/{value.denominator}"
    return {
        "id": sid,
        "skill": skill,
        "domain": domain,
        "type": "spr",
        "promptEn": en,
        "promptUz": uz,
        "key": {"answer": text, "solutionEn": sen, "solutionUz": suz, "check": {"kind": "number", "value": text}},
    }


def stage_base() -> list[dict]:
    a = F(2, 3) + F(1, 6)
    assert a == F(5, 6)
    b = 18 - 3 * (2 + 4)
    assert b == 0
    c = abs(-9) - abs(2 - 6)
    assert c == 5
    d = F(15, 100) * 80
    assert d == 12
    e = F(6, 4) * 10
    assert e == 15
    n = 5 + 3 - 2
    assert n == 6
    return [
        spr("p1-01", "0.1", "base", "What is the value of 2/3 + 1/6?", "2/3 + 1/6 ning qiymati nechaga teng?", a,
            "The common denominator is 6: 4/6 + 1/6 = 5/6.", "Umumiy maxraj 6: 4/6 + 1/6 = 5/6."),
        mc("p1-02", "1.2", "base", "What is the value of 18 − 3 · (2 + 4)?", "18 − 3 · (2 + 4) ning qiymati nechaga teng?",
           ["90", "0", "12", "6"], "B", "0",
           "Brackets first: 2 + 4 = 6. Then multiply: 3 · 6 = 18. Last, 18 − 18 = 0.",
           "Avval qavs: 2 + 4 = 6. Keyin ko'paytirish: 3 · 6 = 18. Oxirida 18 − 18 = 0."),
        mc("p1-03", "1.1", "base", "What is the value of |−9| − |2 − 6|?", "|−9| − |2 − 6| ning qiymati nechaga teng?",
           ["13", f"{M}13", "5", "3"], "C", "5",
           "|−9| = 9 and |2 − 6| = |−4| = 4, so 9 − 4 = 5.",
           "|−9| = 9 va |2 − 6| = |−4| = 4, demak 9 − 4 = 5."),
        spr("p1-04", "1.4", "base", "What is 15% of 80?", "80 ning 15% i nechaga teng?", d,
            "15% = 15/100, and 15/100 · 80 = 12.", "15% = 15/100, va 15/100 · 80 = 12."),
        mc("p1-05", "1.7", "base", "If 4 pens cost $6, how many dollars do 10 pens cost at the same price per pen?",
           "4 ta ruchka 6 dollar tursa, xuddi shu narxda 10 ta ruchka necha dollar turadi?",
           ["15", "24", "12", "60"], "A", "15",
           "One pen costs 6 ÷ 4 = $1.50, so 10 pens cost 10 · 1.50 = $15.",
           "Bitta ruchka 6 ÷ 4 = 1.50 dollar, demak 10 ta ruchka 10 · 1.50 = 15 dollar."),
        mc("p1-06", "1.8", "base", "For x ≠ 0, the expression x^5 · x^3 ÷ x^2 is equivalent to x^n. What is the value of n?",
           "x ≠ 0 bo'lganda x^5 · x^3 ÷ x^2 ifoda x^n ga teng. n nechaga teng?",
           ["10", "13", "30", "6"], "D", "6",
           "Multiplying adds exponents and dividing subtracts them: 5 + 3 − 2 = 6.",
           "Ko'paytirishda daraja ko'rsatkichlari qo'shiladi, bo'lishda ayiriladi: 5 + 3 − 2 = 6."),
    ]


def stage_algebra() -> list[dict]:
    x = F(14 + 7, 5 - 2)
    assert 5 * x - 7 == 2 * x + 14 and x == 7
    # 2x + y = 11, x − y = 1
    sx = F(11 + 1, 3)
    sy = sx - 1
    assert 2 * sx + sy == 11 and sy == 3
    slope = F(11 - 3, 5 - 1)
    assert slope == 2
    for value, ok in ((-5, True), (-4, False), (0, False), (5, False)):
        assert (3 - 2 * value > 11) is ok
    for k in range(6):
        assert 4 * (2 * k - 3) - (k - 5) == 7 * k - 7
    return [
        spr("p2-01", "2.2", "algebra", "If 5x − 7 = 2x + 14, what is the value of x?", "Agar 5x − 7 = 2x + 14 bo'lsa, x ning qiymati nechaga teng?", x,
            "Subtract 2x from both sides: 3x − 7 = 14. Add 7: 3x = 21, so x = 7.",
            "Ikki tomondan 2x ni ayiring: 3x − 7 = 14. 7 ni qo'shing: 3x = 21, demak x = 7."),
        mc("p2-02", "2.1", "algebra", "Which expression is equivalent to 4(2x − 3) − (x − 5)?",
           "Qaysi ifoda 4(2x − 3) − (x − 5) ga teng kuchli?",
           [f"7x {M} 17", f"7x {M} 7", f"9x {M} 17", "7x + 7"], "B", f"7x {M} 7",
           "4(2x − 3) = 8x − 12, and the minus in front of the bracket changes both signs: −x + 5. So 8x − 12 − x + 5 = 7x − 7.",
           "4(2x − 3) = 8x − 12, qavs oldidagi minus ikkala ishorani o'zgartiradi: −x + 5. Demak 8x − 12 − x + 5 = 7x − 7."),
        mc("p2-03", "2.4", "algebra", "Which of the following values of x satisfies the inequality 3 − 2x > 11?",
           "x ning quyidagi qiymatlaridan qaysi biri 3 − 2x > 11 tengsizlikni qanoatlantiradi?",
           [f"{M}5", f"{M}4", "0", "5"], "A", f"{M}5",
           "3 − 2x > 11 gives −2x > 8. Dividing by −2 flips the sign: x < −4. Only −5 is less than −4.",
           "3 − 2x > 11 dan −2x > 8. Manfiy songa (−2) bo'lganda belgi teskari bo'ladi: x < −4. Faqat −5 soni −4 dan kichik."),
        mc("p2-04", "2.6", "algebra", "A line in the xy-plane passes through the points (1, 3) and (5, 11). What is the slope of the line?",
           "xy tekisligidagi to'g'ri chiziq (1, 3) va (5, 11) nuqtalardan o'tadi. Uning burchak koeffitsienti nechaga teng?",
           ["1/2", "8", "2", f"{M}2"], "C", "2",
           "Slope = (11 − 3)/(5 − 1) = 8/4 = 2.", "Burchak koeffitsienti = (11 − 3)/(5 − 1) = 8/4 = 2."),
        spr("p2-05", "2.7", "algebra", "2x + y = 11\nx − y = 1\nIf (x, y) is the solution to the system above, what is the value of y?",
            "2x + y = 11\nx − y = 1\nAgar (x, y) yuqoridagi sistemaning yechimi bo'lsa, y nechaga teng?", sy,
            "Add the equations: 3x = 12, so x = 4. Then 4 − y = 1, so y = 3.",
            "Tenglamalarni qo'shing: 3x = 12, demak x = 4. Keyin 4 − y = 1, demak y = 3."),
        mc("p2-06", "2.5", "algebra",
           "A taxi charges a fixed fee of $3 plus $2 for each kilometer. Which equation gives the total cost C, in dollars, of a ride of k kilometers?",
           "Taksi har bir safar uchun 3 dollar va har kilometr uchun 2 dollar oladi. k kilometrlik yo'lning umumiy narxi C (dollarda) qaysi tenglama bilan beriladi?",
           ["C = 3k + 2", "C = 5k", "C = 2(k + 3)", "C = 2k + 3"], "D", "C = 2k + 3",
           "The $2 is paid k times, so 2k; the $3 is paid once. C = 2k + 3.",
           "2 dollar k marta to'lanadi: 2k; 3 dollar bir marta. C = 2k + 3."),
    ]


def stage_advanced() -> list[dict]:
    roots = [r for r in range(-20, 21) if r * r - 3 * r - 28 == 0]
    assert roots == [-4, 7]
    for k in range(-3, 4):
        assert k * k - 5 * k - 14 == (k - 7) * (k + 2)
    f = 3 * 4 - 2 * (-2) + 1
    assert f == 17
    price = F(80) * F(125, 100) * F(80, 100)
    assert price == 80
    fifth = 5 * 12 - (8 + 10 + 15 + 9)
    assert fifth == 18
    prob = F(4 + 3, 4 + 5 + 3)
    assert prob == F(7, 12)
    return [
        mc("p3-01", "3.2", "advanced", "Which of the following is equivalent to x^2 − 5x − 14?",
           "Quyidagilardan qaysi biri x^2 − 5x − 14 ga teng kuchli?",
           ["(x + 7)(x − 2)", f"(x {M} 14)(x + 1)", f"(x {M} 7)(x + 2)", f"(x {M} 7)(x {M} 2)"], "C", f"(x {M} 7)(x + 2)",
           "Find two numbers with product −14 and sum −5: −7 and 2. So x^2 − 5x − 14 = (x − 7)(x + 2).",
           "Ko'paytmasi −14, yig'indisi −5 bo'lgan ikki son: −7 va 2. Demak x^2 − 5x − 14 = (x − 7)(x + 2)."),
        spr("p3-02", "3.3", "advanced", "What is the positive solution to the equation x^2 − 3x − 28 = 0?",
            "x^2 − 3x − 28 = 0 tenglamaning musbat yechimi nechaga teng?", F(7),
            "Factor: (x − 7)(x + 4) = 0, so x = 7 or x = −4. The positive solution is 7.",
            "Ko'paytuvchilarga ajrating: (x − 7)(x + 4) = 0, demak x = 7 yoki x = −4. Musbat yechim 7."),
        mc("p3-03", "2.8", "algebra", "The function f is defined by f(x) = 3x^2 − 2x + 1. What is the value of f(−2)?",
           "f funksiya f(x) = 3x^2 − 2x + 1 ko'rinishida berilgan. f(−2) nechaga teng?",
           ["9", f"{M}7", "5", "17"], "D", "17",
           "f(−2) = 3 · 4 − 2 · (−2) + 1 = 12 + 4 + 1 = 17. Note (−2)^2 = 4, not −4.",
           "f(−2) = 3 · 4 − 2 · (−2) + 1 = 12 + 4 + 1 = 17. E'tibor bering: (−2)^2 = 4, −4 emas."),
        mc("p3-04", "1.5", "base",
           "The price of a jacket was $80. The price was increased by 25%, and then the new price was decreased by 20%. What is the final price, in dollars?",
           "Kurtkaning narxi 80 dollar edi. Narx 25% ga oshirildi, keyin yangi narx 20% ga kamaytirildi. Oxirgi narx necha dollar?",
           ["84", "80", "76", "85"], "B", "80",
           "80 · 1.25 = 100, then 100 · 0.80 = 80. The two changes are taken from different amounts, so they do not add up to +5%.",
           "80 · 1.25 = 100, keyin 100 · 0.80 = 80. Ikki o'zgarish har xil sondan olinadi, shuning uchun +5% bo'lmaydi."),
        spr("p3-05", "4.3", "data", "The mean of five numbers is 12. Four of the numbers are 8, 10, 15, and 9. What is the fifth number?",
            "Beshta sonning o'rta arifmetigi 12 ga teng. Ulardan to'rttasi 8, 10, 15 va 9. Beshinchi son nechaga teng?", F(fifth),
            "The sum of all five is 5 · 12 = 60. The four known numbers add to 42, so the fifth is 60 − 42 = 18.",
            "Beshala sonning yig'indisi 5 · 12 = 60. Ma'lum to'rttasining yig'indisi 42, demak beshinchisi 60 − 42 = 18."),
        mc("p3-06", "4.5", "data",
           "A bag contains 4 red, 5 blue, and 3 green marbles. One marble is chosen at random. What is the probability that it is not blue?",
           "Xaltada 4 ta qizil, 5 ta ko'k va 3 ta yashil shar bor. Tasodifan bitta shar olinadi. Uning ko'k bo'lmaslik ehtimoli qancha?",
           ["5/12", "7/12", "5/7", "1/3"], "B", "7/12",
           "There are 4 + 5 + 3 = 12 marbles, and 4 + 3 = 7 are not blue. The probability is 7/12.",
           "Jami 4 + 5 + 3 = 12 ta shar, ulardan 4 + 3 = 7 tasi ko'k emas. Ehtimol 7/12."),
    ]


def stage_sat() -> list[dict]:
    # minimum of x^2 − 8x + 22 at x = 4
    low = min(F(t, 10) ** 2 - 8 * F(t, 10) + 22 for t in range(-100, 200))
    assert low == 6
    # √(2x + 7) = x − 4
    candidates = [r for r in range(-20, 21) if r * r - 10 * r + 9 == 0]
    real = [r for r in candidates if r - 4 >= 0 and math.isqrt(2 * r + 7) ** 2 == 2 * r + 7 and math.isqrt(2 * r + 7) == r - 4]
    assert candidates == [1, 9] and real == [9]
    bc = math.isqrt(26 * 26 - 10 * 10)
    assert bc * bc == 26 * 26 - 10 * 10 and bc == 24
    adj = math.isqrt(17 * 17 - 8 * 8)
    assert adj == 15
    # x^2 + y^2 − 6x + 4y − 12 = 0 → (x − 3)^2 + (y + 2)^2 = 25
    assert 12 + 9 + 4 == 25
    return [
        mc("p4-01", "3.8", "advanced",
           "A population of bacteria doubles every 3 hours. There are 500 bacteria now. Which function gives the number of bacteria t hours from now?",
           "Bakteriyalar soni har 3 soatda ikki barobar ortadi. Hozir 500 ta bakteriya bor. t soatdan keyingi bakteriyalar sonini qaysi funksiya beradi?",
           ["P(t) = 500 · 2^(3t)", "P(t) = 500 · 2^(t/3)", "P(t) = 500 · 3^(t/2)", "P(t) = 500 + 2t/3"], "B", "P(t) = 500 · 2^(t/3)",
           "The count is multiplied by 2 once every 3 hours, so after t hours it has doubled t/3 times: P(t) = 500 · 2^(t/3).",
           "Son har 3 soatda bir marta 2 ga ko'payadi, t soatda t/3 marta: P(t) = 500 · 2^(t/3)."),
        spr("p4-02", "3.4", "advanced", "The function f is defined by f(x) = x^2 − 8x + 22. What is the minimum value of f(x)?",
            "f funksiya f(x) = x^2 − 8x + 22 ko'rinishida berilgan. f(x) ning eng kichik qiymati nechaga teng?", F(6),
            "Complete the square: x^2 − 8x + 22 = (x − 4)^2 + 6. A square is never negative, so the minimum is 6, at x = 4.",
            "To'liq kvadratga keltiring: x^2 − 8x + 22 = (x − 4)^2 + 6. Kvadrat manfiy bo'lmaydi, demak eng kichik qiymat 6 (x = 4 da)."),
        mc("p4-03", "3.7", "advanced", "What is the solution to the equation √(2x + 7) = x − 4?",
           "√(2x + 7) = x − 4 tenglamaning yechimi qaysi?",
           ["x = 1", "x = 9", "x = 1 and x = 9", "There is no solution."], "B", "x = 9",
           "Square both sides: 2x + 7 = x^2 − 8x + 16, so x^2 − 10x + 9 = 0 and x = 1 or x = 9. Check: x = 1 gives √9 = 3 but 1 − 4 = −3, so it is extraneous. Only x = 9 works: √25 = 5 = 9 − 4.",
           "Ikki tomonni kvadratga oshiring: 2x + 7 = x^2 − 8x + 16, ya'ni x^2 − 10x + 9 = 0, x = 1 yoki x = 9. Tekshiring: x = 1 da √9 = 3, lekin 1 − 4 = −3, bu chet yechim. Faqat x = 9: √25 = 5 = 9 − 4.",
           ["x = 1", "x = 9", "x = 1 va x = 9", "Yechim yo'q."]),
        spr("p4-04", "5.3", "geometry", "In right triangle ABC, angle C measures 90°. If AC = 10 and AB = 26, what is the length of BC?",
            "ABC to'g'ri burchakli uchburchakda C burchak 90°. Agar AC = 10 va AB = 26 bo'lsa, BC ning uzunligi nechaga teng?", F(bc),
            "AB is the hypotenuse. BC^2 = 26^2 − 10^2 = 676 − 100 = 576, so BC = 24.",
            "AB gipotenuza. BC^2 = 26^2 − 10^2 = 676 − 100 = 576, demak BC = 24."),
        mc("p4-05", "5.4", "geometry", "In right triangle PQR, angle R measures 90°. If sin P = 8/17, what is the value of cos P?",
           "PQR to'g'ri burchakli uchburchakda R burchak 90°. Agar sin P = 8/17 bo'lsa, cos P nechaga teng?",
           ["8/15", "9/17", "15/17", "17/8"], "C", "15/17",
           "sin P = opposite/hypotenuse = 8/17. The adjacent side is √(17^2 − 8^2) = 15, so cos P = 15/17.",
           "sin P = qarama-qarshi katet/gipotenuza = 8/17. Yopishgan katet √(17^2 − 8^2) = 15, demak cos P = 15/17."),
        mc("p4-06", "5.7", "geometry", "A circle in the xy-plane has the equation x^2 + y^2 − 6x + 4y − 12 = 0. What is the radius of the circle?",
           "xy tekisligidagi aylana tenglamasi x^2 + y^2 − 6x + 4y − 12 = 0. Aylananing radiusi nechaga teng?",
           ["5", "25", "12", "√12"], "A", "5",
           "Complete both squares: (x − 3)^2 + (y + 2)^2 = 12 + 9 + 4 = 25. The radius is √25 = 5.",
           "Ikkalasini to'liq kvadratga keltiring: (x − 3)^2 + (y + 2)^2 = 12 + 9 + 4 = 25. Radius √25 = 5."),
    ]


def prompts(node):
    """Every promptEn in a data file, however deep."""
    if isinstance(node, dict):
        if isinstance(node.get("promptEn"), str):
            yield node["promptEn"]
        for value in node.values():
            yield from prompts(value)
    elif isinstance(node, list):
        for value in node:
            yield from prompts(value)


def build() -> tuple[dict, dict]:
    stages = [stage_base(), stage_algebra(), stage_advanced(), stage_sat()]
    rows, keys = [], {}
    for index, items in enumerate(stages):
        assert len(items) == 6
        for item in items:
            key = item.pop("key")
            row = {"id": item["id"], "number": len(rows) + 1, "stage": index + 1, "level": index + 1, **{k: v for k, v in item.items() if k != "id"}}
            rows.append(row)
            keys[row["id"]] = key
    assert len({row["id"] for row in rows}) == 24
    assert len({row["promptEn"] for row in rows}) == 24
    used = set()
    for name in OTHER_DATA:
        path = ROOT / "site" / "data" / name
        if path.exists():
            used |= set(prompts(json.loads(path.read_text(encoding="utf-8"))))
    for row in rows:
        assert row["promptEn"] not in used, row["id"]
    public = {
        "pass": PASS,
        "stages": [{"id": sid, "en": en, "uz": uz} for sid, en, uz in STAGES],
        "levels": [{"level": n, "en": en, "uz": uz, "note": note} for n, en, uz, note in LEVELS],
        "items": rows,
    }
    return public, keys


def write_placement() -> tuple[Path, Path]:
    public, keys = build()
    PUBLIC_PATH.write_text(json.dumps(public, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    KEYS_PATH.write_text(json.dumps(keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return PUBLIC_PATH, KEYS_PATH


if __name__ == "__main__":
    for path in write_placement():
        print(f"Wrote {path}")
