"""Lesson 1.9, textbook edition (Uzbek): square roots and radicals, every idea derived.

Longer and more detailed than lesson19.py: objectives, vocabulary, geometry behind
the rules, proofs, worked examples, application, SAT practice, mistakes, homework.
Run: python3 guide/video/lesson19_v2.py [out.mp4]
"""
import sys
from pathlib import Path

import sympy as sp

sys.path.insert(0, str(Path(__file__).parent))
from engine import (CYA, GRN, INK, MUT, PANEL, PNK, YEL, Arrow, Box, Dot, Grid, Key, Line, Poly,
                    Rect, Scene, T, build)

CX = 960
R2, R3, R5 = sp.sqrt(2), sp.sqrt(3), sp.sqrt(5)

# ---- every number the narration claims is recomputed here --------------------------------
assert sp.sqrt(18) == 3 * R2 and sp.sqrt(72) == 6 * R2 and sp.sqrt(200) == 10 * R2
assert sp.sqrt(45) == 3 * R5 and sp.sqrt(50) + sp.sqrt(8) == 7 * R2
assert sp.sqrt(12) + sp.sqrt(27) == 5 * R3 and sp.sqrt(75) - sp.sqrt(48) + sp.sqrt(12) == 3 * R3
assert sp.simplify(6 / R3 - 2 * R3) == 0 and sp.simplify(10 / R5 - 2 * R5) == 0
assert sp.simplify(sp.sqrt(18) / R2) == 3 and sp.expand((3 + R2) * (3 - R2)) == 7
assert sp.simplify(4 / (R5 - 1) - (R5 + 1)) == 0
assert (R2 * sp.sqrt(18)) == 6 and sp.simplify((2 * R3) ** 2) == 12
assert sp.simplify(sp.sqrt(sp.Rational(9, 16)) - sp.Rational(3, 4)) == 0
assert sp.sqrt(sp.Rational(36, 100)) == sp.Rational(3, 5) and sp.sqrt(sp.Rational(49, 100)) == sp.Rational(7, 10)
assert sp.Integer(8) ** sp.Rational(2, 3) == 4 and sp.Integer(4) ** sp.Rational(3, 2) == 8
assert sp.Integer(27) ** sp.Rational(1, 3) == 3
assert abs(float(6 * R2) - 8.485) < 1e-3 and abs(float(5 * R2) - 7.071) < 1e-3
assert round(1.4**2, 4) == 1.96 and round(1.5**2, 4) == 2.25 and round(1.41**2, 4) == 1.9881 and round(1.42**2, 4) == 2.0164
assert round(1.414**2, 6) == 1.999396 and round(1.415**2, 6) == 2.002225
assert 25 < 30 < 36 and abs(float(sp.sqrt(30)) - 5.477) < 1e-3
assert sp.solve(sp.Eq(sp.sqrt(sp.Symbol("x", real=True) + 2), sp.Symbol("x", real=True)))[0] == 2
assert sp.sqrt(98) - sp.sqrt(8) == 5 * R2 and sp.sqrt(sp.Rational(1, 4)) == sp.Rational(1, 2)
assert sp.simplify(sp.sqrt(sp.Rational(5, 4)) - R5 / 2) == 0 and sp.sqrt(121) == 11

S = []


def card(num, title, sub, line):
    s = Scene("")
    s.step(line,
           T(CX, 330, f"{num}-BO'LIM", 40, YEL, "c", bold=True),
           T(CX, 420, title, 78, INK, "c", bold=True),
           Line(660, 560, 1260, 560, YEL, 4),
           T(CX, 600, sub, 40, MUT, "c"))
    S.append(s)


# ===== 0. Title ==========================================================================
s = Scene("")
s.step([
    "Assalomu alaykum! Bu SAT matematikasining 1.9-darsi: kvadrat ildiz va radikallar.",
    "Bu dars Amerika maktab darsliklari usulida tuzilgan: avval nima uchun kerakligini ko'ramiz, keyin qoidani o'zimiz kashf qilamiz, isbotlaymiz va ko'p misol yechamiz.",
    "Hech qanday qoida «shunchaki bor» deb aytilmaydi. Har biri qayerdan kelgani ko'rsatiladi.",
],
    T(CX, 300, "DARS 1.9  ·  TO'LIQ DARSLIK", 40, YEL, "c", bold=True),
    T(CX, 390, "Kvadrat ildiz va radikallar", 88, INK, "c", bold=True),
    Line(640, 540, 1280, 540, YEL, 4),
    T(CX, 590, r"$\sqrt{49}\qquad \sqrt{18}=3\sqrt{2}\qquad \sqrt{50}+\sqrt{8}\qquad \dfrac{6}{\sqrt{3}}\qquad \sqrt[3]{27}$", 50, CYA, "c"),
    T(CX, 740, "Har bir qoida — qayerdan kelgani va nima uchun ishlashi bilan", 38, MUT, "c"))
S.append(s)

# ===== 1. Objectives =====================================================================
s = Scene("Bu darsda nimani o'rganamiz")
goals = [
    "Kvadrat ildiz nima ekanini va u qayerdan kelganini tushuntirish",
    "Mukammal kvadratlarni bilish va ildizni baholash",
    r"Radikalni soddalashtirish:  $\sqrt{18}=3\sqrt{2}$",
    "Radikallarni qo'shish, ayirish, ko'paytirish va bo'lish",
    "Maxrajdagi ildizdan qutulish",
    "Ildizli tenglamalarni yechish va javobni tekshirish",
]
s.step([
    "Avval maqsadlarni aytib o'taylik. Dars oxirida siz oltita narsani qila olasiz.",
    "Birinchi: kvadrat ildiz nima ekanini va u qayerdan kelganini tushuntirish. Ikkinchi: mukammal kvadratlarni bilish va ildizni baholash.",
    "Uchinchi: radikalni soddalashtirish. To'rtinchi: radikallar ustida to'rt amal. Beshinchi: maxrajdagi ildizdan qutulish. Oltinchi: ildizli tenglamalarni yechish.",
], *[e for i, g in enumerate(goals) for e in (
    Dot(190, 232 + i * 95, 11, YEL), T(230, 205 + i * 95, g, 44, INK))])
s.step([
    "Oldindan quyidagilarni bilishingiz kerak: kvadratga oshirish, ko'paytirish jadvali va kasrlar bilan ishlash. Qolganini birga o'rganamiz.",
], Key(150, 800, 1620, 110, "OLDINDAN BILISH KERAK", CYA),
    T(CX, 835, "Kvadratga oshirish   ·   Ko'paytirish jadvali   ·   Kasrlar", 44, INK, "c"))
S.append(s)

# ===== 2. Vocabulary =====================================================================
s = Scene("Atamalar: ildiz belgisining qismlari")
s.step([
    "Dars boshida atamalarni aniqlab olaylik, chunki SAT savollari inglizcha beriladi.",
    "Mana bu belgi — ildiz belgisi, inglizchasi radical sign. Uning ostidagi son radikand, inglizchasi radicand.",
], T(CX, 190, r"$\sqrt{\,\mathbf{49}\,}\ =\ 7$", 150, INK, "c"),
    Arrow(520, 430, 740, 330, CYA), T(380, 440, "ildiz belgisi", 40, CYA),
    T(380, 490, "(radical sign)", 32, MUT),
    Arrow(1200, 430, 1010, 330, YEL), T(1160, 440, "radikand", 40, YEL),
    T(1160, 490, "(radicand): ildiz ostidagi son", 32, MUT),
    Arrow(1440, 330, 1170, 330, GRN), T(1450, 290, "natija — ildiz", 40, GRN))
s.step([
    "Natija ildiz yoki kvadrat ildiz deyiladi. Kvadrati radikandga teng bo'lgan son — mana shu.",
    "Yana uchta atama bor. Mukammal kvadrat — butun sonning kvadrati: 1, 4, 9, 16, 25 va hokazo. Soddalashtirilgan radikal — ostida kvadrat ko'paytuvchi qolmagan radikal. O'xshash radikallar — radikandi bir xil radikallar.",
], Key(150, 590, 1620, 270, "ATAMALAR", YEL),
    T(200, 620, "Mukammal kvadrat (perfect square):  1, 4, 9, 16, 25, ...", 40, INK),
    T(200, 695, r"Soddalashtirilgan radikal (simplest form):  $3\sqrt{2}$,  lekin  $\sqrt{18}$  emas", 40, INK),
    T(200, 770, r"O'xshash radikallar (like radicals):  $5\sqrt{2}$  va  $2\sqrt{2}$", 40, INK))
