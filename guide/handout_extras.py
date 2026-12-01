"""Extra Uzbek material for the per-lesson Word handouts (guide/handout.py).

DETAILS: longer explanation paragraphs ("F: " lines become centered formulas).
GRADED: worked examples from easy to hard, as (level, Example). Every example
carries a Check and is verified with SymPy before the handout is written.
"""

from __future__ import annotations

from guide.model import Example, eq, solve, value

DETAILS: dict[str, tuple[str, ...]] = {
    "1.8": (
        "Daraja — takroriy ko'paytirishning qisqa yozuvi. 2⁴ = 2 × 2 × 2 × 2 = 16: asos 2, ko'rsatkich 4 nechta ko'paytuvchi borligini aytadi. 2⁴ ni 2 × 4 = 8 bilan adashtirmang: ikki to'rt marta o'ziga ko'paytiriladi, to'rtga ko'paytirilmaydi.",
        "Bir xil asosli darajalar ko'paytirilsa, ko'rsatkichlar qo'shiladi. Sababi yoyilmada ko'rinadi: 3² × 3³ = (3 × 3) × (3 × 3 × 3) — jami beshta 3, ya'ni 3⁵. Asos o'zgarmaydi, faqat ko'paytuvchilar soni qo'shiladi.",
        "F: a^m × a^n = a^(m+n)",
        "Bo'lishda ko'rsatkichlar ayriladi, chunki surat va maxrajdagi bir xil ko'paytuvchilar qisqaradi. 7⁵ / 7³ = (7·7·7·7·7) / (7·7·7): uchta 7 qisqaradi, ikkitasi qoladi, ya'ni 7². Ko'rsatkich doim suratdagidan maxrajdagini ayirib topiladi.",
        "F: a^m / a^n = a^(m−n)",
        "Darajani darajaga ko'tarishda ko'rsatkichlar ko'paytiriladi. (5²)³ = 5² × 5² × 5²: uch marta takrorlangan 5² — bu 2 + 2 + 2 = 6 ta besh, ya'ni 5⁶. Qo'shish faqat bir xil asosli ikki darajani ko'paytirganda ishlaydi.",
        "F: (a^m)^n = a^(m·n)",
        "Ko'paytmaning darajasi har bir ko'paytuvchiga tarqaladi: (3x)² = 3² · x² = 9x², (3x²)³ = 3³ · x⁶ = 27x⁶. Bo'linmada ham shunday: (2/3)³ = 2³ / 3³ = 8/27. Lekin daraja yig'indiga tarqalmaydi: (a + b)² ≠ a² + b². Masalan (1 + 2)² = 9, 1² + 2² esa 5.",
        "F: (ab)^n = a^n · b^n,   (a/b)^n = a^n / b^n",
        "Nol daraja: a⁰ = 1, agar a ≠ 0 bo'lsa. Sababi bo'lish qoidasida ko'rinadi: 5³ / 5³ = 5^(3−3) = 5⁰. Lekin har qanday nol bo'lmagan son o'ziga bo'linsa 1 chiqadi. Demak 5⁰ = 1, nol emas.",
        "Manfiy daraja teskari sonni bildiradi. Naqshga qarang: 2³ = 8, 2² = 4, 2¹ = 2, 2⁰ = 1 — har qadamda ikkiga bo'linadi. Shu yo'l bilan davom etsak 2⁻¹ = 1/2, 2⁻² = 1/4, 2⁻³ = 1/8. Manfiy daraja javobni manfiy qilmaydi, u asosni maxrajga tushiradi. Kasrning manfiy darajasi kasrni ag'daradi: (2/3)⁻² = (3/2)² = 9/4.",
        "F: a^(−n) = 1 / a^n,   (a/b)^(−n) = (b/a)^n",
        "Qavs muhim. (−2)⁴ = (−2)(−2)(−2)(−2) = 16, chunki juft sondagi manfiy ko'paytuvchi musbat beradi. −2⁴ esa −(2⁴) = −16: daraja faqat 2 ga tegishli, minus keyin qo'yiladi. Toq daraja ishorani saqlaydi: (−2)³ = −8.",
        "Asoslar har xil bo'lsa, ularni bir xil asosga keltirishga harakat qiling: 4 = 2², 8 = 2³, 16 = 2⁴, 32 = 2⁵, 9 = 3², 27 = 3³, 81 = 3⁴. Masalan 4³ × 8² = (2²)³ × (2³)² = 2⁶ × 2⁶ = 2¹². SAT'dagi 2^(x+1) = 32 kabi tenglamalar ham shunday yechiladi: 32 = 2⁵, asoslar teng bo'lgani uchun ko'rsatkichlar ham teng: x + 1 = 5.",
        "Javobni har doim kichik sonlar bilan tekshirish mumkin: qoida to'g'ri qo'llangan bo'lsa, ikki tomonning qiymati teng chiqadi. SAT'da ikki ifodani Desmos'ga yozib, qiymatlari bir xilligini ko'rish ham teng kuchlilikni tekshirishning tez yo'li.",
    ),
}


