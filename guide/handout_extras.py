"""Extra Uzbek material for the per-lesson Word handouts (guide/handout.py).

DETAILS: longer explanation paragraphs ("F: " lines become centered formulas).
GRADED: worked examples from easy to hard, as (level, Example). Every example
carries a Check and is verified with SymPy before the handout is written.
"""

from __future__ import annotations

from guide.model import Example, eq, solve, value

DETAILS: dict[str, tuple[str, ...]] = {
    "1.9": (
        "«Kvadrat» so'zi geometriyadan kelgan. Tomoni 5 sm bo'lgan kvadratning yuzi 5 × 5 = 25 sm². Shuning uchun 5² ni «besh kvadrat» deymiz. Kvadrat ildiz — teskari savol: yuzi 49 bo'lgan kvadratning tomoni necha? Javob 7, chunki 7 × 7 = 49. Shu tarzda yoziladi: √49 = 7. Demak ildiz kvadratga oshirishni «orqaga qaytaradi».",
        "F: √a = b   ⇔   b² = a  va  b ≥ 0",
        "Nima uchun javob faqat musbat? Ikki sabab bor. Birinchisi: tomon uzunligi manfiy bo'lmaydi. Ikkinchisi: (−7)² ham 49, lekin √ belgisi bitta aniq son qaytarishi kerak, aks holda √49 + 1 ning qiymati ham ikkita bo'lib qolardi. Kelishuv bo'yicha belgi manfiy bo'lmaganini oladi. x² = 49 tenglamasi esa boshqa savol: «qaysi sonlarning kvadrati 49?» — ular ikkita: 7 va −7.",
        "Mukammal kvadratlar — butun sonlarning kvadratlari. Ularni yod biling, chunki har bir soddalashtirish shu ro'yxatga tayanadi: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225. Ularning ildizi butun son chiqadi: √144 = 12, √225 = 15.",
        "Mukammal bo'lmagan sonning ildizi qayerda turadi? 50 ni olaylik. 49 < 50 < 64, demak √49 < √50 < √64, ya'ni 7 < √50 < 8. Aslida √50 ≈ 7.07. Bu son cheksiz davom etadi va takrorlanmaydi, shuning uchun uni aniq yozishning yagona yo'li — ildiz belgisi bilan qoldirish. SAT aynan shu aniq ko'rinishni so'raydi: 5√2.",
        "Asosiy qoida — ko'paytmaning ildizi ildizlar ko'paytmasiga teng. U qayerdan kelgan? √a · √b sonini kvadratga oshiramiz: (√a · √b)² = √a · √b · √a · √b = (√a)² · (√b)² = a · b. Demak √a · √b — kvadrati ab ga teng bo'lgan manfiy bo'lmagan son. Ta'rif bo'yicha bu √(ab). Kichik son bilan tekshiruv: √(4 · 9) = √36 = 6 va √4 · √9 = 2 · 3 = 6.",
        "F: √(a · b) = √a · √b,     √(a / b) = √a / √b     (a, b ≥ 0, b ≠ 0)",
        "Soddalashtirish shu qoidadan chiqadi. √18 = √(9 · 2) = √9 · √2 = 3√2. Ish tartibi: ildiz ostidagi sonni «mukammal kvadrat × qolgan son» ko'rinishida yozing, mukammal kvadratning ildizini tashqariga chiqaring. Eng katta kvadratni tanlang: √72 = √(36 · 2) = 6√2. Kichigini tanlasangiz ham xato emas, lekin ish davom etadi: √72 = √(4 · 18) = 2√18 = 2 · 3√2 = 6√2.",
        "Ikkinchi usul — tub ko'paytuvchilar. 72 = 2 · 2 · 2 · 3 · 3. Har bir juft — bu kvadrat: 2 · 2 = 2², 3 · 3 = 3². Har bir juftdan bitta son tashqariga chiqadi, juftsizi ichida qoladi: √72 = 2 · 3 · √2 = 6√2. Nima uchun juftdan bittasi? Chunki √(2 · 2) = √4 = 2. Ildiz ostida juft qolmaguncha davom eting — shunda radikal «eng sodda ko'rinishda» bo'ladi.",
        "Kasrning ildizi: surat va maxrajning ildizini alohida oling. √(9/16) = √9 / √16 = 3/4. Isboti avvalgidek: (3/4)² = 9/16. O'nli kasrni avval oddiy kasrga aylantirish qulay: √0.36 = √(36/100) = 6/10 = 0.6.",
        "Qo'shish va ayirish. Radikallar faqat ildiz osti bir xil bo'lganda qo'shiladi: 5√2 + 2√2 = 7√2. Bu taqsimot qonunidan keladi: 5√2 + 2√2 = (5 + 2)√2. Xuddi 5 ta olma + 2 ta olma = 7 ta olma, yoki 5x + 2x = 7x. √2 + √3 esa «olma + nok» — ularni bitta qilib bo'lmaydi. Shuning uchun avval soddalashtirib, bir xil ildiz osti hosil bo'ladimi, tekshiring: √50 + √8 = 5√2 + 2√2 = 7√2.",
        "F: m√a + n√a = (m + n)√a",
        "Nima uchun √(a + b) ≠ √a + √b? Misolda ko'rinadi: √9 + √16 = 3 + 4 = 7, lekin √(9 + 16) = √25 = 5. Sababini kvadratga oshirib topamiz: (√a + √b)² = a + 2√a√b + b. Bu a + b dan 2√a√b ga ko'p. Demak ildiz ko'paytmaga tarqaladi, yig'indiga tarqalmaydi — xuddi 1.8-darsdagi (a + b)² ≠ a² + b² kabi.",
        "Ko'paytirish. Qoidani teskari o'qing: √a · √b = √(ab). √2 · √18 = √36 = 6. Oldidagi sonlar alohida, ildizlar alohida ko'paytiriladi: (3√2)(4√5) = 3 · 4 · √(2 · 5) = 12√10. Ta'rifdan: (√5)² = 5, (2√3)² = 2² · (√3)² = 4 · 3 = 12.",
        "Maxrajdagi ildizdan qutulish. 6/√3 ko'rinishi «tugallanmagan» hisoblanadi. Kasrni √3/√3 ga ko'paytiramiz — bu 1 ga teng, qiymat o'zgarmaydi: 6/√3 · √3/√3 = 6√3 / 3 = 2√3. Maxrajda (√3)² = 3 hosil bo'ladi, ildiz yo'qoladi.",
        "1.8-dars bilan bog'lanish. √a = a^(1/2). Qayerdan? Darajaning darajasi qoidasi: (a^(1/2))² = a^(1/2 · 2) = a¹ = a. Demak a^(1/2) — kvadrati a ga teng son, ya'ni √a. Xuddi shunday kub ildiz: ∛a = a^(1/3), chunki (a^(1/3))³ = a. Bundan: 8^(2/3) = (∛8)² = 2² = 4, 4^(3/2) = (√4)³ = 2³ = 8.",
        "F: √a = a^(1/2),    ∛a = a^(1/3),    a^(m/n) = (ⁿ√a)^m",
        "Kub ildiz — qaysi sonni o'ziga uch marta ko'paytirsak shu son chiqadi. ∛27 = 3, ∛64 = 4, ∛1000 = 10. Kub ildiz manfiy sondan ham olinadi: ∛(−8) = −2, chunki (−2)³ = −8. Kvadrat ildiz esa manfiy sondan olinmaydi: hech bir haqiqiy sonning kvadrati manfiy emas, shuning uchun √(−4) haqiqiy son emas.",
        "Atamalar. √49 yozuvidagi √ belgisi — ildiz belgisi (inglizcha radical sign), uning ostidagi 49 — radikand (radicand). SAT savollari inglizcha beriladi, shuning uchun atamalarni ikki tilda biling: mukammal kvadrat — perfect square, soddalashtirilgan ko'rinish — simplest radical form, o'xshash radikallar — like radicals (5√2 va 2√2 kabi, radikandi bir xil). Belgi lotincha radix («ildiz») so'zining r harfidan kelib chiqqan, shuning uchun «radikal» so'zi ham shundan.",
        "Mukammal kvadratlar qanday o'sadi? Tomoni 4 bo'lgan kvadrat 16 katak. Uni tomoni 5 bo'lgan kvadratgacha kattalashtirish uchun bir qator o'ngga va bir qator pastga qo'shamiz. Bu «burchak» shakli: 5 + 4 = 9 katak. Demak 5² = 16 + 9 = 25. Umuman n² dan (n+1)² ga o'tishda 2n + 1 ta katak qo'shiladi, chunki (n+1)² = n² + 2n + 1. Shuning uchun kvadratlar orasidagi farq doim toq son: 1, 4, 9, 16, 25, 36 ketma-ketligida farqlar 3, 5, 7, 9, 11.",
        "F: (n + 1)² = n² + 2n + 1",
        "√2 qayerdan keladi? Katakli qog'ozda tomoni 2 bo'lgan kvadratni oling, yuzi 4. Tomonlarining o'rtalarini tutashtiring: ichida qiyshiq kvadrat hosil bo'ladi. Tashqarida to'rtta uchburchak qoladi, har biri bitta katakning yarmi, jami 2 katak. Demak qiyshiq kvadratning yuzi 4 − 2 = 2. Yuzi 2 bo'lgan kvadratning tomoni ta'rif bo'yicha √2. Bu geometriyadan chiqqan son.",
        "√2 ning qiymatini siqish usuli bilan topamiz. 1.4² = 1.96 < 2 < 2.25 = 1.5², demak √2 1.4 bilan 1.5 orasida. 1.41² = 1.9881 va 1.42² = 2.0164, demak 1.41 bilan 1.42 orasida. 1.414² = 1.999396 va 1.415² = 2.002225. Har safar bitta yangi raqam aniqlanadi, lekin jarayon hech qachon tugamaydi: √2 = 1.41421356... cheksiz va takrorlanmaydi. Bunday sonlar irratsional deyiladi. Shuning uchun aniq javob faqat ildiz belgisi bilan yoziladi, 1.414 esa taxminiy qiymat.",
        "Ildizni tez baholash. √30 qayerda turadi? 25 < 30 < 36, ya'ni 5² < 30 < 6², demak 5 < √30 < 6. 30 soni 25 ga 5 ta, 36 ga 6 ta uzoq, ya'ni 25 ga biroz yaqinroq, shuning uchun taxmin 5.5. Aslida √30 ≈ 5.477. Usul: ikkita eng yaqin mukammal kvadratni toping, ularning ildizlarini oling va son qaysi biriga yaqinligiga qarab baholang.",
        "Bo'linma qoidasining isboti ko'paytma qoidasi isboti bilan bir xil. (√a / √b)² = (√a)² / (√b)² = a / b. Demak √a / √b — kvadrati a/b bo'lgan manfiy bo'lmagan son, ta'rif bo'yicha bu √(a/b) ning o'zi. Shu sababli √(9/16) = √9 / √16 = 3/4 va √18 / √2 = √(18/2) = √9 = 3.",
        "Soddalashtirishning to'rt qadami. 1) Radikandning eng katta mukammal kvadrat bo'luvchisini toping. 2) Radikandni «kvadrat × qolgan son» ko'rinishida yozing. 3) √(ab) = √a · √b qoidasi bilan ajrating va kvadratning ildizini tashqariga chiqaring. 4) Kvadratga oshirib tekshiring. Misollar: √200 = √(100 · 2) = 10√2, √45 = √(9 · 5) = 3√5, √32 = √(16 · 2) = 4√2. √7 ichida mukammal kvadrat bo'luvchi yo'q, shuning uchun u allaqachon sodda.",
        "Ehtiyot bo'ling: √(x²) = |x|. Masalan √((−3)²) = √9 = 3, ya'ni −3 emas. Chunki ildiz belgisi manfiy bo'lmagan javob beradi. Shuning uchun √(x²) bu x ning absolyut qiymati, faqat x ≥ 0 bo'lgandagina u x ga teng. SAT da ko'pincha «x musbat» deb beriladi, aynan shu xavfni yo'qotish uchun.",
        "F: √(x²) = |x|",
        "Ko'paytirish va kvadratlar ayirmasi. Har qanday ildizni o'ziga ko'paytirsak radikand chiqadi: (√5)² = 5. Shundan (3 + √2)(3 − √2) = 3² − (√2)² = 9 − 2 = 7: qavslarni ochganda o'rtadagi ildizli hadlar bir-birini bekor qiladi, ildiz yo'qoladi. Bu formula a² − b² = (a − b)(a + b) ning o'zi.",
        "Maxrajdagi ildizdan qutulish ikki xil bo'ladi. Birinchisi, maxrajda bitta ildiz: 10/√5 ni √5/√5 ga ko'paytiramiz (bu kasr 1 ga teng, qiymat o'zgarmaydi): 10√5 / 5 = 2√5. Ikkinchisi, maxrajda ikki had: 4/(√5 − 1) ni qo'shma ifoda (√5 + 1) bilan ko'paytiramiz. Maxrajda kvadratlar ayirmasi chiqadi: (√5 − 1)(√5 + 1) = 5 − 1 = 4, ildiz yo'qoladi va 4 qisqaradi: 4(√5 + 1)/4 = √5 + 1. Maqsad doim bir: maxrajda ildiz qolmasin.",
        "Ildizli tenglamalar va soxta yechim. Ildizdan qutulish uchun ikkala tomon kvadratga oshiriladi. Lekin bu yangi, asl tenglamaga mos kelmaydigan yechim keltirib chiqarishi mumkin. Misol: √(x + 2) = x. Kvadratga oshiramiz: x + 2 = x², ya'ni x² − x − 2 = 0, (x − 2)(x + 1) = 0, nomzodlar x = 2 va x = −1. Tekshiruv: x = 2 da √4 = 2 to'g'ri. x = −1 da √1 = 1, lekin 1 ≠ −1, bu soxta yechim. Sababi: (−1)² ham 1² ham 1, kvadratga oshirish ishorani «unutdi». Shuning uchun ildizli tenglamada javobni doim asl tenglamaga qo'yib tekshiring.",
        "Hayotdan. Yuzi 72 m² bo'lgan kvadrat bog'ning tomoni a = √72 = 6√2 ≈ 6 · 1.414 ≈ 8.49 m. Tomoni a bo'lgan kvadratning diagonali Pifagor teoremasi bo'yicha d² = a² + a² = 2a², ya'ni d = a√2. Masalan tomoni 5 bo'lsa, diagonali 5√2 ≈ 7.07. Aniq javob — ildizli ko'rinishda, amaliy o'lchash uchun — taxminiy qiymat.",
        "Tekshirish odati. Har bir javobni kvadratga oshirib tekshiring: 3√2 to'g'rimi? (3√2)² = 9 · 2 = 18 ✓. 6√2 = √72? 36 · 2 = 72 ✓. SAT'da Desmos'ga √72 va 6√2 ni yozing — ikkalasi ham 8.485 bo'lsa, javob to'g'ri.",
    ),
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
    "1.9": [
        ("Oson", _ex("foundation", "√81 + √25 ifodaning qiymatini toping.", [
            "√81 = 9, chunki 9² = 81. √25 = 5, chunki 5² = 25.",
            "9 + 5 = 14.",
            "√(81 + 25) = √106 deb yozish xato: ildiz yig'indiga tarqalmaydi.",
        ], "14", value("sqrt(81) + sqrt(25)", "14"))),
        ("Oson", _ex("foundation", "√(9/16) ning qiymatini toping.", [
            "Surat va maxrajning ildizini alohida oling: √9 / √16.",
            "√9 = 3, √16 = 4, demak 3/4.",
            "Tekshiruv: (3/4)² = 9/16 ✓.",
        ], "3/4", value("sqrt(Rational(9,16))", "3/4"))),
        ("Oson", _ex("foundation", "√18 ni a√b ko'rinishida yozing.", [
            "18 ni «kvadrat × son» qilib yozing: 18 = 9 · 2.",
            "√18 = √9 · √2 = 3√2.",
            "Tekshiruv: (3√2)² = 9 · 2 = 18 ✓.",
        ], "3√2", eq("sqrt(18)", "3*sqrt(2)", "3√2"))),
        ("Oson", _ex("foundation", "∛64 ning qiymatini toping.", [
            "Qaysi sonni o'ziga uch marta ko'paytirsak 64 chiqadi?",
            "4 · 4 · 4 = 16 · 4 = 64.",
            "Demak ∛64 = 4. (√64 = 8 bilan adashtirmang.)",
        ], "4", value("64**Rational(1,3)", "4"))),
        ("O'rta", _ex("foundation", "√72 ni eng sodda ko'rinishga keltiring.", [
            "72 ning eng katta kvadrat bo'luvchisi 36: 72 = 36 · 2.",
            "√72 = √36 · √2 = 6√2.",
            "Tub ko'paytuvchilar bilan: 72 = (2·2)·(3·3)·2 → juftlardan 2 va 3 chiqadi, 2 ichida qoladi: 6√2.",
        ], "6√2", eq("sqrt(72)", "6*sqrt(2)", "6√2"))),
        ("O'rta", _ex("foundation", "3√2 + 5√2 − √2 ni soddalashtiring.", [
            "Ildiz osti hammasida bir xil (√2), demak oldidagi sonlar bilan ishlaymiz. √2 oldida 1 turibdi.",
            "(3 + 5 − 1)√2 = 7√2.",
            "Bu 3x + 5x − x = 7x bilan bir xil ish.",
        ], "7√2", eq("3*sqrt(2) + 5*sqrt(2) - sqrt(2)", "7*sqrt(2)", "7√2"))),
        ("O'rta", _ex("foundation", "√12 + √27 ni soddalashtiring.", [
            "Hozir ildiz osti har xil, avval har birini soddalashtiring.",
            "√12 = √(4 · 3) = 2√3. √27 = √(9 · 3) = 3√3.",
            "Endi ildiz osti bir xil: 2√3 + 3√3 = 5√3.",
        ], "5√3", eq("sqrt(12) + sqrt(27)", "5*sqrt(3)", "5√3"))),
        ("O'rta", _ex("foundation", "√2 · √18 ning qiymatini toping.", [
            "Ko'paytirishda ildiz ostidagilar ko'paytiriladi: √2 · √18 = √(2 · 18) = √36.",
            "√36 = 6.",
            "Boshqa yo'l: √18 = 3√2, demak √2 · 3√2 = 3 · (√2)² = 3 · 2 = 6.",
        ], "6", value("sqrt(2) * sqrt(18)", "6"))),
        ("O'rta", _ex("foundation", "(2√3)² ning qiymatini toping.", [
            "Daraja har bir ko'paytuvchiga tarqaladi: (2√3)² = 2² · (√3)².",
            "2² = 4, (√3)² = 3 (ta'rif bo'yicha).",
            "4 · 3 = 12. Xato javob 2 · 3 = 6 — 2 ni kvadratga oshirmaslik.",
        ], "12", value("(2*sqrt(3))**2", "12"))),
        ("Qiyin", _ex("foundation", "√75 − √48 + √12 ni soddalashtiring.", [
            "Har birini soddalashtiring: √75 = √(25 · 3) = 5√3, √48 = √(16 · 3) = 4√3, √12 = √(4 · 3) = 2√3.",
            "Hammasida √3: (5 − 4 + 2)√3.",
            "Natija 3√3.",
        ], "3√3", eq("sqrt(75) - sqrt(48) + sqrt(12)", "3*sqrt(3)", "3√3"))),
        ("Qiyin", _ex("foundation", "(3√5)(2√10) ni soddalashtiring.", [
            "Sonlarni alohida, ildizlarni alohida ko'paytiring: 3 · 2 = 6, √5 · √10 = √50.",
            "√50 = √(25 · 2) = 5√2.",
            "6 · 5√2 = 30√2.",
        ], "30√2", eq("(3*sqrt(5))*(2*sqrt(10))", "30*sqrt(2)", "30√2"))),
        ("Qiyin", _ex("foundation", "6/√3 ni maxrajda ildiz qolmaydigan ko'rinishda yozing.", [
            "Kasrni √3/√3 ga ko'paytiring — bu 1 ga teng, qiymat o'zgarmaydi.",
            "6/√3 · √3/√3 = 6√3 / (√3)² = 6√3 / 3.",
            "6/3 = 2, demak 2√3. Tekshiruv: 2√3 ≈ 3.46 va 6/1.732 ≈ 3.46 ✓.",
        ], "2√3", eq("6/sqrt(3)", "2*sqrt(3)", "2√3"))),
        ("Qiyin", _ex("foundation", "√0.36 ning qiymatini toping.", [
            "O'nli kasrni oddiy kasrga aylantiring: 0.36 = 36/100.",
            "√(36/100) = √36 / √100 = 6/10.",
            "6/10 = 0.6. Tekshiruv: 0.6 · 0.6 = 0.36 ✓. (0.06 emas: 0.06² = 0.0036.)",
        ], "0.6", value("sqrt(Rational(36,100))", "6/10"))),
        ("SAT", _ex("sat", "Agar √(x + 3) = 5 bo'lsa, x ning qiymati necha?", [
            "Ildizdan qutulish uchun ikkala tomonni kvadratga oshiring: x + 3 = 25.",
            "x = 25 − 3 = 22.",
            "Tekshiruv: √(22 + 3) = √25 = 5 ✓. Ildizli tenglamada doim qo'yib tekshiring.",
        ], "x = 22", solve("sqrt(x + 3) - 5", "22"))),
        ("SAT", _ex("sat", "Agar 4√x = 20 bo'lsa, x ning qiymati necha?", [
            "Avval ildizni yolg'iz qoldiring: √x = 20 / 4 = 5.",
            "Kvadratga oshiring: x = 5² = 25.",
            "Xato javob 5 — √x ni topib, x ni topishni unutish.",
        ], "x = 25", solve("4*sqrt(x) - 20", "25"))),
        ("SAT", _ex("sat", "8^(2/3) ning qiymati necha?", [
            "Kasr daraja: maxraj — ildiz, surat — daraja. 8^(2/3) = (∛8)².",
            "∛8 = 2, chunki 2³ = 8.",
            "2² = 4.",
        ], "4", value("8**Rational(2,3)", "4"))),
        ("SAT", _ex("sat", "√98 − √8 ga qaysi ifoda teng kuchli?", [
            "Soddalashtiring: √98 = √(49 · 2) = 7√2, √8 = √(4 · 2) = 2√2.",
            "7√2 − 2√2 = 5√2.",
            "A — ildiz ostida ayirish (98 − 8). C — √90 ni soddalashtirish (3√10), bu ham A xatosi. D — ishorani qo'shishga almashtirish (7 + 2).",
        ], "B. 5√2", eq("sqrt(98) - sqrt(8)", "5*sqrt(2)", "5√2"),
            choices=(("A", "√90"), ("B", "5√2"), ("C", "3√10"), ("D", "9√2")))),
        ("O'rta", _ex("foundation", "√((−3)²) ning qiymatini toping.", [
            "Avval qavs ichini hisoblang: (−3)² = 9.",
            "Endi √9 = 3. Ildiz belgisi manfiy bo'lmagan javob beradi.",
            "Demak √((−3)²) = 3, −3 emas. Umuman √(x²) = |x|.",
        ], "3", value("sqrt((-3)**2)", "3"))),
        ("O'rta", _ex("foundation", "√200 ni a√b ko'rinishida yozing.", [
            "200 ni «kvadrat × son» qilib yozing: 200 = 100 · 2.",
            "√200 = √100 · √2 = 10√2.",
            "Tekshiruv: (10√2)² = 100 · 2 = 200 ✓.",
        ], "10√2", eq("sqrt(200)", "10*sqrt(2)", "10√2"))),
        ("Qiyin", _ex("foundation", "(3 + √2)(3 − √2) ning qiymatini toping.", [
            "Kvadratlar ayirmasi formulasi: (a + b)(a − b) = a² − b².",
            "3² − (√2)² = 9 − 2.",
            "Natija 7. Ildizli hadlar bir-birini bekor qildi.",
        ], "7", value("(3 + sqrt(2))*(3 - sqrt(2))", "7"))),
        ("Qiyin", _ex("foundation", "4/(√5 − 1) ni maxrajda ildiz qolmaydigan ko'rinishda yozing.", [
            "Maxrajning qo'shma ifodasi: √5 + 1. Kasrni (√5 + 1)/(√5 + 1) ga ko'paytiring, bu 1 ga teng.",
            "Maxraj: (√5 − 1)(√5 + 1) = 5 − 1 = 4. Surat: 4(√5 + 1).",
            "4 qisqaradi, javob √5 + 1. Tekshiruv: 4/1.236 ≈ 3.236 va √5 + 1 ≈ 3.236 ✓.",
        ], "√5 + 1", eq("4/(sqrt(5) - 1)", "sqrt(5) + 1", "√5 + 1"))),
        ("SAT", _ex("sat", "√(x + 2) = x tenglamaning yechimini toping.", [
            "Ikkala tomonni kvadratga oshiring: x + 2 = x², ya'ni x² − x − 2 = 0.",
            "(x − 2)(x + 1) = 0, nomzodlar x = 2 va x = −1.",
            "Tekshiruv: x = 2 da √4 = 2 ✓. x = −1 da √1 = 1 ≠ −1 ✗, bu soxta yechim. Javob faqat x = 2.",
        ], "x = 2", solve("sqrt(x + 2) - x", "2"))),
        ("SAT", _ex("sat", "Tomoni 5 bo'lgan kvadratning diagonali necha? Javobni a√b ko'rinishida yozing.", [
            "Pifagor teoremasi: d² = 5² + 5² = 50.",
            "d = √50 = √(25 · 2) = 5√2.",
            "Taxminan 5 · 1.414 = 7.07. Har qanday kvadratning diagonali — tomon × √2.",
        ], "5√2", eq("sqrt(5**2 + 5**2)", "5*sqrt(2)", "5√2"))),
    ],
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