s.step([
    "Belgining tarixi qiziq. U lotincha «radix» — «ildiz» so'zining r harfidan kelib chiqqan. Shuning uchun inglizchada ildiz uchun radical so'zi ishlatiladi.",
], T(CX, 890, "radix (lotincha «ildiz»)  →  r  →  √   ·   «radikal» so'zi ham shundan", 36, MUT, "c"))
S.append(s)

# ===== 3. Hook ===========================================================================
s = Scene("Boshlashdan oldin savol")
s.step([
    "Boshlashdan oldin bitta savol. Ildiz 9 plyus ildiz 16. Bu ildiz 25 ga tengmi?",
    "Ko'p o'quvchilar «ha» deydi, chunki 9 plyus 16 — 25. O'zingiz o'ylab ko'ring. Dars o'rtasida bu savolga qaytamiz va nima uchun javob «yo'q» ekanini isbotlaymiz.",
], T(CX, 380, r"$\sqrt{9}+\sqrt{16}\ =\ \sqrt{25}\ \ ?$", 110, INK, "c"),
    T(CX, 620, "To'g'rimi yoki noto'g'rimi?", 44, YEL, "c"))
S.append(s)

# ======================================================================================
card(1, "Kvadrat ildiz nima?", "ta'rif, geometriya va mukammal kvadratlar",
     "Birinchi bo'lim. Kvadrat ildiz nima va u qayerdan kelgan.")

# ===== 4. Why 'square' ===================================================================
s = Scene("Nega «kvadrat» deymiz?")
s.step([
    "Avval oddiy savol: nima uchun uchning ikkinchi darajasini «uch kvadrat» deymiz?",
    "Tomoni 3 bo'lgan kvadrat chizaylik. Ichida 3 ta qator bor, har bir qatorda 3 ta katak.",
], Grid(300, 260, 3, 160), T(540, 770, "tomoni = 3", 40, CYA, "c"))
s.step([
    "Jami 9 ta katak. Demak, kvadratning yuzi 9 ga teng. Uch kvadrat — bu tomoni 3 bo'lgan kvadratning yuzi.",
    "«Kvadrat» so'zi shu yerdan kelgan. Daraja belgisi 2 — «ikki o'lchov» degani: uzunlik karra uzunlik.",
], T(1000, 360, r"$3 \times 3 = 9$", 80, INK), T(1000, 500, r"$3^2 = 9$", 80, YEL),
    T(1000, 650, "yuzi = 9 ta katak", 44, CYA))
s.clear()
xs = [140, 310, 540, 850, 1240]
for n, x in zip(range(1, 6), xs):
    s.board.append(Grid(x, 620 - n * 60, n, 60))
    s.board.append(T(x + n * 30, 660, rf"${n}^2={n*n}$", 44, YEL, "c"))
s.step([
    "Tomonlari 1, 2, 3, 4 va 5 bo'lgan kvadratlarni chizsak, yuzalar 1, 4, 9, 16 va 25 chiqadi.",
    "Bunday sonlar mukammal kvadratlar deyiladi: ular butun sonning kvadrati.",
], T(CX, 780, "Mukammal kvadratlar:  1,  4,  9,  16,  25, ...", 46, INK, "c"))
S.append(s)

# ===== 5. Root = reverse question ========================================================
s = Scene("Kvadrat ildiz — teskari savol")
s.step([
    "Endi savolni teskari qo'yamiz. Kvadratning yuzi 49 ga teng. Uning tomoni necha?",
    "Qaysi sonni o'ziga ko'paytirsak 49 chiqadi? 7! Chunki 7 karra 7 — 49.",
], Rect(220, 230, 420, 420, (40, 70, 90), CYA, 6), T(430, 400, "yuzi = 49", 46, INK, "c"),
    T(430, 670, "tomoni = ?", 44, PNK, "c"))
s.board.pop()
s.step([
    "Mana shu teskari savolning nomi — kvadrat ildiz. Ildiz 49 teng 7, chunki 7 ning kvadrati 49.",
    "Ildiz belgisi kvadratga oshirishni orqaga qaytaradi.",
], T(430, 670, "tomoni = 7", 44, GRN, "c"),
    T(820, 300, r"$\sqrt{49} = 7$", 90, YEL), T(820, 440, r"chunki  $7^2 = 49$", 56, INK),
    T(820, 560, r"kvadrat  $\longleftrightarrow$  ildiz", 46, CYA))
s.step([
    "Bu xuddi qo'shish va ayirish juftligi kabi. Qo'shish — ayirish bilan bekor bo'ladi. Kvadratga oshirish — ildiz bilan bekor bo'ladi.",
    "7 ni kvadratga oshirsak 49. 49 ning ildizini olsak yana 7. Boshlang'ich songa qaytdik.",
], T(CX, 770, r"$7\ \rightarrow\ 7^2=49\ \rightarrow\ \sqrt{49}=7$", 66, CYA, "c"))
s.clear()
s.step([
    "Umumiy ta'rif: a ning ildizi b ga teng, agar b ning kvadrati a bo'lsa va b manfiy bo'lmasa.",
    "Bu ta'rifni eslab qoling. Keyingi barcha qoidalar aynan shundan kelib chiqadi.",
], Key(260, 300, 1400, 260, "TA'RIF", YEL),
    T(CX, 360, r"$\sqrt{a} = b\quad\Longleftrightarrow\quad b^2 = a\ \ \mathrm{va}\ \ b \geq 0$", 66, INK, "c"),
    T(CX, 470, "ildiz — kvadrati radikandga teng bo'lgan manfiy bo'lmagan son", 38, MUT, "c"))
S.append(s)

# ===== 6. Perfect squares, where from ====================================================
s = Scene("Mukammal kvadratlar qayerdan keladi?")
cell, ox, oy = 90, 200, 200
els = [Rect(ox, oy, 4 * cell, 4 * cell, (40, 70, 90), None), Grid(ox, oy, 5, cell, CYA, None)]
s.step([
    "Mukammal kvadratlar qanday qonun bilan o'sadi? Tomoni 4 bo'lgan kvadrat — 16 katak. Buni ko'ramiz.",
], Rect(ox, oy, 4 * cell, 4 * cell, (40, 70, 90)), Grid(ox, oy, 4, cell), T(ox + 2 * cell, oy + 4 * cell + 20, r"$4^2=16$", 46, CYA, "c"))
Lcells = [Rect(ox + 4 * cell, oy + r * cell, cell, cell, (120, 100, 40)) for r in range(5)] + \
         [Rect(ox + c * cell, oy + 4 * cell, cell, cell, (120, 100, 40)) for c in range(4)]
s.step([
    "Endi uni tomoni 5 bo'lgan kvadratgacha kattalashtiramiz. Bir qator o'ngga va bir qator pastga qo'shamiz. Bu «burchak» shaklini beradi.",
    "Burchakda 5 plyus 4 — 9 ta katak bor. Demak 5 kvadrat — 16 plyus 9 — 25.",
], *Lcells, Grid(ox, oy, 5, cell, YEL, None),
    T(ox + 2.5 * cell, oy + 5 * cell + 20, r"$5^2=25$", 46, YEL, "c"))
s.step([
    "Umumiy qonun: n kvadratdan n plyus 1 kvadratga o'tish uchun 2n plyus 1 ta katak qo'shiladi. Qo'shiluvchilar — toq sonlar: 3, 5, 7, 9...",
    "Isbot: n plyus 1 ning kvadrati — n kvadrat plyus 2n plyus 1. Shuning uchun kvadratlar orasidagi farq doim toq son.",
], T(1000, 230, r"$1,\ 4,\ 9,\ 16,\ 25,\ 36,\ 49$", 60, INK),
    T(1000, 330, r"$+3\quad +5\quad +7\quad +9\quad +11\quad +13$", 50, YEL),
    T(1000, 470, r"$(n+1)^2 = n^2 + 2n + 1$", 62, CYA),
    T(1000, 570, "farq  =  2n + 1  — doim toq son", 46, GRN))
s.clear()
items = []
for i in range(1, 16):
    r, c = divmod(i - 1, 5)
    items.append(T(260 + c * 340, 230 + r * 190, rf"$\sqrt{{{i*i}}} = {i}$", 54, YEL if i <= 10 else CYA, "c"))
