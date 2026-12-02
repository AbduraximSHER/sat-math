"""One Word file per lesson: a one-page summary, then the full bilingual lesson.

    python3 -m guide.handout 1.7

writes dist/Dars-1.7.docx. Add a SUMMARIES entry to support another lesson.
"""

from __future__ import annotations

import sys
from pathlib import Path

from guide import build_guide as bg
from guide.content import UNITS
from guide.enrich import deepen_units
from guide.figures import make_figures
from guide.handout_extras import DETAILS, GRADED, verify_graded

# Per lesson: ideas (name, rule), three quick examples (question, worked answer), traps.
SUMMARIES: dict[str, dict] = {
    "1.6": {
        "ideas": [
            ("Nisbat (ratio) a:b", "Ikki miqdorni ulushlar bilan solishtiradi. Tartib so'zlarga bo'ysunadi: 'mushuklarning itlarga nisbati 3:4' — mushuk/it = 3/4."),
            ("Butun va qism", "2:3 da jami 2 + 3 = 5 ulush. Birinchi guruh butunning 2/5 qismi, 2/3 emas. 2/3 — guruhni guruh bilan solishtirish."),
            ("Bitta ulush", "Avval bitta ulushni toping: berilgan miqdorni u qamragan ulushlar soniga bo'ling. Jami berilsa — barcha ulushlarga, farq berilsa — farqdagi ulushlarga."),
            ("Teng nisbatlar", "Ikkala sonni bir xil songa ko'paytirish yoki bo'lish nisbatni o'zgartirmaydi: 12:18 = 2:3. Avval birliklarni bir xil qiling: 30 daqiqa : 2 soat = 30:120 = 1:4."),
            ("Tezlik va birlik qiymat (rate, unit rate)", "Ikki xil birlik nisbati. Birlik qiymat — bitta birlikka to'g'ri keladigan miqdor. 'Per' (-ga, boshiga) maxrajdagi birlikni aytadi."),
            ("Masofa, tezlik, vaqt", "miqdor = tezlik × vaqt; vaqt = miqdor ÷ tezlik."),
            ("Birlikni almashtirish", "1 ga teng kasrga ko'paytiring: 60 km/soat × (1000 m / 1 km) × (1 soat / 60 daqiqa) = daqiqasiga 1000 m."),
        ],
        "examples": [
            ("30 o'quvchi, o'g'il : qiz = 2:3. O'g'il bolalar nechta?", "5 ulush. (2/5) × 30 = 12."),
            ("Qizil : ko'k = 5:2, qizil ko'kdan 15 ta ko'p. Ko'k nechta?", "Farq 3 ulush = 15, bitta ulush 5. Ko'k 2 × 5 = 10."),
            ("2.5 soatda 150 mil. Tezlik soatiga necha mil?", "150 ÷ 2.5 = 60."),
        ],
        "traps": [
            "2:3 ni butunning 2/3 qismi deb olish. To'g'risi: 2/5.",
            "'Soatiga mil' so'ralganda soatni milga bo'lish. 'Per' maxrajni aytadi: mil/soat.",
            "Turli birlikdan nisbat tuzish (30 daqiqa : 2 soat ≠ 30:2).",
            "Javobni noto'g'ri birlikda qoldirish: savol soat so'rasa, daqiqani soatga aylantiring.",
        ],
    },
    "1.7": {
        "ideas": [
            ("Proporsiya", "Ikki nisbat teng: a/b = c/d. Bir xil munosabat ikki o'lchamda."),
            ("Yechish", "Noma'lumni ajratish uchun ko'paytiring (3/4 = x/20 → x = 20 × 3/4 = 15) yoki diagonali bo'yicha ko'paytiring: ad = bc."),
            ("Tuzish tartibi", "Ikki tomonda birliklar bir xil joyda: stakan/kishi = stakan/kishi. Kichik jadval: ustun — birlik, qator — vaziyat."),
            ("Proporsiyami?", "Diagonal ko'paytmalar teng bo'lsa — ha: 6/9 va 8/12 → 72 = 72. 6/9 va 8/10 → 60 ≠ 72, yo'q."),
            ("To'g'ri proporsiya", "y = kx, y/x o'zgarmaydi. Biri ikki baravar oshsa, ikkinchisi ham. Grafik — (0, 0) dan o'tadigan to'g'ri chiziq."),
            ("Teskari proporsiya", "xy = k, ko'paytma o'zgarmaydi. Biri ikki baravar oshsa, ikkinchisi yarmiga tushadi: ko'proq ishchi — kamroq kun, tezroq — kamroq vaqt."),
            ("Qavs", "Surat yig'indi bo'lsa, qavsda saqlang: (x + 1)/4 = 6/8 → 8(x + 1) = 24 → x = 2."),
        ],
        "examples": [
            ("3/4 = x/20. x = ?", "x = 20 × 3/4 = 15."),
            ("4 bo'yoqchi ishni 10 kunda tugatadi. 5 bo'yoqchiga necha kun?", "Ish 4 × 10 = 40 bo'yoqchi-kun. 40 ÷ 5 = 8 kun."),
            ("y x ga teskari proporsional; x = 4 da y = 6. x = 8 da y = ?", "k = 4 × 6 = 24. y = 24 ÷ 8 = 3."),
        ],
        "traps": [
            "Diagonali bo'yicha noto'g'ri ko'paytirish: 3/4 = x/20 dan 3x = 80 emas, 4x = 60.",
            "Bo'lib bajariladigan ishga to'g'ri proporsiya qo'llash: ko'proq ishchiga kamroq kun kerak.",
            "Suratning faqat bir qismini ko'paytirish: 8(x + 1), 8x + 1 emas.",
            "Javob noto'g'ri tomonga o'zgarsa, proporsiya ag'darilgan yoki turi noto'g'ri.",
        ],
    },
    "1.9": {
        "ideas": [
            ("Ta'rif", "√a — kvadrati a ga teng manfiy bo'lmagan son: √49 = 7, chunki 7² = 49."),
            ("Mukammal kvadratlar", "1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144 — ildizi butun son."),
            ("Ko'paytma", "√(ab) = √a · √b. Shundan soddalashtirish: √18 = √(9 · 2) = 3√2."),
            ("Kasr", "√(a/b) = √a / √b: √(9/16) = 3/4."),
            ("Qo'shish", "Faqat ildiz osti bir xil bo'lsa: 5√2 + 2√2 = 7√2. √2 + √3 qo'shilmaydi."),
            ("Daraja bilan bog'lanish", "√a = a^(1/2), ∛a = a^(1/3): 8^(2/3) = (∛8)² = 4."),
        ],
        "examples": [
            ("√72 = ?", "√(36 · 2) = 6√2."),
            ("√50 + √8 = ?", "5√2 + 2√2 = 7√2."),
            ("6/√3 = ?", "6√3 / 3 = 2√3."),
        ],
        "traps": [
            "Ildiz ostida qo'shish: √9 + √16 = 7, √25 = 5 emas.",
            "Kvadratni ichida qoldirish: √12 tugamagan, 2√3 bo'ladi.",
            "√49 = ±7 deyish: belgi faqat 7 ni beradi. ±7 — x² = 49 tenglamasining javobi.",
            "(2√3)² = 6 deyish: 2 ham kvadratga oshadi, javob 12.",
            "√x = 5 dan x = 5 deyish: x = 25.",
        ],
    },
    "1.8": {
        "ideas": [
            ("Daraja", "aⁿ — a ning n ta ko'paytuvchisi: 2⁴ = 2 · 2 · 2 · 2 = 16."),
            ("Ko'paytirish", "Asos bir xil bo'lsa, ko'rsatkichlar qo'shiladi: a^m · a^n = a^(m+n)."),
            ("Bo'lish", "Ko'rsatkichlar ayriladi: a^m / a^n = a^(m−n)."),
            ("Darajaning darajasi", "Ko'rsatkichlar ko'paytiriladi: (a^m)^n = a^(m·n)."),
            ("Ko'paytma va bo'linma", "Daraja har bir ko'paytuvchiga tarqaladi: (ab)^n = a^n · b^n, (a/b)^n = a^n / b^n. Yig'indiga tarqalmaydi."),
            ("Nol daraja", "a⁰ = 1 (a ≠ 0)."),
            ("Manfiy daraja", "Teskari son: a^(−n) = 1/a^n; kasr ag'dariladi: (a/b)^(−n) = (b/a)^n."),
        ],
        "examples": [
            ("2³ × 2⁴ = ?", "2^(3+4) = 2⁷ = 128."),
            ("(3²)³ / 3⁴ = ?", "3⁶ / 3⁴ = 3² = 9."),
            ("2⁻³ = ?", "1 / 2³ = 1/8. Manfiy emas."),
        ],
        "traps": [
            "Asoslarni qo'shish yoki ko'paytirish: 2³ × 2² = 2⁵, 4⁵ emas.",
            "Darajaning darajasida ko'rsatkichlarni qo'shish: (3²)³ = 3⁶, 3⁵ emas.",
            "Manfiy darajani manfiy son deb o'qish: 2⁻³ = 1/8, −8 emas.",
            "(−2)⁴ = 16 va −2⁴ = −16 ni adashtirish: qavs minusni ham darajaga ko'taradi.",
            "Darajani yig'indiga tarqatish: (a + b)² ≠ a² + b².",
        ],
    },
}