def _ex(kind: str, prompt: str, steps: list[str], answer: str, checks, choices=()) -> Example:
    return Example(
        kind=kind,
        prompt_en="",
        prompt_uz=prompt,
        steps=tuple(("", step) for step in steps),
        answer=answer,
        checks=checks,
        choices=tuple((letter, text, text) for letter, text in choices),
    )


GRADED: dict[str, list[tuple[str, Example]]] = {
    "1.8": [
        ("Oson", _ex("foundation", "3² × 3³ ifodaning qiymatini toping.", [
            "Asoslar bir xil (3), demak ko'rsatkichlar qo'shiladi: 3^(2+3) = 3⁵.",
            "3⁵ = 3 × 3 × 3 × 3 × 3 = 243.",
            "Tekshiruv: 3² × 3³ = 9 × 27 = 243.",
        ], "243", value("3**2 * 3**3", "243"))),
        ("Oson", _ex("foundation", "7⁵ / 7³ ifodaning qiymatini toping.", [
            "Bo'lishda ko'rsatkichlar ayriladi: 7^(5−3) = 7².",
            "7² = 49.",
            "Yoyilmada uchta 7 qisqarib, ikkitasi qoladi: 7 × 7 = 49.",
        ], "49", value("7**5 / 7**3", "49"))),
        ("Oson", _ex("foundation", "(5²)² ifodaning qiymatini toping.", [
            "Darajaning darajasi: ko'rsatkichlar ko'paytiriladi, 5^(2·2) = 5⁴.",
            "5⁴ = 25 × 25 = 625.",
            "Tekshiruv: 5² = 25, va 25² = 625.",
        ], "625", value("(5**2)**2", "625"))),
        ("Oson", _ex("foundation", "9⁰ + 2⁻¹ ifodaning qiymatini toping.", [
            "Nol daraja: 9⁰ = 1.",
            "Manfiy daraja teskari son: 2⁻¹ = 1/2.",
            "1 + 1/2 = 3/2, ya'ni 1.5.",
        ], "3/2 (1.5)", value("9**0 + 2**(-1)", "3/2"))),
        ("O'rta", _ex("foundation", "(2³ × 2⁴) / 2⁵ ifodaning qiymatini toping.", [
            "Avval suratni soddalashtiring: 2³ × 2⁴ = 2^(3+4) = 2⁷.",
            "So'ng bo'ling: 2⁷ / 2⁵ = 2^(7−5) = 2².",
            "2² = 4.",
        ], "4", value("(2**3 * 2**4) / 2**5", "4"))),
        ("O'rta", _ex("foundation", "(3x²)³ ifodani soddalashtiring.", [
            "Ko'paytmaning darajasi har bir ko'paytuvchiga tarqaladi: 3³ · (x²)³.",
            "3³ = 27, (x²)³ = x^(2·3) = x⁶.",
            "Natija 27x⁶. Xato javob 3x⁶ — daraja 3 ga ham tegishli ekanini unutish.",
        ], "27x⁶", eq("(3*x**2)**3", "27*x**6", "27x⁶"))),
        ("O'rta", _ex("foundation", "(2/3)⁻² ifodaning qiymatini toping.", [
            "Manfiy daraja kasrni ag'daradi: (2/3)⁻² = (3/2)².",
            "(3/2)² = 3² / 2² = 9/4.",
            "Javob 9/4, ya'ni 2.25. Manfiy son chiqmaydi.",
        ], "9/4 (2.25)", value("(2/3)**(-2)", "9/4"))),
        ("O'rta", _ex("foundation", "(−2)⁴ va −2⁴ ning qiymatlarini toping.", [
            "(−2)⁴ = (−2)(−2)(−2)(−2): to'rtta manfiy ko'paytuvchi, juft son, natija musbat: 16.",
            "−2⁴ da daraja faqat 2 ga tegishli: −(2⁴) = −(16) = −16.",
            "Qavs bor joyda minus ham darajaga ko'tariladi, qavs bo'lmasa — yo'q.",
        ], "(−2)⁴ = 16, −2⁴ = −16", (value("(-2)**4", "16"), value("-2**4", "-16")))),
        ("Qiyin", _ex("foundation", "4³ × 8² ni 2 ning bitta darajasi qilib yozing va qiymatini toping.", [
            "Asoslarni 2 ga keltiring: 4 = 2², 8 = 2³.",
            "4³ × 8² = (2²)³ × (2³)² = 2⁶ × 2⁶.",
            "2⁶ × 2⁶ = 2¹² = 4096. Tekshiruv: 64 × 64 = 4096.",
        ], "2¹² = 4096", value("4**3 * 8**2", "4096", "2¹²"))),
        ("Qiyin", _ex("foundation", "x ≠ 0 bo'lganda x⁵ · x⁻² / x⁻¹ ni x ning bitta darajasi qilib yozing.", [
            "Suratda ko'paytirish: x⁵ · x⁻² = x^(5 + (−2)) = x³.",
            "Bo'lish: x³ / x⁻¹ = x^(3 − (−1)) = x^(3 + 1) = x⁴.",
            "Manfiy ko'rsatkichni ayirish uni qo'shishga aylantiradi — ishorani ehtiyotkor yozing.",
        ], "x⁴", eq("x**5 * x**(-2) / x**(-1)", "x**4", "x⁴"))),
        ("SAT", _ex("sat", "Agar 2^(x+1) = 32 bo'lsa, x ning qiymati necha?", [
            "32 ni 2 ning darajasi qilib yozing: 32 = 2⁵.",
            "2^(x+1) = 2⁵. Asoslar teng, demak ko'rsatkichlar ham teng: x + 1 = 5.",
            "x = 4. Tekshiruv: 2^(4+1) = 2⁵ = 32.",
        ], "x = 4", solve("2**(x+1) - 32", "4"))),
        ("SAT", _ex("sat", "Agar 9^x = 27 bo'lsa, x ning qiymati necha?", [
            "Ikkala sonni 3 ning darajasi qilib yozing: 9 = 3², 27 = 3³.",
            "9^x = (3²)^x = 3^(2x). Demak 3^(2x) = 3³ va 2x = 3.",
            "x = 3/2 = 1.5. Tekshiruv: 9^(1.5) = (√9)³ = 3³ = 27.",
        ], "x = 3/2 (1.5)", solve("9**x - 27", "3/2"))),
        ("SAT", _ex("sat", "a ≠ 0 va b ≠ 0 bo'lsa, (a³b⁻²)² / (ab⁻¹) ifodaga qaysi ifoda teng kuchli?", [
            "Suratni ochib chiqing: (a³b⁻²)² = a^(3·2) · b^(−2·2) = a⁶b⁻⁴.",
            "Bo'ling: a⁶ / a¹ = a⁵, b⁻⁴ / b⁻¹ = b^(−4 − (−1)) = b⁻³. Natija a⁵b⁻³ = a⁵/b³.",
            "B — b ko'rsatkichida ishorani adashtirish (−4 − 1). C — bo'lish o'rniga ko'rsatkichlarni qo'shish. D — maxrajni umuman hisobga olmaslik.",
        ], "A. a⁵/b³", eq("(a**3 * b**(-2))**2 / (a * b**(-1))", "a**5 / b**3", "a⁵/b³"),
            choices=(("A", "a⁵/b³"), ("B", "a⁵/b⁵"), ("C", "a⁷/b⁵"), ("D", "a⁶/b⁴")))),
    ],
}


def verify_graded(code: str) -> list[str]:
    """Recompute every graded example with SymPy; return the problems found."""
    from guide.verify import check_item

    errors: list[str] = []
    for index, (level, example) in enumerate(GRADED.get(code, []), start=1):
        check_item(example.answer, example.checks, f"handout {code} graded {index} ({level})", errors)
    return errors