s.step([
    "Ildizi butun son chiqadigan sonlarni yoddan bilish kerak.",
    "1, 4, 9, 16, 25, 36, 49, 64, 81, 100. Ulardan keyin 121, 144, 169, 196 va 225 keladi.",
    "SAT da bu sonlarni darhol tanish sizga ko'p vaqt tejaydi.",
], *items)
S.append(s)

# ===== 7. Nonnegative ====================================================================
s = Scene("Nega ildiz faqat musbat?")
s.step(["Lekin bir muammo bor. Minus 7 ning kvadrati ham 49 ga teng. Unda ildiz 49 nechta?"],
       T(300, 220, r"$7^2 = 49$", 64, INK), T(800, 220, r"$(-7)^2 = 49$", 64, PNK), T(1350, 230, "ildiz 49 = ?", 52, YEL))
s.step([
    "Ikki sabab bor. Birinchidan, kvadratning tomoni manfiy bo'lolmaydi.",
    "Ikkinchidan, belgi bitta aniq son berishi kerak. Aks holda ildiz 49 plyus 1 ham ikkita javobga ega bo'lardi.",
    "Shuning uchun kelishuv bo'yicha ildiz belgisi doim manfiy bo'lmagan javobni beradi.",
], T(300, 380, "1)  Tomon uzunligi manfiy bo'lmaydi.", 46, INK),
    T(300, 460, "2)  Belgi bitta aniq son berishi kerak.", 46, INK),
    T(300, 560, r"$\Rightarrow\quad \sqrt{49} = 7$   (faqat bitta javob)", 54, GRN))
s.step([
    "Lekin «x kvadrat teng 49» tenglamasi — boshqa savol. U so'raydi: qaysi sonlarning kvadrati 49?",
    "Bunday sonlar ikkita: 7 va minus 7. Bu farqni SAT tez-tez tekshiradi.",
], Key(260, 700, 1400, 140, "FARQ", CYA),
    T(CX, 735, r"$x^2 = 49\ \Rightarrow\ x = 7\ \ \mathrm{yoki}\ \ x = -7$   ·   $\sqrt{49} = 7$", 48, CYA, "c"))
S.append(s)

# ===== 8. sqrt 2 =========================================================================
s = Scene("Mukammal kvadrat bo'lmasa-chi? Ildiz 2 qayerdan keladi?")
gx, gy, gc = 220, 220, 220
s.step([
    "Agar son mukammal kvadrat bo'lmasa-chi? Eng mashhur misol — ildiz 2. U qayerdan keladi?",
    "Katakli qog'ozda tomoni 2 bo'lgan kvadratni olamiz. Uning yuzi 4.",
], Grid(gx, gy, 2, gc), T(gx + gc, gy + 2 * gc + 20, "yuzi = 4", 40, CYA, "c"))
mid = [(gx + gc, gy), (gx + 2 * gc, gy + gc), (gx + gc, gy + 2 * gc), (gx, gy + gc)]
s.step([
    "Endi tomonlarining o'rtalarini tutashtiramiz. Ichida qiyshiq kvadrat hosil bo'ladi.",
    "Tashqarida to'rtta kichik uchburchak qoldi. Har biri — katakning yarmi. Jami ikki katak.",
    "Demak, qiyshiq kvadratning yuzi 4 minus 2, ya'ni 2 ga teng.",
], Poly(mid, PNK, 7, fill=(110, 60, 80)), *[Dot(px, py, 9, YEL) for px, py in mid],
    T(gx + gc, gy + gc - 30, "yuzi = 2", 44, INK, "c"))
s.step([
    "Yuzi 2 bo'lgan kvadratning tomoni qancha? Ta'rif bo'yicha — ildiz 2. Bu geometriyadan chiqqan son!",
    "Bu son butun emas: 1 kvadrat — 1, 2 kvadrat — 4, demak ildiz 2 — 1 bilan 2 orasida.",
], T(1000, 250, r"yuzi $= 2$", 60, INK), T(1000, 350, r"tomoni $= \sqrt{2}$", 70, YEL),
    T(1000, 480, r"$1^2 = 1 < 2 < 4 = 2^2$", 52, CYA), T(1000, 570, r"$\Rightarrow\ 1 < \sqrt{2} < 2$", 52, CYA))
s.clear()
s.step([
    "Aniqroq topamiz. 1.4 kvadrat — 1.96, 2 dan kichik. 1.5 kvadrat — 2.25, 2 dan katta. Demak, ildiz 2 — 1.4 bilan 1.5 orasida.",
    "1.41 kvadrat — 1.9881. 1.42 kvadrat — 2.0164. Demak, 1.41 bilan 1.42 orasida.",
    "1.414 kvadrat — 1.999396. 1.415 kvadrat — 2.002225. Har safar bitta raqam aniqlanadi, lekin jarayon tugamaydi.",
], T(200, 190, r"$1.4^2 = 1.96\ <\ 2\ <\ 2.25 = 1.5^2$", 56, INK),
    T(200, 300, r"$1.41^2 = 1.9881\ <\ 2\ <\ 2.0164 = 1.42^2$", 56, CYA),
    T(200, 410, r"$1.414^2 = 1.999396\ <\ 2\ <\ 2.002225 = 1.415^2$", 56, YEL))
s.step([
    "Verguldan keyingi raqamlar cheksiz davom etadi va hech qachon takrorlanmaydi. Bunday sonlar irratsional deyiladi.",
    "Shuning uchun aniq javobni faqat ildiz belgisi bilan yozish mumkin: ildiz 2. Taxminiy qiymat — 1.414.",
], Key(260, 590, 1400, 230, "ESLAB QOLING", GRN),
    T(CX, 640, r"$\sqrt{2} = 1.41421356\ldots$  (cheksiz, takrorlanmaydi)", 52, INK, "c"),
    T(CX, 730, r"Aniq qiymat — $\sqrt{2}$;  taxminiy qiymat — $1.414$", 44, GRN, "c"))
S.append(s)

# ===== 9. Estimation =====================================================================
s = Scene("Ildizni baholash")
x0, unit = 260, 460
def X(v):
    return x0 + (v - 6) * unit
nl = [Line(X(6) - 40, 520, X(9) + 40, 520, INK, 5)]
for v in (6, 7, 8, 9):
    nl += [Line(X(v), 495, X(v), 545, INK, 5), T(X(v), 565, str(v), 46, INK, "c")]
s.step([
    "Ildizni tez baholash SAT da juda kerak. Masalan, ildiz 50 qayerda turadi?",
    "50 soni 49 dan katta, lekin 64 dan kichik.",
], *nl, T(CX, 200, r"$49 < 50 < 64$", 70, INK, "c"))
s.step([
    "Demak, ildiz 50 ham ildiz 49 bilan ildiz 64 orasida. Ya'ni 7 bilan 8 orasida.",
    "50 soni 49 ga juda yaqin, shuning uchun ildiz 50 ham 7 ga yaqin. Aslida u taxminan 7.07.",
], T(CX, 300, r"$\sqrt{49} < \sqrt{50} < \sqrt{64}\quad\Rightarrow\quad 7 < \sqrt{50} < 8$", 54, YEL, "c"),
    Arrow(X(7.07), 430, X(7.07), 505, PNK), T(X(7.07) + 20, 380, r"$\sqrt{50}\approx 7.07$", 44, PNK))
s.clear()
s.step([
    "Yana bir misol: ildiz 30. 25 va 36 orasida. 25 ning ildizi 5, 36 ning ildizi 6. Demak, ildiz 30 — 5 bilan 6 orasida.",
    "30 soni 25 ga 5 ta yaqin, 36 ga esa 6 ta yaqin. Biroz 25 ga yaqinroq. Taxmin: 5.5. Aslida 5.477.",
], T(200, 220, r"$25 < 30 < 36\ \Rightarrow\ 5 < \sqrt{30} < 6$", 60, INK),
    T(200, 340, r"$30 - 25 = 5,\quad 36 - 30 = 6\ \Rightarrow\ \sqrt{30}\approx 5.5$", 54, CYA),
    T(200, 460, r"$\sqrt{30} = 5.477\ldots$  ✓", 54, GRN))
s.step([
    "Usul: ikkita eng yaqin mukammal kvadratni toping, ildizlarini oling, so'ng son qaysi biriga yaqinligiga qarab baholang.",
], Key(260, 640, 1400, 150, "USUL", YEL),
    T(CX, 685, "Ikki yaqin mukammal kvadrat  →  ularning ildizlari  →  qaysi biriga yaqin?", 34, INK, "c"))