def _worked_example(doc, label: str, example, *, sat: bool) -> None:
    """A question box, its numbered Uzbek solution and the answer, kept on one page."""
    lines = [example.prompt_uz]
    if example.gloss:
        lines.append("So'zlar: " + example.gloss)
    lines += [f"{letter}) {uz}" for letter, _en, uz in example.choices]
    fill, border, left, color = ("FBF7EF", "E4D3A8", "C4A35A", bg.GOLD) if sat else ("F4F8F8", "D5E4E3", "0F6E6B", bg.TEAL)
    bg._box(doc, lines, fill=fill, border=border, left=left, label=label, label_color=color)
    for paragraph in doc.tables[-1].cell(0, 0).paragraphs:
        paragraph.paragraph_format.keep_with_next = True
    doc.paragraphs[-1].paragraph_format.keep_with_next = True
    heading = doc.add_paragraph()
    heading.paragraph_format.keep_with_next = True
    bg._add_text(heading, "Yechim:", bold=True, color=bg.NAVY, space_after=2)
    for step_index, (_en, uz) in enumerate(example.steps, start=1):
        step = doc.add_paragraph()
        step.paragraph_format.left_indent = bg.Cm(0.4)
        step.paragraph_format.keep_with_next = True
        bg._add_text(step, f"{step_index}. {uz}", space_after=3)
    answer = doc.add_paragraph()
    bg._add_text(answer, "Javob: " + example.answer, size=12, bold=True, color=bg.NAVY, space_after=10)


