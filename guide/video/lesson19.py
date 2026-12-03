"""Lesson 1.9 video script (Uzbek): square roots and radicals, every rule derived."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from engine import (CYA, GRN, INK, MUT, PANEL, PNK, YEL, Arrow, Box, Circle, Grid, Line, Scene, T,
                    Underline, build)

S = []
CX = 960

# 1. Title ---------------------------------------------------------------------------------
s = Scene("")
s.step([
    "Assalomu alaykum! Bugun SAT matematikasining 1.9-darsini o'rganamiz: kvadrat ildiz va radikallar.",
    "Bu darsda qoidalarni yodlamaymiz. Har bir qoidani o'zimiz kashf qilamiz va nima uchun ishlashini tushunamiz.",
],
    T(CX, 330, "DARS 1.9", 40, YEL, "c", bold=True),
    T(CX, 410, "Kvadrat ildiz va radikallar", 86, INK, "c", bold=True),
    Line(660, 560, 1260, 560, YEL, 4),
    T(CX, 600, r"$\sqrt{49}\qquad \sqrt{18}=3\sqrt{2}\qquad \sqrt{50}+\sqrt{8}\qquad \sqrt[3]{27}$", 50, CYA, "c"),
    T(CX, 720, "Har bir qoida — qayerdan kelgani bilan", 38, MUT, "c"),
)
S.append(s)

# 2. Hook ---------------------------------------------------------------------------------
s = Scene("Boshlashdan oldin savol")
s.step([
    "Boshlashdan oldin bitta savol. Ildiz 9 plyus ildiz 16. Bu ildiz 25 ga tengmi?",
    "Ko'p o'quvchilar «ha» deydi. Hozircha o'zingiz o'ylab ko'ring. Darsning o'rtasida bu savolga albatta qaytamiz.",
],
    T(CX, 380, r"$\sqrt{9}+\sqrt{16}\ =\ \sqrt{25}\ \ ?$", 110, INK, "c"),
    T(CX, 620, "To'g'rimi yoki noto'g'rimi?", 44, YEL, "c"),
)
S.append(s)

# 3. Why "square" ---------------------------------------------------------------------------
s = Scene("Nega «kvadrat» deymiz?")
s.step([
    "Avval oddiy savol: nima uchun uchning ikkinchi darajasini «uch kvadrat» deymiz?",
    "Tomoni 3 bo'lgan kvadrat chizaylik. Ichida 3 ta qator bor, har bir qatorda 3 ta katak.",
], Grid(300, 260, 3, 160),
    T(300 + 240, 770, "tomoni = 3", 40, CYA, "c"),
)
s.step([
    "Jami 9 ta katak. Demak, kvadratning yuzi 9 ga teng.",
    "Uch kvadrat — bu tomoni 3 bo'lgan kvadratning yuzi. «Kvadrat» so'zi shu yerdan kelgan.",
],
    T(1000, 360, r"$3 \times 3 = 9$", 80, INK),
    T(1000, 500, r"$3^2 = 9$", 80, YEL),
    T(1000, 650, "yuzi = 9 ta katak", 44, CYA),
)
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

# 4. Root = reverse question -----------------------------------------------------------------
s = Scene("Kvadrat ildiz — teskari savol")
s.step([
    "Endi savolni teskari qo'yamiz. Kvadratning yuzi 49 ga teng. Uning tomoni necha?",
    "Qaysi sonni o'ziga ko'paytirsak 49 chiqadi? 7! Chunki 7 karra 7 — 49.",
], Box(220, 230, 420, 420, CYA, 6, fill=(40, 70, 90), r=4),
    T(430, 400, "yuzi = 49", 46, INK, "c"),
    T(430, 670, "tomoni = ?", 44, PNK, "c"),
)
s.board.pop()
s.step([
    "Mana shu teskari savolning nomi — kvadrat ildiz. Ildiz 49 teng 7, chunki 7 ning kvadrati 49.",
    "Ildiz belgisi kvadratga oshirishni orqaga qaytaradi.",
], T(430, 670, "tomoni = 7", 44, GRN, "c"),
    T(820, 300, r"$\sqrt{49} = 7$", 90, YEL),
    T(820, 440, r"chunki  $7^2 = 49$", 56, INK),
    T(820, 560, r"kvadrat  $\longleftrightarrow$  ildiz", 46, CYA),
)
s.step([
    "Umumiy ta'rif: a ning ildizi b ga teng, agar b ning kvadrati a bo'lsa va b manfiy bo'lmasa.",
    "Bu ta'rifni eslab qoling. Keyingi barcha qoidalar aynan shundan kelib chiqadi.",
], Box(720, 700, 1000, 170, YEL, 5, fill=PANEL),
    T(1220, 735, r"$\sqrt{a} = b\quad\Longleftrightarrow\quad b^2 = a\ \ \mathrm{va}\ \ b \geq 0$", 52, INK, "c"),
)
S.append(s)

# 5. Perfect squares table ------------------------------------------------------------------
s = Scene("Yoddan bilish kerak: mukammal kvadratlar")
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

# 6. Why only nonnegative -----------------------------------------------------------------------
s = Scene("Nega ildiz faqat musbat?")
s.step([
    "Lekin bir muammo bor. Minus 7 ning kvadrati ham 49 ga teng. Unda ildiz 49 nechta?",
], T(300, 220, r"$7^2 = 49$", 64, INK), T(800, 220, r"$(-7)^2 = 49$", 64, PNK),
    T(1350, 230, "ildiz 49 = ?", 52, YEL))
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
], Box(260, 680, 1400, 150, CYA, 4, fill=PANEL),
    T(CX, 715, r"$x^2 = 49\quad\Rightarrow\quad x = 7\ \ \mathrm{yoki}\ \ x = -7$", 54, CYA, "c"))
S.append(s)

# 7. Where is sqrt(50) -----------------------------------------------------------------------
s = Scene("Mukammal kvadrat bo'lmasa-chi?")
x0, unit = 260, 460  # 6 -> 260, 9 -> 1640
def X(v):
    return x0 + (v - 6) * unit
nl = [Line(X(6) - 40, 520, X(9) + 40, 520, INK, 5)]
for v in (6, 7, 8, 9):
    nl += [Line(X(v), 495, X(v), 545, INK, 5), T(X(v), 565, str(v), 46, INK, "c")]
s.step([
    "Agar son mukammal kvadrat bo'lmasa-chi? Masalan, ildiz 50.",
    "50 soni 49 dan katta, lekin 64 dan kichik.",
], *nl, T(CX, 200, r"$49 < 50 < 64$", 70, INK, "c"))
s.step([
    "Demak, ildiz 50 ham ildiz 49 bilan ildiz 64 orasida. Ya'ni 7 bilan 8 orasida.",
    "Aslida u taxminan 7 butun 100 dan 7. 49 ga juda yaqin bo'lgani uchun 7 ga yaqin.",
], T(CX, 300, r"$\sqrt{49} < \sqrt{50} < \sqrt{64}\quad\Rightarrow\quad 7 < \sqrt{50} < 8$", 54, YEL, "c"),
    Arrow(X(7.07), 430, X(7.07), 505, PNK), T(X(7.07) + 20, 380, r"$\sqrt{50}\approx 7.07$", 44, PNK))
s.step([
    "Bu son verguldan keyin cheksiz davom etadi va takrorlanmaydi. Shuning uchun aniq javobni ildiz belgisi bilan yozamiz.",
    "SAT esa aniq javobni «besh ildiz ikki» ko'rinishida so'raydi. Buni qanday topishni hozir o'rganamiz.",
], T(CX, 700, r"Aniq javob:  $\sqrt{50} = 5\sqrt{2}$   — qanday?", 54, GRN, "c"))
S.append(s)

# 8. Product rule derivation ------------------------------------------------------------------------
s = Scene("Asosiy qoida qayerdan keladi?")
s.step([
    "Kichik bir tajriba qilamiz. Ildiz ostida 4 karra 9 — bu ildiz 36, ya'ni 6.",
    "Endi alohida hisoblaymiz: ildiz 4 karra ildiz 9 — bu 2 karra 3, yana 6. Natijalar bir xil!",
], T(200, 190, r"$\sqrt{4\cdot 9} = \sqrt{36} = 6$", 58, INK),
    T(1000, 190, r"$\sqrt{4}\cdot\sqrt{9} = 2\cdot 3 = 6$", 58, INK))
s.step([
    "Bu tasodif emas. Isbotlaymiz. Ildiz a karra ildiz b ni kvadratga oshiramiz.",
    "Ko'paytuvchilarning o'rnini almashtirsak, ildiz a ning kvadrati karra ildiz b ning kvadrati chiqadi.",
    "Ta'rif bo'yicha ildiz a ning kvadrati — a, ildiz b ning kvadrati — b. Natija: a karra b.",
], T(200, 350, r"$(\sqrt{a}\cdot\sqrt{b})^2 = \sqrt{a}\cdot\sqrt{b}\cdot\sqrt{a}\cdot\sqrt{b}$", 54, CYA),
    T(200, 450, r"$= (\sqrt{a})^2\cdot(\sqrt{b})^2 = a\cdot b$", 54, CYA))
s.step([
    "Demak, ildiz a karra ildiz b — kvadrati ab bo'lgan musbat son. Ta'rif bo'yicha bu ildiz ab ning o'zi!",
    "Xulosa: ko'paytmaning ildizi ildizlar ko'paytmasiga teng. Bu darsning eng muhim qoidasi.",
], Box(470, 620, 980, 170, YEL, 5, fill=PANEL),
    T(CX, 655, r"$\sqrt{a\cdot b} = \sqrt{a}\cdot\sqrt{b}$", 72, YEL, "c"))
S.append(s)

# 9. Simplify sqrt 18 ------------------------------------------------------------------------------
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
    "Har doim tekshiring: uch ildiz ikkini kvadratga oshiramiz. 3 ning kvadrati 9, ildiz 2 ning kvadrati 2.",
    "9 karra 2 — 18. To'g'ri!",
], T(300, 600, r"Tekshiruv:  $(3\sqrt{2})^2 = 9\cdot 2 = 18$  ✓", 58, GRN))
S.append(s)

# 10. sqrt 72 two ways ---------------------------------------------------------------------------
s = Scene("Ildiz 72: ikki usul")
s.step([
    "Kattaroq son: ildiz 72. Birinchi usul — 72 ning eng katta kvadrat bo'luvchisini topamiz.",
    "Mukammal kvadratlarni tekshiramiz: 4, 9, 16, 25, 36. 72 ni 36 ga bo'lsak, 2 chiqadi. Demak 72 — 36 karra 2.",
    "Ildiz 36 — 6. Javob: olti ildiz ikki.",
], T(120, 160, "1-usul: eng katta kvadrat", 42, CYA),
    T(120, 240, r"$\sqrt{72} = \sqrt{36\cdot 2}$", 60, INK),
    T(120, 340, r"$= 6\sqrt{2}$", 60, YEL))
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
], T(1000, 120, "2-usul: ko'paytuvchilar daraxti", 42, CYA), *tree)
s.step([
    "Endi juftlarni qidiramiz. Har bir juft — bu kvadrat. Masalan, 2 karra 2 — 4, uning ildizi 2.",
    "Shuning uchun har bir juftdan bitta son ildizdan tashqariga chiqadi. Ikkilar jufti 2 bo'lib, uchlar jufti 3 bo'lib chiqadi.",
    "Jufti yo'q ikki ichida qoladi. 2 karra 3 — 6. Yana olti ildiz ikki! Ikkala usul bir xil javob beradi.",
], T(120, 540, r"$72 = (2\cdot 2)\cdot(3\cdot 3)\cdot 2$", 56, INK),
    T(120, 640, r"$\sqrt{72} = 2\cdot 3\cdot\sqrt{2} = 6\sqrt{2}$", 56, YEL),
    Box(100, 770, 1720, 110, GRN, 4, fill=PANEL),
    T(CX, 790, "Har bir juftdan bitta son tashqariga chiqadi, juftsizi ichida qoladi.", 42, GRN, "c"))
S.append(s)

# 11. Fractions ---------------------------------------------------------------------------------
s = Scene("Kasrning ildizi")
s.step([
    "Xuddi shu mantiq kasrlarga ham ishlaydi. Ildiz ostida 16 dan 9.",
    "Surat va maxrajning ildizini alohida olamiz: ildiz 9 — 3, ildiz 16 — 4. Javob: to'rtdan uch.",
], T(200, 170, r"$\sqrt{\frac{9}{16}} = \frac{\sqrt{9}}{\sqrt{16}} = \frac{3}{4}$", 80, YEL))
s.step([
    "Qayerdan keldi? Ta'rifdan: to'rtdan uchning kvadrati — 16 dan 9. Demak, javob to'g'ri.",
], T(1080, 230, r"Tekshiruv: $\left(\frac{3}{4}\right)^2 = \frac{9}{16}$ ✓", 50, GRN))
s.step([
    "O'nli kasr bo'lsa, avval oddiy kasrga aylantiramiz: 0.36 — bu 100 dan 36.",
    "Ildizi — 10 dan 6, ya'ni 0.6. 0.06 emas! Chunki 0.6 karra 0.6 — aynan 0.36.",
], T(200, 520, r"$\sqrt{0.36} = \sqrt{\frac{36}{100}} = \frac{6}{10} = 0.6$", 72, CYA))
S.append(s)

# 12. Adding ---------------------------------------------------------------------------------------
s = Scene("Radikallarni qo'shish")
s.step([
    "Endi qo'shish. Algebrada 5x plyus 2x — 7x. Chunki x lar bir xil narsa: 5 ta olma plyus 2 ta olma — 7 ta olma.",
], T(250, 180, r"$5x + 2x = 7x$", 70, INK))
s.step([
    "Radikallar ham xuddi shunday. Besh ildiz ikki plyus ikki ildiz ikki — yetti ildiz ikki.",
    "Bu yerda ildiz ikki — o'xshash had, xuddi x kabi.",
], T(250, 320, r"$5\sqrt{2} + 2\sqrt{2} = 7\sqrt{2}$", 70, YEL))
s.step([
    "Lekin ildiz ikki plyus ildiz uchni bitta had qilib bo'lmaydi. Bu olma plyus nok kabi.",
], T(250, 460, r"$\sqrt{2} + \sqrt{3}$   — qo'shilmaydi (xuddi $x + y$ kabi)", 56, PNK))
s.step([
    "Qoida: ildiz osti bir xil bo'lsa, oldidagi sonlar qo'shiladi. Bu taqsimot qonunining o'zi.",
], Box(420, 640, 1080, 170, YEL, 5, fill=PANEL),
    T(CX, 670, r"$m\sqrt{a} + n\sqrt{a} = (m+n)\sqrt{a}$", 66, YEL, "c"))
S.append(s)

# 13. Hook answer ----------------------------------------------------------------------------------
s = Scene("Boshidagi savolga javob")
s.step([
    "Endi darsning boshidagi savolga qaytamiz. Ildiz 9 plyus ildiz 16 — bu 3 plyus 4, ya'ni 7.",
    "Ildiz 25 esa 5 ga teng. 7 beshga teng emas! Demak, javob — yo'q.",
], T(200, 170, r"$\sqrt{9}+\sqrt{16} = 3 + 4 = 7$", 64, INK),
    T(200, 280, r"$\sqrt{25} = 5$", 64, INK),
    T(1150, 220, r"$7 \neq 5$", 90, PNK))
s.step([
    "Nima uchun? Yig'indini kvadratga oshiramiz. a va b dan tashqari yana bitta qo'shimcha had chiqadi: ikki ildiz a ildiz b.",
    "Bizning misolda: 9 plyus 24 plyus 16 — 49. Bu 7 ning kvadrati, 25 emas. O'sha qo'shimcha had hamma farqni beradi.",
], T(200, 430, r"$(\sqrt{a}+\sqrt{b})^2 = a + 2\sqrt{a}\sqrt{b} + b$", 58, CYA),
    T(200, 530, r"$(3+4)^2 = 9 + 24 + 16 = 49$", 58, CYA))
s.step([
    "Esda tuting: ildiz ko'paytmaga tarqaladi, lekin yig'indiga tarqalmaydi.",
], Box(470, 690, 980, 160, PNK, 5, fill=PANEL),
    T(CX, 720, r"$\sqrt{a+b} \neq \sqrt{a}+\sqrt{b}$", 70, PNK, "c"))
S.append(s)

# 14. SAT example -----------------------------------------------------------------------------
s = Scene("SAT uslubidagi savol")
ch = [("A", r"$\sqrt{58}$"), ("B", r"$7\sqrt{2}$"), ("C", r"$10\sqrt{2}$"), ("D", r"$\sqrt{400}$")]
els = [T(150, 150, r"Which expression is equivalent to  $\sqrt{50}+\sqrt{8}$ ?", 50, INK),
       T(150, 225, "(Qaysi ifoda unga teng kuchli?)", 36, MUT)]
for i, (l, v) in enumerate(ch):
    els.append(T(200 + i * 400, 300, f"{l})  {v}", 52, INK))
s.step([
    "Endi haqiqiy SAT savoli. Qaysi ifoda ildiz 50 plyus ildiz 8 ga teng kuchli?",
], *els)
s.step([
    "Avval har birini soddalashtiramiz. 50 — bu 25 karra 2, demak besh ildiz ikki.",
    "8 — bu 4 karra 2, demak ikki ildiz ikki.",
], T(150, 450, r"$\sqrt{50} = \sqrt{25\cdot 2} = 5\sqrt{2}$", 56, CYA),
    T(150, 550, r"$\sqrt{8} = \sqrt{4\cdot 2} = 2\sqrt{2}$", 56, CYA))
s.step([
    "Endi ildiz osti bir xil. Besh plyus ikki — yetti. Javob: B, yetti ildiz ikki.",
    "A variant — ildiz ostida qo'shish xatosi. Aynan boshidagi tuzoq! Bunga tushmang.",
], T(150, 680, r"$5\sqrt{2} + 2\sqrt{2} = 7\sqrt{2}$   $\Rightarrow$   B", 60, YEL),
    Box(580, 285, 260, 95, GRN, 5), Line(200, 330, 380, 330, PNK, 5))
S.append(s)

# 15. Multiplying ---------------------------------------------------------------------------------
s = Scene("Radikallarni ko'paytirish")
s.step([
    "Ko'paytirishda asosiy qoidani teskari o'qiymiz: ildiz a karra ildiz b — ildiz ab.",
    "Ildiz 2 karra ildiz 18 — ildiz 36, ya'ni 6. Javob butun son chiqdi!",
], T(150, 170, r"$\sqrt{2}\cdot\sqrt{18} = \sqrt{36} = 6$", 62, INK))
s.step([
    "Ikki ildiz uchning kvadrati. Daraja ikkala ko'paytuvchiga tarqaladi: 2 ning kvadrati 4, ildiz 3 ning kvadrati 3.",
    "4 karra 3 — 12. Ko'p o'quvchilar 6 deb xato qiladi: 2 ni kvadratga oshirishni unutadi.",
], T(150, 330, r"$(2\sqrt{3})^2 = 2^2\cdot(\sqrt{3})^2 = 4\cdot 3 = 12$", 62, CYA))
s.step([
    "Uch ildiz besh karra ikki ildiz o'n. Sonlar alohida, ildizlar alohida ko'paytiriladi.",
    "3 karra 2 — 6, ildiz 5 karra ildiz 10 — ildiz 50. Ildiz 50 — besh ildiz ikki. Natija: o'ttiz ildiz ikki.",
], T(150, 490, r"$(3\sqrt{5})(2\sqrt{10}) = 6\sqrt{50}$", 62, YEL),
    T(150, 600, r"$= 6\cdot 5\sqrt{2} = 30\sqrt{2}$", 62, YEL))
S.append(s)

# 16. Rationalizing -----------------------------------------------------------------------------
s = Scene("Maxrajdagi ildizdan qutulish")
s.step([
    "Ba'zan ildiz maxrajda qoladi: 6 bo'lingan ildiz 3. Bu ko'rinish tugallanmagan hisoblanadi.",
], T(250, 190, r"$\frac{6}{\sqrt{3}}\ \ =\ \ ?$", 90, INK))
s.step([
    "Kasrni ildiz 3 bo'lingan ildiz 3 ga ko'paytiramiz. Bu kasr 1 ga teng, shuning uchun qiymat o'zgarmaydi.",
    "Maxrajda ildiz 3 ning kvadrati — 3 chiqadi. Ildiz yo'qoldi!",
], T(250, 400, r"$\frac{6}{\sqrt{3}}\cdot\frac{\sqrt{3}}{\sqrt{3}} = \frac{6\sqrt{3}}{3}$", 80, CYA),
    T(1250, 430, r"$\frac{\sqrt{3}}{\sqrt{3}} = 1$", 60, MUT))
s.step([
    "6 bo'lingan 3 — 2. Javob: ikki ildiz uch.",
], T(250, 640, r"$= 2\sqrt{3}$", 90, YEL))
S.append(s)

# 17. Link to exponents ------------------------------------------------------------------------
s = Scene("1.8-dars bilan bog'lanish: ildiz — bu daraja")
s.step([
    "1.8-darsdagi darajaning darajasi qoidasini eslang: ko'rsatkichlar ko'paytiriladi.",
    "a ning ikkidan bir darajasini kvadratga oshirsak, ikkidan bir karra 2 — 1. Natija — a.",
], T(200, 180, r"$(a^{1/2})^2 = a^{\frac{1}{2}\cdot 2} = a^1 = a$", 66, INK))
s.step([
    "Demak, a ning ikkidan bir darajasi — kvadrati a bo'lgan son. Ta'rif bo'yicha bu ildiz a ning o'zi!",
], T(200, 330, r"$\Rightarrow\quad a^{1/2} = \sqrt{a}$", 70, YEL))
s.step([
    "Xuddi shunday, uchdan bir daraja — bu kub ildiz.",
    "Masalan, 8 ning uchdan ikki darajasi. Maxraj 3 — kub ildiz, surat 2 — kvadrat. Kub ildiz 8 — 2, uning kvadrati — 4.",
], T(200, 490, r"$a^{1/3} = \sqrt[3]{a}$", 62, CYA),
    T(200, 610, r"$8^{2/3} = (\sqrt[3]{8})^2 = 2^2 = 4$", 62, CYA))
S.append(s)

# 18. Cube roots --------------------------------------------------------------------------------
s = Scene("Kub ildiz")
s.step([
    "Kub ildiz so'raydi: qaysi sonni o'ziga uch marta ko'paytirsak shu son chiqadi?",
    "Kub ildiz 27 — 3, chunki 3 karra 3 karra 3 — 27.",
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

# 19. SAT equations ----------------------------------------------------------------------------
s = Scene("SAT: ildizli tenglamalar")
s.step([
    "SAT da ildizli tenglamalar ham uchraydi. Ildiz ostida x plyus 3 teng 5.",
    "Ildizdan qutulish uchun ikkala tomonni kvadratga oshiramiz. Chunki kvadrat ildizni bekor qiladi.",
], T(150, 160, r"$\sqrt{x+3} = 5$", 62, INK),
    T(150, 270, r"$x + 3 = 25$", 62, CYA))
s.step([
    "x teng 25 minus 3, ya'ni 22. Tekshiramiz: 22 plyus 3 — 25, ildiz 25 — 5. To'g'ri!",
], T(150, 380, r"$x = 22$     Tekshiruv: $\sqrt{25} = 5$ ✓", 62, YEL))
s.step([
    "Ikkinchi misol: 4 ildiz x teng 20. Avval ildizni yolg'iz qoldiramiz: ikkala tomonni 4 ga bo'lamiz, ildiz x — 5.",
    "Keyin kvadratga oshiramiz: x — 25. Javobni 5 deb yozish — eng ko'p uchraydigan xato. 5 bu x emas, ildiz x!",
], T(150, 540, r"$4\sqrt{x} = 20\ \Rightarrow\ \sqrt{x} = 5\ \Rightarrow\ x = 25$", 62, YEL),
    T(150, 650, r"Tuzoq:  $x = 5$  ✗", 52, PNK))
S.append(s)

# 20. Your turn --------------------------------------------------------------------------------
s = Scene("Sizning navbatingiz")
probs = [r"1)  $\sqrt{75} - \sqrt{48} + \sqrt{12}$", r"2)  $\sqrt{98} - \sqrt{8}$", r"3)  $\sqrt{0.49}$"]
s.step([
    "Endi sizning navbatingiz. Videoni pauzaga qo'ying va uchta misolni o'zingiz yeching.",
], *[T(200, 190 + i * 140, p, 64, INK) for i, p in enumerate(probs)],
    T(CX, 700, "⏸  Videoni to'xtating va yeching", 46, YEL, "c"), pause=4.0)
s.clear()
s.step([
    "Birinchisi. Ildiz 75 — besh ildiz uch, ildiz 48 — to'rt ildiz uch, ildiz 12 — ikki ildiz uch.",
    "Hammasida ildiz 3. 5 minus 4 plyus 2 — 3. Javob: uch ildiz uch.",
], T(150, 170, r"1)  $5\sqrt{3} - 4\sqrt{3} + 2\sqrt{3} = 3\sqrt{3}$", 58, YEL))
s.step([
    "Ikkinchisi. Ildiz 98 — 49 karra 2, ya'ni yetti ildiz ikki. Ildiz 8 — ikki ildiz ikki. Javob: besh ildiz ikki.",
], T(150, 320, r"2)  $7\sqrt{2} - 2\sqrt{2} = 5\sqrt{2}$", 58, YEL))
s.step([
    "Uchinchisi. 0.49 — bu 100 dan 49. Ildizi 10 dan 7, ya'ni 0.7.",
    "Hammasini to'g'ri yechgan bo'lsangiz — barakalla!",
], T(150, 470, r"3)  $\sqrt{\frac{49}{100}} = \frac{7}{10} = 0.7$", 58, YEL))
S.append(s)

# 21. Recap ----------------------------------------------------------------------------------
s = Scene("Xulosa")
rec = [
    (r"$\sqrt{a} = b \Leftrightarrow b^2 = a,\ b\geq 0$", "ta'rif: ildiz kvadratni bekor qiladi"),
    (r"$\sqrt{ab} = \sqrt{a}\sqrt{b}$", "kvadratni tashqariga chiqaring"),
    (r"$m\sqrt{a} + n\sqrt{a} = (m+n)\sqrt{a}$", "faqat bir xil ildizlar qo'shiladi"),
    (r"$\sqrt{a+b} \neq \sqrt{a}+\sqrt{b}$", "yig'indiga tarqalmaydi"),
    (r"$a^{1/2} = \sqrt{a}$", "ildiz — bu daraja"),
]
s.step([
    "Xulosa qilamiz. Ildiz — kvadratning teskarisi, va u doim manfiy bo'lmagan son.",
    "Ko'paytmaning ildizi ildizlar ko'paytmasiga teng. Shundan soddalashtirish keladi: kvadratni tashqariga chiqaramiz.",
    "Faqat ildiz osti bir xil radikallar qo'shiladi. Ildiz yig'indiga tarqalmaydi. Va ildiz — bu ikkidan bir daraja.",
    "Har bir javobni kvadratga oshirib tekshiring. Keyingi darsda ko'rishguncha! Omad!",
], *[e for i, (f, w) in enumerate(rec) for e in (
    T(150, 160 + i * 150, f, 52, YEL), T(1100, 172 + i * 150, w, 38, INK))])
S.append(s)

if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parents[2] / "site" / "public" / "videos" / "Dars-1.9.mp4"
    build(S, out)