S.append(s)

# ======================================================================================
card(2, "Ko'paytma qoidasi va soddalashtirish", "asosiy qoida, isboti va radikalni soddalashtirish",
     "Ikkinchi bo'lim. Eng muhim qoida: ko'paytmaning ildizi.")

# ===== 10. Product rule ==================================================================
s = Scene("Asosiy qoida qayerdan keladi?")
s.step([
    "Kichik bir tajriba qilamiz. Ildiz ostida 4 karra 9 — bu ildiz 36, ya'ni 6.",
    "Endi alohida hisoblaymiz: ildiz 4 karra ildiz 9 — bu 2 karra 3, yana 6. Natijalar bir xil!",
], T(200, 190, r"$\sqrt{4\cdot 9} = \sqrt{36} = 6$", 58, INK),
    T(1000, 190, r"$\sqrt{4}\cdot\sqrt{9} = 2\cdot 3 = 6$", 58, INK))
s.step([
    "Yana bir marta: ildiz 4 karra 25 — ildiz 100 — 10. Ildiz 4 karra ildiz 25 — 2 karra 5 — 10. Yana bir xil!",
    "Bu tasodif emas. Hozir isbotlaymiz.",
], T(200, 300, r"$\sqrt{4\cdot 25} = \sqrt{100} = 10$", 58, CYA),
    T(1000, 300, r"$\sqrt{4}\cdot\sqrt{25} = 2\cdot 5 = 10$", 58, CYA))
s.step([
    "Ildiz a karra ildiz b ni kvadratga oshiramiz. Ko'paytuvchilarning o'rnini almashtirsak, ildiz a ning kvadrati karra ildiz b ning kvadrati chiqadi.",
    "Ta'rif bo'yicha ildiz a ning kvadrati — a, ildiz b ning kvadrati — b. Natija: a karra b.",
], T(200, 430, r"$(\sqrt{a}\cdot\sqrt{b})^2 = \sqrt{a}\cdot\sqrt{b}\cdot\sqrt{a}\cdot\sqrt{b}$", 54, CYA),
    T(200, 520, r"$= (\sqrt{a})^2\cdot(\sqrt{b})^2 = a\cdot b$", 54, CYA))
s.step([
    "Demak, ildiz a karra ildiz b — kvadrati ab bo'lgan musbat son. Ta'rif bo'yicha bu ildiz ab ning o'zi!",
    "Xulosa: ko'paytmaning ildizi ildizlar ko'paytmasiga teng. Bu darsning eng muhim qoidasi.",
], Key(380, 650, 1160, 200, "QOIDA 1 · KO'PAYTMA", YEL),
    T(CX, 705, r"$\sqrt{a\cdot b} = \sqrt{a}\cdot\sqrt{b}\qquad (a,\,b\geq 0)$", 64, YEL, "c"))
s.clear()
s.step([
    "Bo'lish uchun ham xuddi shunday qoida bor. Isboti ayni shu: kasrni kvadratga oshirib, ta'rifga qaraymiz.",
    "Ildiz a bo'lingan ildiz b ning kvadrati — a bo'lingan b. Demak, bu a bo'lingan b ning ildizi.",
], T(200, 190, r"$\left(\dfrac{\sqrt{a}}{\sqrt{b}}\right)^2 = \dfrac{(\sqrt{a})^2}{(\sqrt{b})^2} = \dfrac{a}{b}$", 64, CYA),
    Key(380, 460, 1160, 200, "QOIDA 2 · BO'LINMA", YEL),
    T(CX, 515, r"$\sqrt{\dfrac{a}{b}} = \dfrac{\sqrt{a}}{\sqrt{b}}\qquad (a\geq 0,\ b > 0)$", 64, YEL, "c"))
s.step([
    "Misol: ildiz 9 bo'lingan 16. Surat va maxrajning ildizi: 3 bo'lingan 4. Tekshiruv: 3/4 ning kvadrati — 9/16.",
], T(200, 730, r"$\sqrt{\dfrac{9}{16}} = \dfrac{3}{4}$      tekshiruv:  $\left(\dfrac{3}{4}\right)^2 = \dfrac{9}{16}$ ✓", 56, GRN))
S.append(s)

# ===== 11. Simplifying ===================================================================
s = Scene("Soddalashtirish: kvadratni tashqariga chiqaramiz")
s.step([
    "Endi qoidani ishlatamiz. Ildiz 18 ni soddalashtiraylik.",
    "18 ni «mukammal kvadrat karra boshqa son» qilib yozamiz: 9 karra 2.",
], T(300, 220, r"$\sqrt{18} = \sqrt{9\cdot 2}$", 76, INK))
s.step([
    "Qoida bo'yicha ajratamiz: ildiz 9 karra ildiz 2.",
    "Ildiz 9 — bu 3. Javob: uch ildiz ikki. 3 ildiz belgisidan tashqariga chiqdi.",
], T(300, 380, r"$= \sqrt{9}\cdot\sqrt{2} = 3\sqrt{2}$", 76, YEL))
s.step([
    "Har doim tekshiring: uch ildiz ikkini kvadratga oshiramiz. 3 ning kvadrati 9, ildiz 2 ning kvadrati 2. 9 karra 2 — 18. To'g'ri!",
], T(300, 600, r"Tekshiruv:  $(3\sqrt{2})^2 = 9\cdot 2 = 18$  ✓", 58, GRN))
s.clear()
s.step([
    "Hamma radikal uchun ish tartibi bir xil. To'rt qadam.",
    "Birinchi: radikandning eng katta mukammal kvadrat bo'luvchisini toping. Ikkinchi: radikandni «kvadrat karra qolgan son» ko'rinishida yozing.",
    "Uchinchi: qoida bilan ajrating va kvadratning ildizini tashqariga chiqaring. To'rtinchi: kvadratga oshirib tekshiring.",
], Key(180, 250, 1560, 520, "ALGORITM", YEL),
    T(260, 300, "1)  Eng katta mukammal kvadrat bo'luvchini toping", 46, INK),
    T(260, 410, "2)  Radikandni yozing:  kvadrat  ×  qolgan son", 46, INK),
    T(260, 520, "3)  Ajrating va kvadratning ildizini chiqaring", 46, INK),
    T(260, 630, "4)  Kvadratga oshirib tekshiring", 46, INK))
s.clear()
s.step([
    "Qiyinroq misol: ildiz 200. 200 ni nimaga bo'lish mumkin? 100 ga! 200 — 100 karra 2. Ildiz 100 — 10. Javob: o'n ildiz ikki.",
    "Ildiz 45. 45 — 9 karra 5. Ildiz 9 — 3. Javob: uch ildiz besh.",
], T(150, 190, r"$\sqrt{200} = \sqrt{100\cdot 2} = 10\sqrt{2}$", 62, CYA),
    T(150, 330, r"$\sqrt{45} = \sqrt{9\cdot 5} = 3\sqrt{5}$", 62, YEL))