def build(code: str) -> Path:
    if code not in SUMMARIES:
        raise SystemExit(f"No summary for lesson {code}. Add one to SUMMARIES in guide/handout.py.")
    lesson = next((l for unit in deepen_units(UNITS) for l in unit.lessons if l.code == code), None)
    if lesson is None:
        raise SystemExit(f"No lesson {code}.")
    summary = SUMMARIES[code]
    make_figures()

    doc = bg._new_doc()
    bg._title_page(
        doc,
        kicker=f"DARS {code}",
        title=lesson.title_uz,
        subtitle_en=lesson.title_en,
        subtitle_uz="Qisqa konspekt va batafsil dars",
        foot="1-qism: bir sahifalik qisqa konspekt\n2-qism: batafsil dars, misollar, xatolar va mashq (javoblar oxirida)",
    )

    doc.add_page_break()
    bg._heading(doc, "1-qism. Qisqacha", 2)
    intro = doc.add_paragraph()
    bg._add_text(intro, "Darsning asosiy g'oyalari bir sahifada. Doskaga yozish yoki uyga berish uchun.", italic=True, color=bg.MUTED)
    bg._table(doc, ("G'oya", "Qoida"), tuple(summary["ideas"]))

    bg._heading(doc, "Uch qisqa misol", 3)
    for question, answer in summary["examples"]:
        line = doc.add_paragraph()
        bg._add_text(line, question, bold=True, space_after=1)
        worked = doc.add_paragraph()
        worked.paragraph_format.left_indent = bg.Cm(0.5)
        bg._add_text(worked, "→ " + answer, color=bg.TEAL, space_after=5)

    traps = [f"{index}. {text}" for index, text in enumerate(summary["traps"], start=1)]
    bg._box(doc, traps, fill="FBF7EF", border="E4D3A8", left="C4A35A", label="TUZOQLAR", label_color=bg.GOLD)

    bg._render_lesson(doc, lesson)
    out = bg.DIST / f"Dars-{code}.docx"
    out.parent.mkdir(parents=True, exist_ok=True)
    doc.save(out)
    return out