s.step([
    "Ildiz 12 — 4 karra 3, demak ikki ildiz uch. Ildiz 32 — 16 karra 2, demak to'rt ildiz ikki. Ildiz 7 — mukammal kvadrat bo'luvchisi yo'q, shuning uchun u allaqachon sodda.",
], T(150, 470, r"$\sqrt{12} = 2\sqrt{3},\qquad \sqrt{32} = 4\sqrt{2},\qquad \sqrt{7}\ \mathrm{allaqachon\ sodda}$", 54, INK))
s.step([
    "Agar eng katta kvadratni topa olmasangiz, bemalol kichigini oling va davom eting. Ildiz 72 — 4 karra 18, ikki ildiz 18. Lekin 18 hali ham 9 ni o'z ichiga oladi. Ildiz 18 — 3 ildiz 2. Demak, 2 karra 3 ildiz 2 — 6 ildiz 2.",
    "Natija bir xil, faqat yo'li uzunroq.",
], T(150, 590, r"$\sqrt{72} = \sqrt{4\cdot 18} = 2\sqrt{18} = 2\cdot 3\sqrt{2} = 6\sqrt{2}$", 54, CYA))
s.clear()
tx, ty = 1300, 180
tree = [
    T(tx, ty, "72", 50, INK, "c"),
    Line(tx - 20, ty + 65, tx - 160, ty + 140, MUT, 4), Line(tx + 20, ty + 65, tx + 160, ty + 140, MUT, 4),
    T(tx - 180, ty + 145, "8", 50, INK, "c"), T(tx + 180, ty + 145, "9", 50, INK, "c"),
    Line(tx - 195, ty + 210, tx - 270, ty + 285, MUT, 4), Line(tx - 165, ty + 210, tx - 90, ty + 285, MUT, 4),
    T(tx - 285, ty + 290, "2", 50, PNK, "c"), T(tx - 80, ty + 290, "4", 50, INK, "c"),
    Line(tx - 95, ty + 355, tx - 150, ty + 425, MUT, 4), Line(tx - 65, ty + 355, tx - 10, ty + 425, MUT, 4),
    T(tx - 160, ty + 430, "2", 50, PNK, "c"), T(tx, ty + 430, "2", 50, PNK, "c"),
    Line(tx + 165, ty + 210, tx + 110, ty + 285, MUT, 4), Line(tx + 195, ty + 210, tx + 250, ty + 285, MUT, 4),
    T(tx + 100, ty + 290, "3", 50, CYA, "c"), T(tx + 260, ty + 290, "3", 50, CYA, "c"),
]
s.step([
    "Ikkinchi usul — ko'paytuvchilar daraxti. 72 ni 8 karra 9 ga ajratamiz.",
    "8 — bu 2 karra 4, 4 esa 2 karra 2. 9 — bu 3 karra 3. Endi 72 ni faqat tub sonlar ko'paytmasi qilib yozdik.",
], T(120, 160, "Ildiz 72: ko'paytuvchilar daraxti", 42, CYA), *tree)
s.step([
    "Juftlarni qidiramiz. Har bir juft — bu kvadrat. 2 karra 2 — 4, uning ildizi 2. Shuning uchun har bir juftdan bitta son tashqariga chiqadi.",
    "Ikkilar jufti 2 bo'lib, uchlar jufti 3 bo'lib chiqadi. Jufti yo'q ikki ichida qoladi. 2 karra 3 — 6. Javob: olti ildiz ikki.",
], T(120, 540, r"$72 = (2\cdot 2)\cdot(3\cdot 3)\cdot 2$", 56, INK),
    T(120, 640, r"$\sqrt{72} = 2\cdot 3\cdot\sqrt{2} = 6\sqrt{2}$", 56, YEL),
    Box(100, 770, 1720, 110, GRN, 4, fill=PANEL),
    T(CX, 790, "Har bir juftdan bitta son tashqariga chiqadi, juftsizi ichida qoladi.", 42, GRN, "c"))
S.append(s)

# ===== 12. sqrt(x^2) =====================================================================
s = Scene("Ehtiyot bo'ling: ildiz va kvadrat juftligi")
s.step([
    "Bitta nozik joy. Ildiz ostida kvadrat bo'lsa, javob doim ham o'sha son emas. Minus 3 ni kvadratga oshiramiz: 9. Endi ildizini olamiz: 3.",
    "Boshlang'ich minus 3 ga qaytmadik, 3 ga keldik. Chunki ildiz belgisi manfiy bo'lmagan javob beradi.",
], T(200, 200, r"$\sqrt{(-3)^2} = \sqrt{9} = 3\ \neq\ -3$", 66, INK))
s.step([
    "Shuning uchun ildiz x kvadrat — bu x ning absolyut qiymati, ya'ni x ning nolgacha masofasi. Faqat x manfiy bo'lmaganda u x ga teng.",
], Key(300, 400, 1320, 180, "ESLAB QOLING", YEL),
    T(CX, 450, r"$\sqrt{x^2} = |x|$", 80, YEL, "c"))
s.step([
    "Masalan, x musbat bo'lsa, ildiz x kvadrat — x. SAT da ko'pincha «x musbat» deb beriladi, aynan shu xavfni yo'qotish uchun.",
], T(200, 680, r"$x\geq 0\ \Rightarrow\ \sqrt{x^2} = x$", 58, GRN))
S.append(s)

# ======================================================================================
card(3, "Radikallar ustida amallar", "qo'shish, ayirish, ko'paytirish, bo'lish",
     "Uchinchi bo'lim. Radikallar ustida to'rt amal.")

# ===== 13. Adding ========================================================================
s = Scene("Radikallarni qo'shish va ayirish")
s.step([
    "Algebrada 5x plyus 2x — 7x. Chunki x lar bir xil narsa: 5 ta olma plyus 2 ta olma — 7 ta olma.",
    "Bu taqsimot qonunidan keladi: 5x plyus 2x — qavs ichida 5 plyus 2, karra x.",
], T(250, 180, r"$5x + 2x = (5+2)\,x = 7x$", 70, INK))
s.step([
    "Radikallar ham xuddi shunday. Besh ildiz ikki plyus ikki ildiz ikki — yetti ildiz ikki.",
    "Bu yerda ildiz ikki — o'xshash had, xuddi x kabi. Shuning uchun taqsimot qonuni ishlaydi.",
], T(250, 320, r"$5\sqrt{2} + 2\sqrt{2} = (5+2)\sqrt{2} = 7\sqrt{2}$", 66, YEL))
s.step([
    "Lekin ildiz ikki plyus ildiz uchni bitta had qilib bo'lmaydi. Bu olma plyus nok kabi.",
], T(250, 460, r"$\sqrt{2} + \sqrt{3}$   — qo'shilmaydi (xuddi $x + y$ kabi)", 56, PNK))
s.step([
    "Qoida: ildiz osti bir xil bo'lsa, oldidagi sonlar qo'shiladi yoki ayriladi. Radikand o'zgarmaydi.",
], Key(420, 640, 1080, 170, "QOIDA 3 · QO'SHISH", YEL),
    T(CX, 685, r"$m\sqrt{a} \pm n\sqrt{a} = (m\pm n)\sqrt{a}$", 66, YEL, "c"))
s.clear()
s.step([
    "Ba'zan radikallar boshida har xil ko'rinadi, lekin soddalashtirgandan keyin bir xil bo'ladi. Ildiz 12 plyus ildiz 27.",
    "Avval soddalashtiramiz: ildiz 12 — 2 ildiz 3, ildiz 27 — 3 ildiz 3. Endi radikand bir xil: 2 plyus 3 — 5. Javob: besh ildiz uch.",
], T(150, 190, r"$\sqrt{12}+\sqrt{27} = 2\sqrt{3} + 3\sqrt{3} = 5\sqrt{3}$", 62, YEL))
s.step([
    "Uchta had bo'lsa ham shu usul. Ildiz 75 minus ildiz 48 plyus ildiz 12: besh ildiz uch minus to'rt ildiz uch plyus ikki ildiz uch.",
    "5 minus 4 plyus 2 — 3. Javob: uch ildiz uch.",
], T(150, 360, r"$\sqrt{75}-\sqrt{48}+\sqrt{12} = 5\sqrt{3}-4\sqrt{3}+2\sqrt{3} = 3\sqrt{3}$", 56, CYA))
s.step([
    "Eslatma: ildiz oldida son yozilmagan bo'lsa, u 1 ga teng. Ildiz 2 — bu 1 karra ildiz 2.",
], T(150, 560, r"$3\sqrt{2} + 5\sqrt{2} - \sqrt{2} = (3+5-1)\sqrt{2} = 7\sqrt{2}$", 56, GRN))
S.append(s)

# ===== 14. Hook answer ===================================================================
s = Scene("Boshidagi savolga javob")
s.step([
    "Endi darsning boshidagi savolga qaytamiz. Ildiz 9 plyus ildiz 16 — bu 3 plyus 4, ya'ni 7.",
    "Ildiz 25 esa 5 ga teng. 7 beshga teng emas! Demak, javob — yo'q.",
], T(200, 170, r"$\sqrt{9}+\sqrt{16} = 3 + 4 = 7$", 64, INK), T(200, 280, r"$\sqrt{25} = 5$", 64, INK),
    T(1150, 220, r"$7 \neq 5$", 90, PNK))
s.step([
    "Nima uchun? Yig'indini kvadratga oshiramiz. a va b dan tashqari yana bitta qo'shimcha had chiqadi: ikki ildiz a ildiz b.",
    "Bizning misolda: 9 plyus 24 plyus 16 — 49. Bu 7 ning kvadrati, 25 emas. O'sha qo'shimcha had hamma farqni beradi.",
], T(200, 430, r"$(\sqrt{a}+\sqrt{b})^2 = a + 2\sqrt{a}\sqrt{b} + b$", 58, CYA),
    T(200, 530, r"$(3+4)^2 = 9 + 24 + 16 = 49$", 58, CYA))
s.step(["Esda tuting: ildiz ko'paytmaga tarqaladi, lekin yig'indiga tarqalmaydi."],
       Key(470, 690, 980, 160, "XATO QOIDA", PNK),
       T(CX, 725, r"$\sqrt{a+b} \neq \sqrt{a}+\sqrt{b}$", 70, PNK, "c"))
S.append(s)

# ===== 15. SAT example ===================================================================
s = Scene("SAT uslubidagi savol")
ch = [("A", r"$\sqrt{58}$"), ("B", r"$7\sqrt{2}$"), ("C", r"$10\sqrt{2}$"), ("D", r"$\sqrt{400}$")]
els = [T(150, 150, r"Which expression is equivalent to  $\sqrt{50}+\sqrt{8}$ ?", 50, INK),
       T(150, 225, "(Qaysi ifoda unga teng kuchli?)", 36, MUT)]
for i, (l, v) in enumerate(ch):
    els.append(T(200 + i * 400, 300, f"{l})  {v}", 52, INK))
s.step(["Endi haqiqiy SAT savoli. Qaysi ifoda ildiz 50 plyus ildiz 8 ga teng kuchli?"], *els)
s.step([
    "Avval har birini soddalashtiramiz. 50 — bu 25 karra 2, demak besh ildiz ikki. 8 — bu 4 karra 2, demak ikki ildiz ikki.",
], T(150, 450, r"$\sqrt{50} = \sqrt{25\cdot 2} = 5\sqrt{2}$", 56, CYA),
    T(150, 550, r"$\sqrt{8} = \sqrt{4\cdot 2} = 2\sqrt{2}$", 56, CYA))
s.step([
    "Endi ildiz osti bir xil. Besh plyus ikki — yetti. Javob: B, yetti ildiz ikki.",
    "A variant — ildiz ostida qo'shish xatosi: 50 plyus 8 — 58. Aynan boshidagi tuzoq! C variant — 5 plyus 5 deb adashish. D — 50 karra 8 — 400.",
], T(150, 680, r"$5\sqrt{2} + 2\sqrt{2} = 7\sqrt{2}$   $\Rightarrow$   B", 60, YEL),
    Box(580, 285, 260, 95, GRN, 5), Line(200, 330, 380, 330, PNK, 5))
S.append(s)

# ===== 16. Multiplying ===================================================================
s = Scene("Radikallarni ko'paytirish")
s.step([
    "Ko'paytirishda asosiy qoidani teskari o'qiymiz: ildiz a karra ildiz b — ildiz ab.",
    "Ildiz 2 karra ildiz 18 — ildiz 36, ya'ni 6. Javob butun son chiqdi!",
], T(150, 170, r"$\sqrt{2}\cdot\sqrt{18} = \sqrt{36} = 6$", 62, INK))
s.step([
    "Ildiz ikki kvadrat — ta'rif bo'yicha 2. Har qanday ildizni o'ziga ko'paytirsak, radikand chiqadi.",
    "Ikki ildiz uchning kvadrati. Daraja ikkala ko'paytuvchiga tarqaladi: 2 ning kvadrati 4, ildiz 3 ning kvadrati 3. 4 karra 3 — 12.",
    "Ko'p o'quvchilar 6 deb xato qiladi: 2 ni kvadratga oshirishni unutadi.",
], T(150, 290, r"$(\sqrt{5})^2 = 5$", 58, GRN),
    T(150, 400, r"$(2\sqrt{3})^2 = 2^2\cdot(\sqrt{3})^2 = 4\cdot 3 = 12$", 58, CYA))
s.step([
    "Uch ildiz besh karra ikki ildiz o'n. Sonlar alohida, ildizlar alohida ko'paytiriladi.",
    "3 karra 2 — 6, ildiz 5 karra ildiz 10 — ildiz 50. Ildiz 50 — besh ildiz ikki. Natija: o'ttiz ildiz ikki.",
], T(150, 540, r"$(3\sqrt{5})(2\sqrt{10}) = 6\sqrt{50} = 6\cdot 5\sqrt{2} = 30\sqrt{2}$", 58, YEL))
s.step([
    "Yuqori daraja: qavslarni ochish. 3 plyus ildiz 2 karra 3 minus ildiz 2 — kvadratlar ayirmasi formulasi. 9 minus 2 — 7. Ildiz yo'qoldi!",
], T(150, 700, r"$(3+\sqrt{2})(3-\sqrt{2}) = 3^2 - (\sqrt{2})^2 = 9 - 2 = 7$", 58, GRN))
S.append(s)

# ===== 17. Dividing and rationalizing ====================================================
s = Scene("Bo'lish va maxrajdagi ildizdan qutulish")
s.step([
    "Bo'lishda ildiz ostida bo'lish ham mumkin. Ildiz 18 bo'lingan ildiz 2 — ildiz 18 bo'lingan 2, ya'ni ildiz 9 — 3.",
], T(150, 170, r"$\dfrac{\sqrt{18}}{\sqrt{2}} = \sqrt{\dfrac{18}{2}} = \sqrt{9} = 3$", 66, INK))
s.step([
    "Ba'zan ildiz maxrajda qoladi: 6 bo'lingan ildiz 3. Bu ko'rinish tugallanmagan hisoblanadi. Maxrajda ildiz bo'lmasligi kerak.",
], T(250, 400, r"$\dfrac{6}{\sqrt{3}}\ =\ ?$", 80, INK))
s.step([
    "Kasrni ildiz 3 bo'lingan ildiz 3 ga ko'paytiramiz. Bu kasr 1 ga teng, shuning uchun qiymat o'zgarmaydi.",
    "Maxrajda ildiz 3 ning kvadrati — 3 chiqadi. Ildiz yo'qoldi! 6 bo'lingan 3 — 2. Javob: ikki ildiz uch.",
], T(250, 600, r"$\dfrac{6}{\sqrt{3}}\cdot\dfrac{\sqrt{3}}{\sqrt{3}} = \dfrac{6\sqrt{3}}{3} = 2\sqrt{3}$", 70, CYA),
    T(1450, 420, r"$\dfrac{\sqrt{3}}{\sqrt{3}} = 1$", 54, MUT))
s.clear()
s.step([
    "Yana misol: 10 bo'lingan ildiz 5. Ildiz 5 bo'lingan ildiz 5 ga ko'paytiramiz: 10 ildiz 5 bo'lingan 5 — ikki ildiz besh.",
    "Tekshiruv: ikki ildiz besh taxminan 4.47, 10 bo'lingan 2.236 ham 4.47. To'g'ri.",
], T(150, 190, r"$\dfrac{10}{\sqrt{5}} = \dfrac{10\sqrt{5}}{5} = 2\sqrt{5}\approx 4.47$", 62, YEL))
s.step([
    "Maxrajda ikki had bo'lsa, qo'shma ifoda bilan ko'paytiramiz. 4 bo'lingan ildiz 5 minus 1. Maxrajning ishorasini almashtirib ko'paytiramiz.",
    "Maxraj: ildiz 5 minus 1 karra ildiz 5 plyus 1 — kvadratlar ayirmasi: 5 minus 1 — 4. 4 qisqaradi. Javob: ildiz 5 plyus 1.",
], T(150, 420, r"$\dfrac{4}{\sqrt{5}-1}\cdot\dfrac{\sqrt{5}+1}{\sqrt{5}+1} = \dfrac{4(\sqrt{5}+1)}{5-1} = \sqrt{5}+1$", 54, CYA))
s.step([
    "Nega bunday qilamiz? Birinchidan, ildizsiz maxrajli kasr bilan ishlash oson. Ikkinchidan, SAT javoblari shu ko'rinishda beriladi.",
], T(150, 640, r"Maqsad: maxrajda ildiz qolmasin", 48, GRN))
S.append(s)

# ======================================================================================
card(4, "Daraja, kub ildiz va tenglamalar", "1.8-dars bilan bog'lanish va ildizli tenglamalar",
     "To'rtinchi bo'lim. Ildiz va daraja orasidagi bog'liqlik, kub ildiz va tenglamalar.")