def build_uz(code: str) -> Path:
    """Uzbek-only handout: summary, full explanation, every example and practice item worked out."""
    lesson = next((l for unit in deepen_units(UNITS) for l in unit.lessons if l.code == code), None)
    if lesson is None:
        raise SystemExit(f"No lesson {code}.")
    summary = SUMMARIES.get(code)
    problems = verify_graded(code)
    if problems:
        raise SystemExit("Extra examples failed the SymPy check:\n" + "\n".join(problems))
    make_figures()

    doc = bg._new_doc()
    bg._title_page(
        doc,
        kicker=f"DARS {code}",
        title=lesson.title_uz,
        subtitle_en="",
        subtitle_uz="O'zbek tilida tushuntirish, misollar va yechimlar",
        foot="Qisqa konspekt · tushuntirish · yechilgan misollar · xatolar · mashq va yechimlari",
    )

    if summary:
        doc.add_page_break()
        bg._heading(doc, "Qisqacha", 2)
        bg._table(doc, ("G'oya", "Qoida"), tuple(summary["ideas"]))
        traps = [f"{index}. {text}" for index, text in enumerate(summary["traps"], start=1)]
        bg._box(doc, traps, fill="FBF7EF", border="E4D3A8", left="C4A35A", label="TUZOQLAR", label_color=bg.GOLD)

    doc.add_page_break()
    bg._heading(doc, f"Dars {code}. {lesson.title_uz}", 2)
    bg._heading(doc, "Maqsad", 3)
    bg._body_chunks(doc, (lesson.goal_uz,))
    bg._heading(doc, "Oldindan bilishi kerak", 3)
    bg._body_chunks(doc, (lesson.prereq_uz,))
    bg._heading(doc, "O'qituvchi uchun", 3)
    bg._body_chunks(doc, lesson.teacher_uz)
    bg._heading(doc, "Tushuntirish", 3)
    bg._body_chunks(doc, lesson.explain_uz)

    if lesson.figure:
        picture = doc.add_paragraph()
        picture.alignment = bg.WD_ALIGN_PARAGRAPH.CENTER
        picture.add_run().add_picture(str(bg.ASSETS / f"{lesson.figure}.png"), width=bg.Cm(lesson.figure_width_cm))
        caption = doc.add_paragraph()
        caption.alignment = bg.WD_ALIGN_PARAGRAPH.CENTER
        bg._add_text(caption, lesson.figure_caption_uz, size=10, italic=True, color=bg.TEAL)

    if code in DETAILS:
        bg._heading(doc, "Qoidalar batafsil", 3)
        bg._body_chunks(doc, DETAILS[code])

    bg._heading(doc, "Yechilgan misollar", 3)
    for index, example in enumerate(lesson.examples, start=1):
        kind = "SAT uslubi" if example.kind == "sat" else "Asosiy"
        _worked_example(doc, f"{index}-MISOL · {kind.upper()}", example, sat=example.kind == "sat")

    if code in GRADED:
        bg._heading(doc, "Misollar: osondan qiyinga", 3)
        note = doc.add_paragraph()
        bg._add_text(note, "Har bir misol bosqich bilan belgilangan: Oson, O'rta, Qiyin va SAT uslubi. Javoblar SymPy bilan tekshirilgan.", italic=True, color=bg.MUTED)
        for index, (level, example) in enumerate(GRADED[code], start=1):
            _worked_example(doc, f"{index} · {level.upper()}", example, sat=level in ("Qiyin", "SAT"))

    bg._heading(doc, "Tez-tez uchraydigan xatolar", 3)
    for index, mistake in enumerate(lesson.mistakes, start=1):
        line = doc.add_paragraph()
        bg._add_text(line, f"{index}. {mistake.uz}", space_after=5)

    bg._heading(doc, "Mashq va yechimlari", 3)
    for index, item in enumerate(lesson.practice, start=1):
        question = doc.add_paragraph()
        question.paragraph_format.keep_with_next = True
        bg._add_text(question, f"{index}. {item.prompt_uz}", bold=True, space_after=2)
        if item.gloss:
            gloss = doc.add_paragraph()
            gloss.paragraph_format.left_indent = bg.Cm(0.4)
            gloss.paragraph_format.keep_with_next = True
            bg._add_text(gloss, "So'zlar: " + item.gloss, size=10, italic=True, color=bg.MUTED, space_after=2)
        worked = doc.add_paragraph()
        worked.paragraph_format.left_indent = bg.Cm(0.4)
        worked.paragraph_format.keep_with_next = True
        bg._add_text(worked, "Yechim: " + item.solution_uz, color=bg.TEAL, space_after=2)
        answer = doc.add_paragraph()
        answer.paragraph_format.left_indent = bg.Cm(0.4)
        bg._add_text(answer, "Javob: " + item.answer, bold=True, color=bg.NAVY, space_after=8)

    out = bg.DIST / f"Dars-{code}-uz.docx"
    out.parent.mkdir(parents=True, exist_ok=True)
    doc.save(out)
    return out


if __name__ == "__main__":
    args = sys.argv[1:]
    uzbek = "--uz" in args
    codes = [arg for arg in args if arg != "--uz"] or sorted(SUMMARIES)
    for code in codes:
        print(f"Wrote {build_uz(code) if uzbek else build(code)}")