# ===== 18. Link to exponents =============================================================
s = Scene("1.8-dars bilan bog'lanish: ildiz — bu daraja")
s.step([
    "1.8-darsdagi darajaning darajasi qoidasini eslang: ko'rsatkichlar ko'paytiriladi.",
    "a ning ikkidan bir darajasini kvadratga oshirsak, ikkidan bir karra 2 — 1. Natija — a.",
], T(200, 180, r"$(a^{1/2})^2 = a^{\frac{1}{2}\cdot 2} = a^1 = a$", 66, INK))
s.step(["Demak, a ning ikkidan bir darajasi — kvadrati a bo'lgan son. Ta'rif bo'yicha bu ildiz a ning o'zi!"],
       T(200, 330, r"$\Rightarrow\quad a^{1/2} = \sqrt{a}$", 70, YEL))
s.step([
    "Xuddi shunday, uchdan bir daraja — bu kub ildiz. Umumiy qoida: kasr daraja — maxraj ildiz, surat daraja.",
    "Masalan, 8 ning uchdan ikki darajasi. Kub ildiz 8 — 2, uning kvadrati — 4. 4 ning yarim uchdan darajasi: ildiz 4 — 2, uning kubi — 8.",
], T(200, 490, r"$a^{1/3} = \sqrt[3]{a},\qquad a^{m/n} = (\sqrt[n]{a})^m$", 60, CYA),
    T(200, 610, r"$8^{2/3} = (\sqrt[3]{8})^2 = 2^2 = 4$", 58, CYA),
    T(200, 710, r"$4^{3/2} = (\sqrt{4})^3 = 2^3 = 8$", 58, CYA))
S.append(s)

# ===== 19. Cube roots ====================================================================
s = Scene("Kub ildiz")
s.step([
    "Kub ildiz so'raydi: qaysi sonni o'ziga uch marta ko'paytirsak shu son chiqadi? Kub ildiz 27 — 3, chunki 3 karra 3 karra 3 — 27.",
    "Geometriyada: hajmi 27 bo'lgan kubning qirrasi 3 ga teng.",
], T(200, 190, r"$\sqrt[3]{27} = 3$   chunki   $3\cdot 3\cdot 3 = 27$", 60, INK))
s.step([
    "Kub ildiz manfiy sondan ham olinadi. Kub ildiz minus 8 — minus 2, chunki minus 2 ning kubi minus 8.",
], T(200, 340, r"$\sqrt[3]{-8} = -2$   chunki   $(-2)^3 = -8$", 60, CYA))
s.step([
    "Lekin kvadrat ildiz manfiy sondan olinmaydi. Hech bir haqiqiy sonning kvadrati manfiy chiqmaydi.",
    "Musbat son kvadratda musbat, manfiy son ham kvadratda musbat. Shuning uchun ildiz minus 4 haqiqiy son emas.",
], T(200, 490, r"$\sqrt{-4}$  — haqiqiy son emas", 60, PNK),
    T(200, 590, r"($2^2 = 4,\ \ (-2)^2 = 4$ — hech biri $-4$ emas)", 44, MUT))
S.append(s)

# ===== 20. Equations =====================================================================
s = Scene("Ildizli tenglamalar")
s.step([
    "SAT da ildizli tenglamalar ham uchraydi. Ildiz ostida x plyus 3 teng 5.",
    "Ildizdan qutulish uchun ikkala tomonni kvadratga oshiramiz. Chunki kvadrat ildizni bekor qiladi.",
], T(150, 160, r"$\sqrt{x+3} = 5$", 62, INK), T(150, 270, r"$x + 3 = 25$", 62, CYA))
s.step(["x teng 25 minus 3, ya'ni 22. Tekshiramiz: 22 plyus 3 — 25, ildiz 25 — 5. To'g'ri!"],
       T(150, 380, r"$x = 22$     Tekshiruv: $\sqrt{25} = 5$ ✓", 62, YEL))
s.step([
    "Ikkinchi misol: 4 ildiz x teng 20. Avval ildizni yolg'iz qoldiramiz: ikkala tomonni 4 ga bo'lamiz, ildiz x — 5.",
    "Keyin kvadratga oshiramiz: x — 25. Javobni 5 deb yozish — eng ko'p uchraydigan xato. 5 bu x emas, ildiz x!",
], T(150, 540, r"$4\sqrt{x} = 20\ \Rightarrow\ \sqrt{x} = 5\ \Rightarrow\ x = 25$", 62, YEL),
    T(150, 650, r"Tuzoq:  $x = 5$  ✗", 52, PNK))
s.clear()
s.step([
    "Eng muhim narsa: ildizli tenglamada javobni doim tekshirish kerak. Chunki kvadratga oshirish soxta yechim keltirib chiqarishi mumkin.",
    "Misol: ildiz x plyus 2 teng x. Kvadratga oshiramiz: x plyus 2 teng x kvadrat.",
], T(150, 170, r"$\sqrt{x+2} = x$", 66, INK), T(150, 280, r"$x + 2 = x^2\ \Rightarrow\ x^2 - x - 2 = 0$", 58, CYA))
s.step([
    "Ko'paytuvchilarga ajratamiz: x minus 2 karra x plyus 1 teng nol. Ikkita nomzod: x teng 2 va x teng minus 1.",
    "Tekshiramiz. x teng 2: ildiz 4 — 2, to'g'ri. x teng minus 1: ildiz 1 — 1, lekin 1 minus 1 ga teng emas. Bu soxta yechim!",
], T(150, 400, r"$(x-2)(x+1) = 0\ \Rightarrow\ x = 2\ \ \mathrm{yoki}\ \ x = -1$", 58, CYA),
    T(150, 520, r"$x = 2:\ \ \sqrt{4} = 2$ ✓", 56, GRN),
    T(150, 620, r"$x = -1:\ \ \sqrt{1} = 1 \neq -1$ ✗", 56, PNK))
s.step([
    "Nega soxta yechim paydo bo'ldi? Minus 1 ning kvadrati ham, 1 ning kvadrati ham 1. Kvadratga oshirish ishorani «unutdi». Shuning uchun har doim asl tenglamaga qo'yib tekshiring.",
], Key(260, 760, 1400, 120, "QOIDA", YEL),
    T(CX, 795, "Ildizli tenglamada javobni asl tenglamaga qo'yib tekshiring", 44, YEL, "c"))
S.append(s)

# ===== 21. Application ===================================================================
s = Scene("Hayotdan misol")
s.step([
    "Endi bu bilimni hayotga qo'llaymiz. Yuzi 72 kvadrat metr bo'lgan kvadrat shaklidagi bog' bor. Uning tomoni qancha?",
    "Kvadratning yuzi — tomonning kvadrati. Demak, tomon — yuzning ildizi: ildiz 72.",
], T(150, 170, r"$S = a^2\ \Rightarrow\ a = \sqrt{72}$", 62, INK))
s.step([
    "Soddalashtiramiz: ildiz 72 — 6 ildiz 2. Taxminiy qiymat: 6 karra 1.414 — taxminan 8.49 metr.",
    "Aniq javob — 6 ildiz 2 metr, ishlatish uchun — 8.49 metr.",
], T(150, 300, r"$a = 6\sqrt{2}\ \mathrm{m}\ \approx\ 8.49\ \mathrm{m}$", 62, YEL))
s.step([
    "Yana bir misol: tomoni 5 bo'lgan kvadratning diagonali qancha? Pifagor teoremasi: diagonal kvadrat teng 5 kvadrat plyus 5 kvadrat — 50.",
    "Demak, diagonal — ildiz 50, ya'ni besh ildiz ikki, taxminan 7.07. Har qanday kvadratning diagonali — tomon karra ildiz 2.",
], T(150, 450, r"$d^2 = 5^2 + 5^2 = 50\ \Rightarrow\ d = \sqrt{50} = 5\sqrt{2}\approx 7.07$", 56, CYA),
    Key(300, 640, 1320, 150, "QIZIQARLI", GRN),
    T(CX, 680, r"Kvadratning diagonali  $=\ a\sqrt{2}$", 58, GRN, "c"))
S.append(s)

# ===== 22. SAT practice ==================================================================
s = Scene("SAT mashq: birga yechamiz")
s.step([
    "Endi SAT uslubidagi to'rtta masala. Birinchisi: 6 ildiz 2 karra 3 ildiz 8 ni hisoblang.",
    "Avval ildiz 8 ni soddalashtiramiz: ikki ildiz ikki. Keyin sonlar alohida ko'paytiriladi: 6 karra 3 karra 2 — 36, ildiz 2 karra ildiz 2 — 2. Javob: 72.",
], T(150, 170, r"1)  $6\sqrt{2}\cdot 3\sqrt{8}$", 56, INK),
    T(150, 270, r"$\sqrt{8} = 2\sqrt{2}\ \Rightarrow\ 6\cdot 3\cdot 2\cdot(\sqrt{2})^2 = 36\cdot 2 = 72$", 50, YEL))
assert 6 * R2 * 3 * sp.sqrt(8) == 72
s.step([
    "Ikkinchisi: ildiz 98 minus ildiz 8. Ildiz 98 — 7 ildiz 2, ildiz 8 — 2 ildiz 2. Javob: besh ildiz ikki.",
], T(150, 400, r"2)  $\sqrt{98}-\sqrt{8} = 7\sqrt{2} - 2\sqrt{2} = 5\sqrt{2}$", 52, YEL))
s.step([
    "Uchinchisi: ildiz ostida 5 bo'lingan 4. Surat va maxrajni ajratamiz: ildiz 5 bo'lingan ildiz 4 — ildiz 5 bo'lingan 2.",
], T(150, 520, r"3)  $\sqrt{\dfrac{5}{4}} = \dfrac{\sqrt{5}}{\sqrt{4}} = \dfrac{\sqrt{5}}{2}$", 52, YEL))
s.step([
    "To'rtinchisi: agar ildiz x plyus 1 teng 4 bo'lsa, x qancha? Kvadratga oshiramiz: x plyus 1 teng 16. x teng 15. Tekshiruv: ildiz 16 — 4.",
], T(150, 700, r"4)  $\sqrt{x+1} = 4\ \Rightarrow\ x + 1 = 16\ \Rightarrow\ x = 15$   ✓", 52, YEL))
assert sp.solve(sp.Eq(sp.sqrt(sp.Symbol("x") + 1), 4))[0] == 15
S.append(s)

# ===== 23. Mistakes ======================================================================
s = Scene("Eng ko'p uchraydigan xatolar")
bad = [
    (r"$\sqrt{9}+\sqrt{16}=\sqrt{25}$", "ildiz yig'indiga tarqalmaydi: javob 7"),
    (r"$\sqrt{12}$ — tugagan", r"ichida 4 qoldi: $2\sqrt{3}$"),
    (r"$\sqrt{49}=\pm 7$", r"belgi faqat 7; $\pm 7$ — $x^2=49$ ning javobi"),
    (r"$(2\sqrt{3})^2 = 6$", "2 ham kvadratga oshadi: 12"),
    (r"$\sqrt{x}=5\ \Rightarrow\ x=5$", "kvadratga oshiring: x = 25"),
    (r"$\sqrt{2}+\sqrt{3}=\sqrt{5}$", "o'xshash emas, qo'shilmaydi"),
]
s.step([
    "Endi eng ko'p uchraydigan oltita xatoni ko'rib chiqamiz. Ularni bilsangiz, SAT dagi tuzoqlardan qochasiz.",
    "Birinchi: ildizni yig'indiga tarqatish. Ikkinchi: kvadratni ichida qoldirish. Uchinchi: ildiz 49 uchun plyus-minus 7 deyish.",
    "To'rtinchi: ikki ildiz uchni kvadratga oshirganda 2 ni unutish. Beshinchi: ildiz x teng 5 dan x teng 5 deb yozish. Oltinchi: har xil ildizlarni qo'shish.",
], *[e for i, (a, b) in enumerate(bad) for e in (
    T(150, 190 + i * 125, a, 46, PNK), T(900, 195 + i * 125, "→  " + b, 40, GRN))])
S.append(s)

# ===== 24. Homework ======================================================================
s = Scene("Uyga vazifa")
hw = [r"$\sqrt{144}$", r"$\sqrt{75}$", r"$\sqrt{20}+\sqrt{45}$", r"$\sqrt{3}\cdot\sqrt{12}$",
      r"$\dfrac{8}{\sqrt{2}}$", r"$\sqrt{2x-1}=3$"]
s.step([
    "Uyga vazifa: oltita misol. Videoni to'xtating va o'zingiz yeching.",
], *[T(200 + (i % 2) * 800, 220 + (i // 2) * 170, f"{i+1})  {h}", 60, INK) for i, h in enumerate(hw)],
    T(CX, 800, "Videoni to'xtating va yeching", 46, YEL, "c"), pause=6.0)
s.clear()
ans = [
    r"$\sqrt{144} = 12$",
    r"$\sqrt{75} = \sqrt{25\cdot 3} = 5\sqrt{3}$",
    r"$\sqrt{20}+\sqrt{45} = 2\sqrt{5}+3\sqrt{5} = 5\sqrt{5}$",
    r"$\sqrt{3}\cdot\sqrt{12} = \sqrt{36} = 6$",
    r"$\dfrac{8}{\sqrt{2}}\cdot\dfrac{\sqrt{2}}{\sqrt{2}} = \dfrac{8\sqrt{2}}{2} = 4\sqrt{2}$",
    r"$2x - 1 = 9\ \Rightarrow\ x = 5$   (tekshiruv: $\sqrt{9}=3$ ✓)",
]
assert sp.sqrt(75) == 5 * R3
assert sp.sqrt(20) + sp.sqrt(45) == 5 * R5 and R3 * sp.sqrt(12) == 6 and sp.simplify(8 / R2 - 4 * R2) == 0
assert sp.solve(sp.Eq(sp.sqrt(2 * sp.Symbol("x") - 1), 3))[0] == 5
steps_txt = [
    "Birinchisi: 12, chunki 12 kvadrat — 144.",
    "Ikkinchisi: 75 — 25 karra 3, javob besh ildiz uch.",
    "Uchinchisi: ildiz 20 — ikki ildiz besh, ildiz 45 — uch ildiz besh. Javob: besh ildiz besh.",
    "To'rtinchisi: ildiz 3 karra ildiz 12 — ildiz 36 — 6.",
    "Beshinchisi: ildiz 2 ga ko'paytiramiz: 8 ildiz 2 bo'lingan 2 — to'rt ildiz ikki.",
    "Oltinchisi: kvadratga oshiramiz: 2x minus 1 teng 9, x teng 5. Tekshiruv: ildiz 9 — 3.",
]
for i, (a, t_) in enumerate(zip(ans, steps_txt)):
    s.step([t_], T(150, [160, 260, 360, 460, 560, 740][i], a, 50, YEL if i % 2 == 0 else CYA))
S.append(s)

# ===== 25. Summary =======================================================================
s = Scene("Xulosa")
rec = [
    (r"$\sqrt{a} = b \Leftrightarrow b^2 = a,\ b\geq 0$", "ta'rif: ildiz kvadratni bekor qiladi"),
    (r"$\sqrt{ab} = \sqrt{a}\sqrt{b},\ \ \sqrt{a/b}=\sqrt{a}/\sqrt{b}$", "kvadratni tashqariga chiqaring"),
    (r"$m\sqrt{a} + n\sqrt{a} = (m+n)\sqrt{a}$", "faqat bir xil ildizlar qo'shiladi"),
    (r"$\sqrt{a+b} \neq \sqrt{a}+\sqrt{b}$", "yig'indiga tarqalmaydi"),
    (r"$k/\sqrt{a} = k\sqrt{a}/a$", "maxrajdagi ildizdan qutuling"),
    (r"$a^{1/2} = \sqrt{a}$", "ildiz — bu daraja"),
    (r"$\sqrt{\ }$ tenglama", "javobni doim tekshiring"),
]
s.step([
    "Xulosa qilamiz. Ildiz — kvadratning teskarisi, va u doim manfiy bo'lmagan son.",
    "Ko'paytmaning ildizi ildizlar ko'paytmasiga teng. Shundan soddalashtirish keladi: kvadratni tashqariga chiqaramiz.",
    "Faqat ildiz osti bir xil radikallar qo'shiladi. Ildiz yig'indiga tarqalmaydi. Maxrajdagi ildizdan qutulamiz. Ildiz — bu ikkidan bir daraja.",
    "Ildizli tenglamada javobni doim asl tenglamaga qo'yib tekshiring. Videoni ko'rib chiqqaningiz uchun rahmat. Keyingi darsda ko'rishguncha! Omad!",
], *[e for i, (f, w) in enumerate(rec) for e in (
    T(130, 140 + i * 118, f, 42, YEL), T(1120, 160 + i * 118, w, 36, INK))])
S.append(s)

if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parents[2] / "site" / "public" / "videos" / "Dars-1.9-darslik.mp4"
    build(S, out)
