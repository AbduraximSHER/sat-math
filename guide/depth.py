"""Extra teaching depth appended to every lesson explanation.

These blocks sit after the core explain text. They keep the bilingual
rhythm: English first in the EN stream, Uzbek first in the UZ stream.
"""

from __future__ import annotations

# code -> (english paragraphs, uzbek paragraphs)
DEPTH: dict[str, tuple[tuple[str, ...], tuple[str, ...]]] = {
    "0.1": (
        (
            "When two fractions share a sign change, rewrite both with a common denominator before you decide which is larger. Crossing numerators alone fails when the denominators carry different signs.",
            "SAY: Keep the LCD as a written scaffold until the student no longer needs it. Erase it only after three clean problems in a row.",
            "On the Digital SAT a fraction answer is almost always simplified. Leave an unreduced form only when the stem asks for an equivalent expression, not a value.",
        ),
        (
            "Ikki kasrda ishora o'zgarsa, qaysi kattaroqligini aytishdan oldin ikkalasini umumiy maxrajga keltiring. Maxrajlar turli ishorali bo'lsa, faqat suratlarni solishtirish xato.",
            "SAY: Umumiy maxrajni o'quvchi uchta toza misolgacha yozib tursin. Keyin o'chiring.",
            "Raqamli SAT da kasr javob deyarli har doim qisqartiriladi. Qisqartirilmagan shakl faqat ekvivalent ifoda so'ralganda qoladi, qiymat so'ralganda emas.",
        ),
    ),
    "1.1": (
        (
            "Absolute value is distance, not 'drop the minus.' |a − b| and |b − a| are the same number; the order inside only changes the sign of the expression before the bars swallow it.",
            "On a number-line stem, mark both points first. The length of the segment is the absolute value; the direction is not.",
            "SAY: Ask out loud: distance from what to what? If the student cannot name both endpoints, they are not ready to compute.",
        ),
        (
            "Modul — masofa, 'minusni tashlash' emas. |a − b| va |b − a| bir xil son; ayirish tartibi faqat modul ichidagi ifodaning ishorasini o'zgartiradi, modul esa ishorani olib tashlaydi.",
            "Son o'qi savolida avval ikkala nuqtani belgilang. Kesma uzunligi — modul; yo'nalish emas.",
            "SAY: Baland ovozda so'rang: qayerdan qayergacha masofa? O'quvchi ikkala uchini ayta olmasa, hisoblashga hali erta.",
        ),
    ),
    "1.2": (
        (
            "Order of operations is a reading skill before it is a computing skill. Circle every grouping symbol, then every exponent, then decide whether multiplication and division run left to right.",
            "A fraction bar is a grouping symbol for the whole numerator and the whole denominator. Do those stacks completely before you divide.",
            "SAY: Force one rewrite with parentheses inserted where the student claims the order lives. Wrong parentheses reveal the misconception.",
        ),
        (
            "Amallar tartibi avval o'qish mahorati, keyin hisob. Har bir guruhlash belgisini aylana qiling, so'ng darajani, keyin ko'paytirish va bo'lish chapdan o'ngga ketishini tekshiring.",
            "Kasr chizig'i — butun surat va butun maxraj uchun guruhlash. Bo'lishdan oldin ikkala ustunni to'liq hisoblang.",
            "SAY: O'quvchi tartib bor deb o'ylagan joyga qavs qo'yib qayta yozdiring. Noto'g'ri qavs xato g'oyani ochadi.",
        ),
    ),
    "1.3": (
        (
            "Converting a terminating decimal is place-value work: 0.375 is 375/1000, then cancel. A repeating decimal needs the geometric series idea or the 9s / 99s / 999s pattern — only the short patterns appear on the SAT.",
            "When a stem mixes a decimal and a fraction, convert both to the same form before you add. Mixing forms mid-step is how signs and place values drift.",
            "SAY: Have the student say the place name out loud: tenths, hundredths, thousandths. Naming the place prevents 0.4 → 4/100.",
        ),
        (
            "Tugaydigan o'nli kasrni aylantirish — xona qiymati: 0.375 bu 375/1000, so'ng qisqartirish. Takrorlanuvchi o'nli kasr uchun 9 / 99 / 999 qoidasi yetadi — SAT da uzun qatorlar chiqmaydi.",
            "Savolda o'nli kasr va oddiy kasr aralashsa, qo'shishdan oldin ikkalasini bir xil shaklga keltiring. O'rtada aralashtirish ishora va xona qiymatini yo'qotadi.",
            "SAY: O'quvchi xona nomini baland aytsin: o'nlik, yuzlik, minglik. Nomlash 0.4 → 4/100 xatosini to'sadi.",
        ),
    ),
    "1.4": (
        (
            "Percent is a fraction with denominator 100 wearing a percent sign. Translating 'p percent of n' as (p/100)×n is the whole skill; the rest is arithmetic.",
            "F: p% of n = (p/100)·n",
            "When the stem gives a percent and asks for a fraction of a fraction, convert the percent first, then multiply. Do not leave the % symbol inside an algebra step.",
        ),
        (
            "Foiz — maxraji 100 bo'lgan kasr, foiz belgisi bilan. 'n ning p foizi' ni (p/100)×n deb o'qish — butun mahorat; qolgani hisob.",
            "F: n ning p% i = (p/100)·n",
            "Savol foiz bersa va kasrdan kasr so'rasa, avval foizni aylantiring, so'ng ko'paytiring. Algebra qadamida % belgisini qoldirmang.",
        ),
    ),
    "1.5": (
        (
            "Percent change always divides by the original amount, not the new one. Successive percents multiply the growth factors; adding the percents is the trap the test writers love.",
            "F: new = original × (1 ± r/100)",
            "SAY: Write the factor 1.08 or 0.92 before you touch the calculator. The factor is the idea; the decimal is only the clothing.",
        ),
        (
            "Foiz o'zgarishi har doim eski qiymatga bo'linadi, yangisiga emas. Ketma-ket foizlar o'sish koeffitsientlarini ko'paytiradi; foizlarni qo'shish — tuzoq.",
            "F: yangi = eski × (1 ± r/100)",
            "SAY: Kalkulyatorga tegishdan oldin 1.08 yoki 0.92 koeffitsientini yozing. G'oya — koeffitsient; o'nli kasr — faqat kiyim.",
        ),
    ),
    "1.6": (
        (
            "After the parts are named, write the whole as a sum before any multiplication. The board should show 2 + 3 = 5, then 2/5 × total — never jump straight to 2/3 × total.",
            "Map and recipe stems are the same scale factor in different clothes. Distance on map / map unit = real distance / real unit; cups / batch size stays constant.",
            "SAY: Underline the two nouns in the stem. Ask aloud: part-to-part, or part of the whole? The answer decides whether you divide by b or by a + b.",
        ),
        (
            "Ulushlar nomlangach, ko'paytirishdan oldin butunni yig'indi qilib yozing. Doskada 2 + 3 = 5, so'ng 2/5 × jami ko'rinsin — to'g'ridan-to'g'ri 2/3 × jami ga sakramang.",
            "Xarita va retsept savollari — turli kiyimdagi bir xil masshtab. Xaritadagi masofa / xarita birligi = haqiqiy masofa / haqiqiy birlik; stakan / partiya o'lchami doimiy.",
            "SAY: Savoldagi ikkita otni chizing. Baland so'rang: qism-qismmi, yoki butunning ulushimi? Javob b ga bo'lishni yoki a + b ga bo'lishni belgilaydi.",
        ),
    ),
    "1.7": (
        (
            "A proportion is two equal ratios. Cross-multiplying is legal only after both ratios are set with matching noun order. Inverse proportion multiplies to a constant: xy = k.",
            "F: a/b = c/d  ⇒  ad = bc",
            "On word problems, write the blank as a variable in the same slot both times. Moving the blank mid-proportion flips the answer.",
            "SAY: Before cross-multiplying, read the two ratios aloud with their nouns. If the nouns do not line up, rebuild the proportion instead of forcing the arithmetic.",
        ),
        (
            "Proporsiya — ikkita teng nisbat. Ayqash ko'paytirish faqat ikkala nisbatda ot tartibi bir xil bo'lgach qonuniy. Teskari proporsiya ko'paytmasi doimiy: xy = k.",
            "F: a/b = c/d  ⇒  ad = bc",
            "Matnli masalada bo'shliqni har safar bir xil joydagi o'zgaruvchi qilib yozing. Bo'shliqni ko'chirish javobni ag'daradi.",
            "SAY: Chatishtirishdan oldin ikkala nisbatni otlari bilan baland o'qing. Otlar mos kelmasa, hisobni majburlamang — proporsiyani qayta quring.",
        ),
    ),
    "1.8": (
        (
            "Exponent rules rearrange multiplication of the same base. They do not move addition: a² + a³ is not a⁵. When bases differ, factor or rewrite before you combine.",
            "F: aᵐ·aⁿ = aᵐ⁺ⁿ ·  (aᵐ)ⁿ = aᵐⁿ ·  a⁰ = 1 (a ≠ 0)",
            "Negative exponents are reciprocals, not negative numbers. a⁻ⁿ = 1/aⁿ. Students who 'bring the minus down' fail every SAT item that uses them.",
        ),
        (
            "Daraja qoidalari bir xil asosning ko'paytmasini qayta tartiblaydi. Qo'shishni ko'chirmaydi: a² + a³ bu a⁵ emas. Asoslar turlicha bo'lsa, birlashtirishdan oldin ajrating yoki qayta yozing.",
            "F: aᵐ·aⁿ = aᵐ⁺ⁿ ·  (aᵐ)ⁿ = aᵐⁿ ·  a⁰ = 1 (a ≠ 0)",
            "Manfiy daraja — teskari son, manfiy son emas. a⁻ⁿ = 1/aⁿ. Minusni pastga tushiradigan o'quvchi shu mavzudagi har bir SAT savolida yiqiladi.",
        ),
    ),
    "1.9": (
        (
            "A square root asks for the non-negative number whose square is the radicand. √(a²) = |a|, not a, when a might be negative. On the SAT, domain restrictions hide inside radical equations.",
            "Simplifying √(72) = √(36·2) = 6√2 is factoring out perfect squares, not 'dividing by 2 under the root.'",
            "SAY: Before simplifying, ask whether the radicand is a perfect square, a product with a perfect square, or neither.",
        ),
        (
            "Kvadrat ildiz — kvadrati ildiz ostidagi songa teng bo'lgan manfiy bo'lmagan son. a manfiy bo'lishi mumkin bo'lsa √(a²) = |a|, a emas. SAT da soha cheklovi ildizli tenglamalarda yashirinadi.",
            "√(72) = √(36·2) = 6√2 — to'la kvadratlarni ajratish, 'ildiz ostini 2 ga bo'lish' emas.",
            "SAY: Soddalashtirishdan oldin so'rang: ildiz osti to'la kvadratmi, to'la kvadrat ko'paytuvchilimi, yoki yo'qmi?",
        ),
    ),
    "1.10": (
        (
            "Scientific notation is a × 10ᵏ with 1 ≤ |a| < 10. Converting is sliding the decimal and counting the slides as the exponent. Units conversion is the same idea with a conversion factor of 1.",
            "When two scientific numbers multiply, multiply the leading factors and add the exponents, then renormalize if the leading factor leaves the [1, 10) window.",
            "SAY: Write the conversion factor as a fraction equal to 1, with the unwanted unit in the denominator. Cancel units like factors.",
        ),
        (
            "Ilmiy yozuv — a × 10ᵏ, bunda 1 ≤ |a| < 10. Aylantirish — o'nli nuqtani siljitish va siljishlar sonini daraja qilish. Birlik aylantirish — koeffitsienti 1 bo'lgan o'sha g'oya.",
            "Ikki ilmiy son ko'paytirilganda yetakchi omillarni ko'paytiring va darajalarni qo'shing, yetakchi [1, 10) dan chiqsa qayta normallang.",
            "SAY: Aylantirish koeffitsientini 1 ga teng kasr qilib yozing, keraksiz birlik maxrajda. Birliklarni omildek qisqartiring.",
        ),
    ),
    "2.1": (
        (
            "Open the brackets first, then collect. If a minus stands in front of a bracket, write the new signs at once: −2(x − 5) = −2x + 10. This one sign is the most common mistake in the lesson.",
            "The powers must match too. 3x² and 5x² are like terms, 3x² and 5x are not. So 4x² + 5x − x² + 7x = 3x² + 12x, and it stops there.",
            "If the question gives the value of one expression and asks for another, compare them first. When one is a multiple of the other, you do not need x at all.",
            "SAY: Ask the class to test each answer with x = 1. It takes ten seconds and catches a lost sign.",
        ),
        (
            "Avval qavslarni oching, keyin o'xshash hadlarni yig'ing. Qavs oldida minus bo'lsa, yangi ishoralarni darrov yozing: −2(x − 5) = −2x + 10. Bu darsda eng ko'p xato shu ishorada bo'ladi.",
            "Darajalar ham bir xil bo'lishi kerak. 3x² va 5x² — o'xshash hadlar, 3x² va 5x esa yo'q. Shuning uchun 4x² + 5x − x² + 7x = 3x² + 12x, bundan keyin qo'shilmaydi.",
            "Savolda bir ifodaning qiymati berilib, boshqasi so'ralsa, avval ularni solishtiring. Biri ikkinchisining karralisi bo'lsa, x ni topish shart emas.",
            "SAY: Har bir javobni x = 1 bilan tekshirishni so'rang. Bu o'n soniya oladi va yo'qolgan ishorani topadi.",
        ),
    ),
    "2.2": (
        (
            "Use one order for every equation: open the brackets, bring the x terms to one side, bring the numbers to the other, divide. Then check in the original equation, not in a later line.",
            "F: ax + b = cx + d",
            "Such an equation has one solution when a ≠ c. If a = c and b ≠ d, the x terms cancel and a false statement is left, so there is no solution. If a = c and b = d, every number is a solution.",
            "In word problems with two changing amounts, write each as start + rate × time and set them equal. A loss has a negative rate.",
            "SAY: In example 4 let the class try k = 8 and say what happens to x. Then ask what the right side must be for infinitely many solutions.",
        ),
        (
            "Har bir tenglamada bir xil tartibda ishlang: qavslarni oching, x li hadlarni bir tomonga, sonlarni ikkinchi tomonga yig'ing, keyin bo'ling. Tekshirishni oraliq qatorda emas, asl tenglamada qiling.",
            "F: ax + b = cx + d",
            "a ≠ c bo'lsa, bunday tenglamaning bitta yechimi bor. a = c va b ≠ d bo'lsa, x yo'qoladi va noto'g'ri tenglik qoladi, demak yechim yo'q. a = c va b = d bo'lsa, har qanday son yechim bo'ladi.",
            "Ikki miqdor o'zgarayotgan matnli masalada har birini boshlang'ich miqdor + tezlik × vaqt ko'rinishida yozing va tenglang. Miqdor kamaysa, tezlik manfiy.",
            "SAY: 4-misolda sinf k = 8 ni qo'yib ko'rsin va x ga nima bo'lganini aytsin. Keyin so'rang: cheksiz ko'p yechim bo'lishi uchun o'ng tomonda qaysi son turishi kerak?",
        ),
    ),
    "2.3": (
        (
            "Write the common denominator above the equation, then multiply every term by it, including the terms without a fraction. In example 4 the 3 on the right becomes 30.",
            "A fraction bar works like a bracket. In −(x − 3)/5 the minus belongs to the whole numerator, so after multiplying by 10 write −2(x − 3), and only then open the bracket.",
            "When a part of an unknown number is described, call the whole x. One third of it is x/3. The parts together make x, as the bar in the figure shows.",
            "SAY: Ask what 'one fourth' is one fourth of. One fourth of the book and one fourth of the rest give different equations.",
        ),
        (
            "Umumiy maxrajni tenglama ustiga yozing va har bir hadni, kasr bo'lmaganini ham, unga ko'paytiring. 4-misolda o'ng tomondagi 3 soni 30 ga aylanadi.",
            "Kasr chizig'i qavs vazifasini bajaradi. −(x − 3)/5 da minus butun suratga tegishli. Shuning uchun 10 ga ko'paytirgach, avval −2(x − 3) deb yozing, qavsni keyin oching.",
            "Noma'lum sonning qismi haqida gap ketsa, butunni x deb oling. Uning uchdan biri x/3. Qismlar birga x ni beradi, rasmdagi tasmada shu ko'rinadi.",
            "SAY: 'To'rtdan biri' nimaning to'rtdan biri ekanini so'rang. Kitobning to'rtdan biri va qolgan qismning to'rtdan biri har xil tenglama beradi.",
        ),
    ),
    "2.4": (
        (
            "If you do not want to flip the sign, move the x terms to the side where the coefficient stays positive. The answer is the same.",
            "In a double inequality do the same step to all three parts: −3 < 2x + 1 ≤ 9 becomes −4 < 2x ≤ 8 and then −2 < x ≤ 4. Each end keeps its own sign, so check each end separately.",
            "F: at least → ≥,   at most → ≤,   more than → >,   fewer than → <",
            "When the question asks for whole weeks, people or items, think after you divide. 'At least' usually rounds up and 'at most' rounds down. Then test the number and its neighbor.",
            "SAY: When a student flips the sign, ask them to finish the sentence 'I flipped it because...'. The only correct ending is multiplying or dividing by a negative number.",
        ),
        (
            "Belgini almashtirishni xohlamasangiz, x li hadlarni koeffitsient musbat qoladigan tomonga o'tkazing. Javob o'zgarmaydi.",
            "Qo'sh tengsizlikda uchala qismga bir xil amalni bajaring: −3 < 2x + 1 ≤ 9 dan −4 < 2x ≤ 8, keyin −2 < x ≤ 4. Har bir chegaraning o'z belgisi bor, shuning uchun ularni alohida tekshiring.",
            "F: kamida → ≥,   ko'pi bilan → ≤,   dan ko'p → >,   dan kam → <",
            "Savol to'liq hafta, odam yoki buyum sonini so'rasa, bo'lgandan keyin o'ylab ko'ring. 'Kamida' da odatda katta tomonga, 'ko'pi bilan' da kichik tomonga yaxlitlanadi. Keyin topilgan sonni va qo'shnisini tekshiring.",
            "SAY: O'quvchi belgini almashtirsa, 'Men almashtirdim, chunki...' gapini tugatishni so'rang. Yagona to'g'ri davomi: manfiy songa ko'paytirdim yoki bo'ldim.",
        ),
    ),
    "2.5": (
        (
            "Work in four steps. Write what the letter means, with its unit. Turn the sentence into an equation. Solve it. Read the question again and answer exactly what it asks.",
            "F: 5 less than 3x → 3x − 5,   5 more than 3x → 3x + 5,   twice the sum → 2(x + 5)",
            "Consecutive integers are n, n + 1, n + 2. Consecutive even or odd integers are n, n + 2, n + 4. The middle one of three is always the average.",
            "Look for a different first price. '$25 for the first hour and $15 for each additional hour' gives 25 + 15(h − 1), because one hour is already paid.",
            "SAY: Before solving, have students write 'x = ...' in words. If they cannot finish the sentence, the equation will not make sense either.",
        ),
        (
            "To'rt qadamda ishlang. Harf nimani bildirishini birligi bilan yozing. Gapni tenglamaga aylantiring. Yeching. Savolni qayta o'qing va aynan so'ralgan narsaga javob bering.",
            "F: 3x dan 5 ta kam → 3x − 5,   3x dan 5 ta ko'p → 3x + 5,   yig'indining ikki baravari → 2(x + 5)",
            "Ketma-ket butun sonlar: n, n + 1, n + 2. Ketma-ket juft yoki toq sonlar: n, n + 2, n + 4. Uchtasining o'rtanchasi doim ularning o'rtachasiga teng.",
            "Birinchi birlikning narxi boshqacha bo'lishi mumkin. 'Birinchi soat 25, har bir keyingi soat 15 dollar' — bu 25 + 15(h − 1), chunki bir soatning puli to'langan.",
            "SAY: Yechishdan oldin o'quvchilar 'x = ...' ni so'z bilan yozsin. Bu gapni tugata olmasa, tenglama ham to'g'ri chiqmaydi.",
        ),
    ),
    "2.6": (
        (
            "If the equation is not in the form y = mx + b, solve it for y first. In 3x + 4y = 24 the slope is not 3. It is −3/4.",
            "F: parallel: m₁ = m₂,   perpendicular: m₁ × m₂ = −1",
            "For a perpendicular line turn the fraction over and change the sign: from −2 to 1/2, from 3/4 to −4/3. Doing only one of the two is the usual mistake.",
            "In a story the slope is the change per hour, per item or per kilometer, and the y-intercept is the value at the start. To find the start, go back from a known point.",
            "SAY: In example 5 ask for the unit of the slope. 'Centimeters per hour' tells the class what to do next.",
        ),
        (
            "Tenglama y = mx + b ko'rinishida bo'lmasa, avval y ni toping. 3x + 4y = 24 da burchak koeffitsienti 3 emas, −3/4.",
            "F: parallel: m₁ = m₂,   perpendikulyar: m₁ × m₂ = −1",
            "Perpendikulyar chiziq uchun kasrni teskari qiling va ishorasini almashtiring: −2 dan 1/2, 3/4 dan −4/3. Odatiy xato — ikkisidan faqat bittasini bajarish.",
            "Matnli masalada burchak koeffitsienti — bir soatdagi, bir buyumga yoki bir kilometrga to'g'ri keladigan o'zgarish, y o'qi bilan kesishish esa boshlang'ich qiymat. Boshlang'ich qiymatni topish uchun ma'lum nuqtadan orqaga qayting.",
            "SAY: 5-misolda burchak koeffitsientining birligini so'rang. 'Soatiga santimetr' degan javob keyingi qadamni ko'rsatadi.",
        ),
    ),
    "2.7": (
        (
            "Choose the method by looking at the system. If one equation already has x = or y =, substitute. If not, eliminate: multiply so that one letter has opposite coefficients, then add.",
            "Compare the coefficients to count solutions. Same ratio for x and y but a different ratio for the constants: parallel lines, no solution. The same ratio everywhere: one line, infinitely many solutions. Otherwise there is exactly one solution. The figure shows the three cases.",
            "Sometimes the question asks for x + y. Add or subtract the equations first, because the answer may appear at once.",
            "SAY: Multiply every term of the equation, the right side too. Then check the pair in the equation that was not used in the last step.",
        ),
        (
            "Usulni sistemaning ko'rinishiga qarab tanlang. Tenglamalardan birida x = yoki y = tayyor bo'lsa, o'rniga qo'ying. Bo'lmasa, qo'shish usuli: bir harf oldidagi sonlar qarama-qarshi bo'ladigan qilib ko'paytiring va qo'shing.",
            "Yechimlar sonini bilish uchun koeffitsientlarni solishtiring. x va y uchun nisbat bir xil, o'ng tomonda boshqa: chiziqlar parallel, yechim yo'q. Hamma joyda nisbat bir xil: bitta chiziq, cheksiz ko'p yechim. Qolgan hollarda yechim bitta. Rasmda shu uch holat ko'rsatilgan.",
            "Ba'zan savol x + y ni so'raydi. Avval tenglamalarni qo'shib yoki ayirib ko'ring, javob darrov chiqishi mumkin.",
            "SAY: Tenglamaning har bir hadini, o'ng tomonini ham ko'paytiring. Keyin juftni oxirgi qadamda ishlatilmagan tenglamada tekshiring.",
        ),
    ),
    "2.8": (
        (
            "Put the input in brackets every time. For g(x) = 3x + 2, g(a + 1) = 3(a + 1) + 2. For g(x) = x² − x, g(−3) = (−3)² − (−3) = 12.",
            "Work from the inside out in f(g(2)): first find g(2), then put that number into f.",
            "Two values of a linear function are two points of a line. f(2) = 1 and f(6) = 13 are the points (2, 1) and (6, 13), so the slope is 3. Equal steps in x give equal steps in f(x).",
            "In a model such as W(t) = 250 − 15t, the number alone is the starting value and the number next to t is the change for each unit of t. The minus says the amount goes down.",
            "SAY: Say f(4) as 'f of 4' and ask: is 4 the input or the output? In f(x) = 4 it is the other one.",
        ),
        (
            "Qiymatni har safar qavs ichida qo'ying. g(x) = 3x + 2 uchun g(a + 1) = 3(a + 1) + 2. g(x) = x² − x uchun g(−3) = (−3)² − (−3) = 12.",
            "f(g(2)) da ichkaridan boshlang: avval g(2) ni toping, keyin chiqqan sonni f ga qo'ying.",
            "Chiziqli funksiyaning ikki qiymati — chiziqning ikki nuqtasi. f(2) = 1 va f(6) = 13 — (2, 1) va (6, 13) nuqtalar, demak burchak koeffitsienti 3. x teng qadamlar bilan o'zgarsa, f(x) ham teng qadamlar bilan o'zgaradi.",
            "W(t) = 250 − 15t kabi modelda yolg'iz turgan son — boshlang'ich qiymat, t oldidagi son — t ning har bir birligidagi o'zgarish. Minus miqdor kamayishini bildiradi.",
            "SAY: f(4) ni ko'rsatib so'rang: 4 — kirishmi yoki chiqishmi? f(x) = 4 da esa aksincha.",
        ),
    ),
    "3.1": (
        (
            "The square of a sum has three terms, not two: (a + b)² = a² + 2ab + b² and (a − b)² = a² − 2ab + b². The middle term is twice the product. In the figure for (x + 2)(x + 5) it is the two smaller rectangles, 5x and 2x.",
            "SAY: Examples 1 and 2 are quiet work. Do example 4 on the board: circle only the pairs that make x². Example 5 is the exit question.",
            "The degree is the highest power of x. When two polynomials are multiplied, their degrees add: a degree 2 polynomial times a degree 3 polynomial has degree 5. The SAT often asks for one coefficient only. Then find just the pairs that give that power and skip the rest.",
        ),
        (
            "Yig'indining kvadratida ikkita emas, uchta had bor: (a + b)² = a² + 2ab + b² va (a − b)² = a² − 2ab + b². O'rta had — ikkilangan ko'paytma. (x + 2)(x + 5) rasmida bu ikki kichik to'rtburchak: 5x va 2x.",
            "SAY: 1- va 2-misollarni o'quvchilar o'zi ishlaydi. 4-misolni doskada yeching: faqat x² beradigan juftlarni doiraga oling. 5-misol — darsdan chiqish savoli.",
            "Ko'phadning darajasi — x ning eng katta darajasi. Ko'phadlar ko'paytirilganda darajalari qo'shiladi: 2-darajali va 3-darajali ko'phadlarning ko'paytmasi 5-darajali. SAT ko'pincha faqat bitta koeffitsientni so'raydi. Unda o'sha darajani beradigan juftlarnigina toping, qolganini hisoblamang.",
        ),
    ),
    "3.2": (
        (
            "Use the same order every time. First, take out the common factor. Second, if two terms are left, try a difference of squares. Third, if three terms are left, look for two numbers. After each step look inside the brackets again, because 2(x² − 4) still factors.",
            "When the leading coefficient is not 1, multiply a by c. For 3x² − 10x + 8 that is 24. Find two numbers with product 24 and sum −10: −6 and −4. Split the middle term with them and group.",
            "Factors and zeros say the same thing. If x − 4 is a factor, the expression is 0 at x = 4. The SAT uses this to hide a letter: substitute 4 and solve for the letter.",
            "SAY: After factoring, multiply back once. Show example 4 both ways, by substitution and by the pair 4 and 5, and let the class choose.",
        ),
        (
            "Har safar bir xil tartibda ishlang. Birinchi: umumiy ko'paytuvchini chiqaring. Ikkinchi: ikkita had qolsa, kvadratlar ayirmasini sinang. Uchinchi: uchta had qolsa, ikki sonni qidiring. Har qadamdan keyin qavs ichiga yana qarang, chunki 2(x² − 4) yana ajraladi.",
            "Bosh koeffitsient 1 bo'lmasa, a ni c ga ko'paytiring. 3x² − 10x + 8 uchun bu 24. Ko'paytmasi 24, yig'indisi −10 bo'lgan sonlar: −6 va −4. O'rta hadni shular bilan ajratib, guruhlang.",
            "Ko'paytuvchi va nol bitta narsani aytadi. x − 4 ko'paytuvchi bo'lsa, ifoda x = 4 da nolga teng. SAT shu orqali harfni yashiradi: 4 ni o'rniga qo'ying va harfni toping.",
            "SAY: Ajratgach, bir marta qayta ko'paytirib tekshiring. 4-misolni ikki usulda ko'rsating: o'rniga qo'yib va 4 bilan 5 juftidan. Sinf o'ziga qulayini tanlasin.",
        ),
    ),
    "3.3": (
        (
            "Choose the method by looking at the equation. If it is a square equal to a number, take the root: (x − 3)² = 16. If there is no constant term, take out x: x² + 8x = 0 gives x(x + 8) = 0. If small numbers fit, factor. In every other case use the formula.",
            "F: D = b² − 4ac",
            "The figure shows what the discriminant D means. When D > 0 the parabola crosses the x-axis twice, when D = 0 it touches it once, and when D < 0 it never reaches it. So 'exactly one real solution' means D = 0, and 'no real solution' means D < 0.",
            "F: x₁ + x₂ = −b/a,   x₁ × x₂ = c/a",
            "These two facts are Vieta's theorem. If the question asks only for the sum or the product of the solutions, do not solve the equation.",
            "SAY: Before solving, ask which method and why. Example 5 is the exit question: a student who starts the full formula has missed the shortcut.",
        ),
        (
            "Usulni tenglamaning ko'rinishiga qarab tanlang. Kvadrat songa teng bo'lsa, ildiz oling: (x − 3)² = 16. Ozod had bo'lmasa, x ni qavsdan chiqaring: x² + 8x = 0 dan x(x + 8) = 0. Kichik sonlar mos kelsa, ko'paytuvchilarga ajrating. Qolgan hollarda formuladan foydalaning.",
            "F: D = b² − 4ac",
            "Diskriminant D ning ma'nosi rasmda ko'rinadi. D > 0 bo'lsa, parabola x o'qini ikki marta kesadi, D = 0 bo'lsa, bir marta tegadi, D < 0 bo'lsa, yetib bormaydi. Demak 'roppa-rosa bitta haqiqiy yechim' degani D = 0, 'haqiqiy yechim yo'q' degani D < 0.",
            "F: x₁ + x₂ = −b/a,   x₁ × x₂ = c/a",
            "Bu ikki tenglik — Viyet teoremasi. Savol faqat yechimlar yig'indisi yoki ko'paytmasini so'rasa, tenglamani yechib o'tirmang.",
            "SAY: Yechishdan oldin so'rang: qaysi usul va nega? 5-misol — darsdan chiqish savoli: to'liq formulani boshlagan o'quvchi qisqa yo'lni ko'rmagan bo'ladi.",
        ),
    ),
    "3.4": (
        (
            "Each form of the equation shows something at once. Standard form y = ax² + bx + c shows the y-intercept c. Factored form y = a(x − p)(x − q) shows the zeros p and q. Vertex form y = a(x − h)² + k shows the vertex (h, k). Choose the form that shows what the question asks for.",
            "To get vertex form, complete the square: take half of b, square it, and split the constant. x² − 6x + 11 = (x² − 6x + 9) + 2 = (x − 3)² + 2.",
            "In a word problem the x-coordinate of the vertex is when, and the y-coordinate is how much. 'When is the ball highest?' asks for the time. 'How high does it go?' asks for the height.",
            "SAY: Sketch a small parabola and mark the vertex before computing. In example 4 ask two questions, when and how high, so the class hears the difference.",
        ),
        (
            "Tenglamaning har bir ko'rinishi biror narsani darrov ko'rsatadi. y = ax² + bx + c — y o'qini kesish nuqtasi c ni. y = a(x − p)(x − q) — nollar p va q ni. y = a(x − h)² + k — uch (h, k) ni. Savol nimani so'rasa, shuni ko'rsatadigan ko'rinishni tanlang.",
            "Uchni ko'rsatadigan ko'rinishga o'tish uchun to'la kvadrat ajrating: b ning yarmini oling, kvadratga ko'taring va ozod hadni bo'ling. x² − 6x + 11 = (x² − 6x + 9) + 2 = (x − 3)² + 2.",
            "Matnli masalada uchning x-koordinatasi — qachon, y-koordinatasi — qancha. 'To'p qachon eng baland bo'ladi?' vaqtni so'raydi. 'Qancha balandlikka chiqadi?' balandlikni so'raydi.",
            "SAY: Hisoblashdan oldin kichik parabola chizib, uchini belgilang. 4-misolda ikki savol bering: qachon va qancha. Sinf farqini eshitsin.",
        ),
    ),
    "3.5": (
        (
            "'True for all values of x' means the two sides are the same polynomial. Then the coefficients of x match and the constants match. This turns one line with a letter k into a short equation for k.",
            "To add fractions with letters, do what you do with numbers: common denominator, multiply each numerator, add. Keep each numerator in parentheses, because 2(x − 1) is 2x − 2, not 2x − 1.",
            "If the choices look different, put a simple number such as x = 2 into the question and into every choice. A choice with a different value is wrong. A choice with the same value is only possible, so if two are left, try another number.",
            "SAY: State the excluded value whenever you cancel. In example 5 let one half of the class add the fractions and the other half test x = 0, then compare.",
        ),
        (
            "'x ning barcha qiymatlarida to'g'ri' degani ikki tomon bitta ko'phad ekanini bildiradi. Unda x oldidagi koeffitsientlar ham, o'zgarmas hadlar ham teng. Shunda k harfli uzun tenglikdan k uchun qisqa tenglama chiqadi.",
            "Harfli kasrlarni qo'shishda sonlardagi kabi ishlang: umumiy maxraj, har bir suratni ko'paytirish, qo'shish. Suratni qavsda saqlang, chunki 2(x − 1) = 2x − 2, 2x − 1 emas.",
            "Variantlar har xil ko'rinsa, savolga ham, har bir variantga ham oddiy son qo'ying, masalan x = 2. Qiymati boshqa chiqqan variant noto'g'ri. Qiymati bir xil chiqqani esa faqat ehtimol, shuning uchun ikkitasi qolsa, yana bir son sinang.",
            "SAY: Qisqartirganda mumkin bo'lmagan qiymatni aytib o'ting. 5-misolda sinfning yarmi kasrlarni qo'shsin, yarmi x = 0 ni qo'yib ko'rsin, keyin solishtiring.",
        ),
    ),
    "3.6": (
        (
            "Work in four steps. Write the excluded values. Multiply every term by the common denominator. Solve the equation you get. Cross out any solution that is excluded. Sometimes nothing is left, and then the answer is 'no solution'.",
            "When one fraction equals one fraction, cross-multiply: 5/(x + 1) = 3/(x − 1) gives 5(x − 1) = 3(x + 1). If there is a third term, cross-multiplying does not work. Multiply every term by the common denominator instead.",
            "In work problems add rates, not hours. A pipe that needs 10 hours fills 1/10 of the tank in one hour. Together: 1/10 + 1/x = 1/6. The time together is always shorter than each time alone, which is a fast check of the answer.",
            "SAY: Factor every denominator before naming the common one. In example 4 let the class find x = 2 first, then ask them to substitute it.",
        ),
        (
            "To'rt qadamda ishlang. Mumkin bo'lmagan qiymatlarni yozing. Har bir hadni umumiy maxrajga ko'paytiring. Chiqqan tenglamani yeching. Mumkin bo'lmagan yechimni o'chiring. Ba'zan hech narsa qolmaydi, unda javob — 'yechim yo'q'.",
            "Bir kasr bir kasrga teng bo'lsa, ayqash ko'paytiring: 5/(x + 1) = 3/(x − 1) dan 5(x − 1) = 3(x + 1). Uchinchi had bo'lsa, ayqash ko'paytirish ishlamaydi. Unda har bir hadni umumiy maxrajga ko'paytiring.",
            "Birga ishlash masalalarida soatlarni emas, bir soatdagi ishni qo'shing. 10 soatda to'ldiradigan quvur bir soatda idishning 1/10 qismini to'ldiradi. Birga: 1/10 + 1/x = 1/6. Birgalikdagi vaqt har birining vaqtidan doim kichik — javobni shu bilan tez tekshiring.",
            "SAY: Umumiy maxrajni aytishdan oldin har bir maxrajni ko'paytuvchilarga ajrating. 4-misolda sinf avval x = 2 ni topsin, keyin uni o'rniga qo'yib ko'rishni so'rang.",
        ),
    ),
    "3.7": (
        (
            "Isolate the root before squaring. In √(x + 7) − 1 = x first write √(x + 7) = x + 1. If you square with the −1 still on the left, a root stays in the middle term and the equation gets harder.",
            "The figure shows where the extra root comes from. Squaring joins y = √(2x + 3) and y = −√(2x + 3) into one curve. The line y = x meets the upper part at x = 3 and the lower part at x = −1. Only the upper part belongs to our equation.",
            "Read a rational exponent in parts: the denominator is the root, the numerator is the power, and a minus means the reciprocal. Once every root is written as a power, the usual exponent rules work: multiplying adds exponents, dividing subtracts them.",
            "SAY: After squaring, write 'check in the original' as its own line. In example 4 ask who kept −3 and let that student do the check on the board.",
        ),
        (
            "Kvadratga ko'tarishdan oldin ildizni yolg'iz qoldiring. √(x + 7) − 1 = x da avval √(x + 7) = x + 1 deb yozing. −1 chapda turgan holda kvadratga ko'tarsangiz, o'rta hadda ildiz qoladi va tenglama qiyinlashadi.",
            "Chet ildiz qayerdan chiqishi rasmda ko'rinadi. Kvadratga ko'tarish y = √(2x + 3) va y = −√(2x + 3) ni bitta egri chiziqqa birlashtiradi. y = x chizig'i yuqori qismni x = 3 da, pastki qismni x = −1 da kesadi. Bizning tenglamamizga faqat yuqori qism tegishli.",
            "Kasr darajani qismlab o'qing: maxraj — ildiz, surat — daraja, minus — teskari son. Hamma ildizlar daraja qilib yozilgach, odatdagi qoidalar ishlaydi: ko'paytirishda ko'rsatkichlar qo'shiladi, bo'lishda ayiriladi.",
            "SAY: Kvadratga ko'targach, 'asl tenglamada tekshirish' ni alohida qator qilib yozing. 4-misolda −3 ni kim qoldirganini so'rang va tekshiruvni doskada o'sha o'quvchi bajarsin.",
        ),
    ),
    "3.8": (
        (
            "Ask one question first: does the amount change by the same number or by the same percent? The same number each time is linear: 100, 200, 300, 400. The same factor each time is exponential: 100, 200, 400, 800. The left graph in the figure shows both.",
            "Turn a percent into a factor. Growth of 5% multiplies by 1.05, a loss of 15% multiplies by 0.85. The factor is what stays, not what is lost.",
            "F: y = a × (1 + r)^t   (growth),   y = a × (1 − r)^t   (decrease)",
            "A line and a parabola can meet at two points, at one point, or not at all. Set the two expressions equal and solve the quadratic. Then read the question again: it may ask for x, for y, or only for the number of points. In Desmos you can draw both graphs and click the point.",
            "SAY: Name the yearly factor before writing the function. If a student says 'minus 15%', ask how many percent are left.",
        ),
        (
            "Avval bitta savol bering: miqdor har safar bir xil songa o'zgaryaptimi yoki bir xil foizga? Bir xil songa — chiziqli: 100, 200, 300, 400. Bir xil songa ko'paytirilsa — eksponensial: 100, 200, 400, 800. Rasmning chap tomonida ikkalasi ham bor.",
            "Foizni ko'paytuvchiga aylantiring. 5% o'sish 1.05 ga ko'paytiradi, 15% kamayish 0.85 ga ko'paytiradi. Ko'paytuvchi — yo'qolgan qism emas, qolgan qism.",
            "F: y = a × (1 + r)^t   (o'sish),   y = a × (1 − r)^t   (kamayish)",
            "To'g'ri chiziq va parabola ikki nuqtada, bitta nuqtada kesishishi yoki umuman kesishmasligi mumkin. Ikki ifodani tenglang va kvadrat tenglamani yeching. Keyin savolni qayta o'qing: u x ni, y ni yoki faqat nuqtalar sonini so'rashi mumkin. Desmos'da ikkala grafikni chizib, nuqtani bosish ham mumkin.",
            "SAY: Funksiyani yozishdan oldin yillik ko'paytuvchini ayting. O'quvchi '15% minus' desa, necha foiz qolganini so'rang.",
        ),
    ),
    "4.1": (
        (
            "Contextual ratios hide inside recipes, maps, mixtures, and rates. Write the nouns in the fraction before the numbers. A correct computation with swapped nouns is still wrong.",
            "Proportions in context obey the same cross-multiply rule, but units must cancel. Keep unit labels in the fraction until they cancel — they are part of the algebra.",
            "SAY: Cover the numbers and read only the nouns. If the student cannot say the ratio in words, they are not ready for the digits.",
        ),
        (
            "Kontekstdagi nisbatlar retsept, xarita, aralashma va tezlik ichida yashirinadi. Sonlardan oldin kasrga otlarni yozing. Otlar almashtirilgan to'g'ri hisob ham noto'g'ri.",
            "Kontekstdagi proporsiyalar o'sha ayqash ko'paytirish qoidasiga bo'ysinadi, lekin birliklar qisqarishi kerak. Birlik yorliqlarini qisqarguncha kasrda saqlang — ular algebraning qismi.",
            "SAY: Sonlarni yoping va faqat otlarni o'qing. O'quvchi nisbatni so'zda ayta olmasa, raqamlarga hali erta.",
        ),
    ),
    "4.2": (
        (
            "Tables and graphs are compressed stories. Read the axis labels and the units before you read any number. A slope taken from a graph is rise/run in those units.",
            "When two rows of a table give a rate, use those two rows — do not invent a third. Extrapolation past the table needs an explicit model the stem must justify.",
            "SAY: Point with a finger to the exact cell or tick mark you will use. Vague pointing produces vague arithmetic.",
        ),
        (
            "Jadval va grafik — qisqargan hikoyalar. Har qanday songa qaraguncha o'q yorliqlari va birliklarni o'qing. Grafikdan olingan burchak koeffitsienti — shu birliklardagi Δy/Δx.",
            "Jadvalning ikki qatori tezlik bersa, o'sha ikkisini ishlating — uchinchisini o'ylab topmang. Jadvaldan tashqariga ekstrapolyatsiya uchun savol asoslagan aniq model kerak.",
            "SAY: Ishlatadigan katak yoki belgini barmoq bilan ko'rsating. Noaniq ko'rsatish noaniq hisob beradi.",
        ),
    ),
    "4.3": (
        (
            "Mean is the balance point (sum divided by count). Median is the middle after sorting. Mode is the most frequent value. Range is max minus min. Outliers pull the mean harder than the median.",
            "When a stem asks which measure changes, rebuild only that measure. Students who recompute everything waste time and introduce new errors.",
            "SAY: Sort the list on paper even when it 'looks sorted.' The median error is almost always an unsorted list.",
        ),
        (
            "O'rta arifmetik — muvozanat nuqtasi (yig'indi / soni). Mediana — tartiblangandan keyingi o'rta. Moda — eng ko'p uchraydigan. Qamrov — max minus min. Ajralib turuvchilar o'rtani medianaga qaraganda kuchliroq tortadi.",
            "Savol qaysi o'lchov o'zgarishini so'rasa, faqat shuni qayta hisoblang. Hammasini qayta qiladigan o'quvchi vaqt yo'qotadi va yangi xato kiritadi.",
            "SAY: Ro'yxat 'tartibli' ko'rinsa ham qog'ozda tartiblang. Mediana xatosi deyarli har doim tartiblanmagan ro'yxat.",
        ),
    ),
    "4.4": (
        (
            "A scatterplot shows association, not automatic causation. A line of best fit summarizes a linear trend; residual is actual y minus predicted y. Positive association rises together; negative falls as the other rises.",
            "Extrapolation beyond the cloud of points is weaker than interpolation inside it. The SAT often asks which claim the scatterplot supports — stay inside what the points show.",
            "SAY: Trace the cloud with a finger before you draw a fit line. The shape tells you whether a line is honest.",
        ),
        (
            "Sochilma diagramma bog'liqlikni ko'rsatadi, avtomatik sababni emas. Eng mos chiziq chiziqli tendentsiyani qisqacha ifodalaydi; qoldiq — haqiqiy y minus bashorat y. Musbat bog'liqlik birga o'sadi; manfiy biri o'sganda ikkinchisi kamayadi.",
            "Nuqtalar bulutidan tashqariga ekstrapolyatsiya ichidagi interpolatsiyadan zaifroq. SAT ko'pincha sochilma qaysi da'voni qo'llab-quvvatlashini so'raydi — nuqtalar ko'rsatganidan chiqmang.",
            "SAY: Mos chiziq chizishdan oldin bulutni barmoq bilan kuzating. Shakl chiziq rostgo'ymi yoki yo'qmi aytadi.",
        ),
    ),
    "4.5": (
        (
            "Probability of an event is favorable outcomes over total equally likely outcomes, when that model applies. Independent events multiply; mutually exclusive events add (and cannot both happen).",
            "F: P(A or B) = P(A) + P(B) − P(A and B)",
            "Conditional language ('given that') restricts the denominator to the given group. Re-read the table headers before you divide.",
        ),
        (
            "Hodisa ehtimolligi — model mos kelganda qulay natijalarning barcha teng ehtimolli natijalarga nisbati. Mustaqil hodisalar ko'payadi; bir-birini istisno qiluvchilar qo'shiladi (va ikkalasi birga bo'lmaydi).",
            "F: P(A yoki B) = P(A) + P(B) − P(A va B)",
            "Shartli til ('agar ... berilgan') maxrajni berilgan guruhga qisqartiradi. Bo'lishdan oldin jadval sarlavhalarini qayta o'qing.",
        ),
    ),
    "4.6": (
        (
            "A sample estimates a population; a margin of error sketches a plausible range around that estimate. Claims that leap from sample to 'every' or 'proves' go beyond what the data support.",
            "Larger random samples tend to shrink margin of error; biased samples do not become honest by growing. The SAT tests whether you notice the bias, not whether you compute a fancy interval.",
            "SAY: Rewrite the claim in one cautious sentence before judging it. Caution is the skill being scored.",
        ),
        (
            "Tanlanma populyatsiyani baholaydi; xato chegarasi shu baho atrofida ehtimoliy oralik chizadi. Tanlanmadan 'har bir' yoki 'isbotlaydi' ga sakragan da'volar ma'lumot ko'tara oladiganidan oshadi.",
            "Kattaroq tasodifiy tanlanmalar xato chegarasini kichraytirishga moyil; tarafkash tanlanma kattalashib rostgo'y bo'lmaydi. SAT tarafkashlikni sezishingizni sinaydi, murakkab interval hisoblashingizni emas.",
            "SAY: Da'voni baholashdan oldin ehtiyotkor bitta gap bilan qayta yozing. Ehtiyot — baholanayotgan mahorat.",
        ),
    ),
    "5.1": (
        (
            "Name the relation before you write a number. Equal: vertical, corresponding, alternate interior angles. Sum of 180°: neighbors on a line, interior angles on the same side of the transversal, the three angles of a triangle. In the figure every angle is either 60° or 120°.",
            "F: sum of the interior angles of an n-gon = (n − 2) × 180°",
            "The exterior angles of any polygon add to 360°. For a regular polygon this is the faster way: 360/n is one exterior angle, and 180 minus it is the interior angle.",
            "SAY: Mark the parallel lines with arrows first. If the question does not say the lines are parallel, the equal angles are not given. Example 5 is the exit question.",
        ),
        (
            "Son yozishdan oldin burchaklar qanday bog'langanini ayting. Teng bo'ladiganlari: vertikal, mos va ichki almashinuvchi burchaklar. Yig'indisi 180° bo'ladiganlari: to'g'ri chiziqdagi qo'shni burchaklar, ichki bir tomonlama burchaklar, uchburchakning uch burchagi. Rasmda har bir burchak yo 60°, yo 120°.",
            "F: n burchakli ko'pburchakning ichki burchaklari yig'indisi = (n − 2) × 180°",
            "Har qanday qavariq ko'pburchakning tashqi burchaklari yig'indisi 360°. Muntazam ko'pburchakda shu yo'l tezroq: 360/n — bitta tashqi burchak, 180 dan uni ayirsangiz, ichki burchak chiqadi.",
            "SAY: Avval parallel chiziqlarni strelka bilan belgilang. Savolda chiziqlar parallel deyilmagan bo'lsa, burchaklar teng deb bo'lmaydi. 5-misol — darsdan chiqish savoli.",
        ),
    ),
    "5.2": (
        (
            "Two equal angles are enough: if two angles of one triangle equal two angles of another, the triangles are similar. This happens most often with a line parallel to one side, as in the figure, and with shadows.",
            "Write the vertices in matching order. Triangle ADE ~ triangle ABC means A with A, D with B, E with C. Then AD goes with AB, not with DB.",
            "F: lengths × k,   areas × k²",
            "SAY: Draw the small triangle again next to the big one. Most mistakes in example 2 come from using DB = 2 as a side.",
        ),
        (
            "Ikki burchakning tengligi yetarli: bir uchburchakning ikki burchagi ikkinchisining ikki burchagiga teng bo'lsa, uchburchaklar o'xshash. Bu ko'pincha rasmdagidek bir tomonga parallel chiziq o'tkazilganda va soya masalalarida uchraydi.",
            "Uchlarni mos tartibda yozing. ADE ~ ABC degani A ga A, D ga B, E ga C mos. Unda AD ga DB emas, AB mos keladi.",
            "F: uzunlik × k,   yuza × k²",
            "SAY: Kichik uchburchakni kattasining yoniga alohida qayta chizing. 2-misoldagi xatolarning ko'pi DB = 2 ni tomon deb olishdan chiqadi.",
        ),
    ),
    "5.3": (
        (
            "Choose the tool by what is given. Two sides: use a² + b² = c². One side and an angle of 30°, 45° or 60°: use the special triangle. Both triangles are on the reference sheet, so do not memorize decimals.",
            "In a 30-60-90 triangle first find the short leg x, opposite 30°. If the hypotenuse is given, halve it. If the long leg is given, divide by √3. Everything else follows from x.",
            "Right triangles hide in other questions: the distance between two points, the height of an equilateral triangle, the diagonal of a rectangle, a ladder against a wall. Draw the right angle and mark the hypotenuse.",
            "SAY: Ask for the hypotenuse before any calculation. If the answer for a leg is longer than the hypotenuse, something is wrong.",
        ),
        (
            "Usulni berilganiga qarab tanlang. Ikki tomon berilsa, a² + b² = c². Bitta tomon va 30°, 45° yoki 60° burchak berilsa, maxsus uchburchak. Ikkala uchburchak ham formulalar varag'ida bor, o'nli kasrlarni yodlash shart emas.",
            "30-60-90 uchburchakda avval 30° qarshisidagi qisqa katet x ni toping. Gipotenuza berilsa, ikkiga bo'ling. Uzun katet berilsa, √3 ga bo'ling. Qolgani x dan chiqadi.",
            "To'g'ri burchakli uchburchak boshqa savollarda yashiringan bo'ladi: ikki nuqta orasidagi masofa, teng tomonli uchburchakning balandligi, to'rtburchakning diagonali, devorga suyangan narvon. To'g'ri burchakni chizib, gipotenuzani belgilang.",
            "SAY: Hisoblashdan oldin gipotenuza qaysi tomon ekanini so'rang. Katet gipotenuzadan uzun chiqsa, demak xato bor.",
        ),
    ),
    "5.4": (
        (
            "If one ratio is given, draw the triangle and find the third side with the Pythagorean theorem. Then every other ratio can be read from the picture. For tan A = 8/15 the sides are 8, 15 and 17.",
            "The ratios do not depend on the size of the triangle. sin A = 5/13 is true for 5 and 13, for 10 and 26, and for every similar triangle. So similar triangles have the same sine, cosine and tangent.",
            "A quick check: sine and cosine of an acute angle are always between 0 and 1. Tangent can be larger than 1.",
            "SAY: Put a finger on the angle, then name opposite, adjacent and hypotenuse. If the student moves to the other acute angle, opposite and adjacent change places.",
        ),
        (
            "Bitta nisbat berilsa, uchburchak chizing va uchinchi tomonni Pifagor teoremasi bilan toping. Shundan keyin qolgan nisbatlarni rasmdan o'qiysiz. tan A = 8/15 uchun tomonlar 8, 15 va 17.",
            "Nisbat uchburchakning o'lchamiga bog'liq emas. sin A = 5/13 tengligi 5 va 13 uchun ham, 10 va 26 uchun ham, har bir o'xshash uchburchak uchun ham to'g'ri. Demak o'xshash uchburchaklarda sinus, kosinus va tangens bir xil.",
            "Tez tekshiruv: o'tkir burchakning sinusi va kosinusi doim 0 bilan 1 orasida. Tangens esa 1 dan katta ham bo'la oladi.",
            "SAY: Barmog'ingizni burchakka qo'ying, keyin qarama-qarshi, yondosh va gipotenuzani ayting. Ikkinchi o'tkir burchakka o'tilsa, qarama-qarshi va yondosh katetlar o'rin almashadi.",
        ),
    ),
    "5.5": (
        (
            "Any side of a triangle can be the base, but then the height must be the one drawn to that side. In the figure h is drawn as a dashed line, because it is often not a side of the shape at all.",
            "For an unusual shape there are two ways: split it into simple parts and add, or take a larger simple shape and subtract. Do it both ways once, as in example 2, and see that the answers agree.",
            "If all lengths are multiplied by k, the area is multiplied by k². If only the length of a rectangle is doubled, the area only doubles.",
            "SAY: Say the name of the formula before using numbers. In example 4 ask first: what is the radius? The number 10 is the side of the square, not the radius.",
        ),
        (
            "Uchburchakning istalgan tomoni asos bo'la oladi, lekin balandlik aynan shu tomonga tushirilgan bo'lishi kerak. Rasmda h punktir bilan chizilgan, chunki u ko'pincha shaklning tomoni emas.",
            "Murakkab shakl uchun ikki yo'l bor: oddiy bo'laklarga ajratib qo'shish yoki kattaroq oddiy shakldan ayirish. 2-misoldagi kabi bir marta ikkala yo'lda ham hisoblab, javoblar bir xil chiqishini ko'ring.",
            "Hamma uzunliklar k ga ko'paytirilsa, yuza k² ga ko'paytiriladi. To'g'ri to'rtburchakning faqat uzunligi ikki baravar oshirilsa, yuzasi ham faqat ikki baravar oshadi.",
            "SAY: Sonlarni qo'yishdan oldin formulaning nomini ayting. 4-misolda avval so'rang: radius necha? 10 — kvadratning tomoni, radius emas.",
        ),
    ),
    "5.6": (
        (
            "First decide which kind of solid it is. Same shape from bottom to top, such as a box, prism or cylinder: base area times height. A solid with a point, such as a cone or pyramid: one third of that.",
            "In 'by what number is the volume multiplied' questions no lengths are needed. The radius of a cylinder or cone counts twice, because it is squared. The height counts once. In a sphere the radius counts three times.",
            "When something is melted, poured or filled, the volume stays the same. Write 'first volume = second volume' and solve for the missing length. π usually cancels.",
            "SAY: Ask two questions before the formula: does it have a point, and is this number a radius or a diameter? Units must match too: change meters to centimeters before you cube.",
        ),
        (
            "Avval jism qaysi turdan ekanini aniqlang. Pastdan tepagacha bir xil bo'lsa (quti, prizma, silindr): asos yuzi marta balandlik. Uchi bo'lsa (konus, piramida): shuning uchdan biri.",
            "'Hajm qaysi songa ko'paytiriladi' degan savolda uzunliklar kerak emas. Silindr va konusda radius ikki marta hisobga olinadi, chunki u kvadratda. Balandlik bir marta. Sharda esa radius uch marta.",
            "Biror narsa eritilsa, quyilsa yoki to'ldirilsa, hajm o'zgarmaydi. 'Birinchi hajm = ikkinchi hajm' deb yozing va noma'lum uzunlikni toping. π ko'pincha qisqarib ketadi.",
            "SAY: Formuladan oldin ikki savol bering: jismning uchi bormi va bu son radiusmi yoki diametrmi? Birliklar ham bir xil bo'lsin: kubga ko'tarishdan oldin metrni santimetrga aylantiring.",
        ),
    ),
    "5.7": (
        (
            "An arc, a sector and a central angle are the same fraction of the circle. Write this once and use it for every question of this kind.",
            "F: angle/360° = arc/(2πr) = sector/(πr²)",
            "In radians the full turn is 2π, and the arc is simply r × θ. For radius 9 and angle 2π/3 it is 6π.",
            "If the circle equation is written without brackets, complete the square for x and for y. Whatever you add on the left, add on the right too. Only then read the center and take the root for the radius.",
            "SAY: Ask what fraction of the circle it is before any formula. In example 4 let the class add 16 and 25 on both sides aloud.",
        ),
        (
            "Yoy, sektor va markaziy burchak — aylananing bir xil qismi. Shuni bir marta yozing va bunday savollarning hammasida ishlating.",
            "F: burchak/360° = yoy/(2πr) = sektor/(πr²)",
            "Radianda to'liq aylanish 2π, yoy uzunligi esa r × θ. Radius 9 va burchak 2π/3 bo'lsa, yoy 6π.",
            "Aylana tenglamasi qavssiz berilsa, x uchun ham, y uchun ham to'la kvadrat ajrating. Chap tomonga nima qo'shsangiz, o'ng tomonga ham shuni qo'shing. Shundan keyingina markazni o'qing va radius uchun ildiz oling.",
            "SAY: Formuladan oldin bu aylananing qaysi qismi ekanini so'rang. 4-misolda sinf ikki tomonga 16 va 25 qo'shilishini ovoz chiqarib aytsin.",
        ),
    ),
    "6.1": (
        (
            "The Digital SAT Math section is two modules of 22 questions and 35 minutes each, with no break between them; the second module adapts to how the first one went. Timing is a resource: easy points first, marked skips second, stubborn algebra last inside a module.",
            "Desmos is available; it does not replace reading. A perfect graph of the wrong equation scores zero. Use the grid to check, not to avoid thinking.",
            "SAY: After a practice module, ask only one timing question: where did the clock actually hurt? Fix that slice next, not 'everything.'",
        ),
        (
            "Raqamli SAT Math bo'limi — har biri 22 savol va 35 daqiqalik ikki modul, oralarida tanaffus yo'q; ikkinchi modul birinchisining natijasiga moslashadi. Vaqt — resurs: avval oson ballar, keyin belgilangan o'tkazishlar, modul ichida qaysar algebra oxirida.",
            "Desmos bor; u o'qishning o'rnini bosmaydi. Noto'g'ri tenglamaning mukammal grafigi nol beradi. To'rni tekshirish uchun ishlating, o'ylashdan qochish uchun emas.",
            "SAY: Mashq modulidan keyin faqat bitta vaqt savolini bering: soat qayerda haqiqatan og'ritdi? Keyin 'hammasini' emas, o'sha bo'lakni tuzating.",
        ),
    ),
    "6.2": (
        (
            "SAT English hides the math target in ordinary nouns: 'how many more,' 'in terms of,' 'which could be,' 'closest to.' Translate the phrase before you touch algebra.",
            "Build a two-column habit: left side the English chunk, right side the math chunk. When the columns disagree, the student guessed.",
            "SAY: Make the student point to the exact words that become the equation. If they point at empty air, the stem was never read.",
        ),
        (
            "SAT inglizchasi matematik nishonni oddiy otlarda yashiradi: 'how many more,' 'in terms of,' 'which could be,' 'closest to.' Algebraga tegishdan oldin iborani tarjima qiling.",
            "Ikki ustun odati: chapda inglizcha bo'lak, o'ngda matematik bo'lak. Ustunlar mos kelmasa, o'quvchi taxmin qilgan.",
            "SAY: O'quvchi tenglamaga aylanadigan aniq so'zlarni ko'rsatsin. Bo'sh havoga ko'rsatasa, savol umuman o'qilmagan.",
        ),
    ),
    "6.3": (
        (
            "Hand work builds the model; Desmos checks or solves the graph you already named. Entering a cloud of points without an equation is not a strategy — it is hope.",
            "Good Desmos habits: one equation per line, zoom until the feature you care about fills the view, use a table when the stem gives discrete inputs.",
            "SAY: Require a handwritten equation before the laptop opens. The hand commits; the screen verifies.",
        ),
        (
            "Qo'l ishi modelni quradi; Desmos siz allaqachon nomlagan grafikni tekshiradi yoki yechadi. Tenglamasiz nuqtalar bulutini kiritish — strategiya emas, umid.",
            "Yaxshi Desmos odati: har qatorda bitta tenglama, sizni qiziqtirgan qism ekranni to'ldirguncha zum qiling, savol diskret kirish bersa jadval ishlating.",
            "SAY: Noutbuk ochilishidan oldin qo'lda yozilgan tenglamani talab qiling. Qo'l majburlaydi; ekran tasdiqlaydi.",
        ),
    ),
    "6.4": (
        (
            "Traps are reusable: wrong noun, unsimplified fraction, sign flip on inequality, canceled terms instead of factors, percent of the new instead of the old. The error log turns a trap into a named enemy.",
            "Each log row needs a date, a topic, what you did, the right idea, and a retest date. Without the retest date, the log is a diary, not a tool.",
            "SAY: Start the next lesson with one log row, not a new lecture. Repair beats coverage when the exam is near.",
        ),
        (
            "Tuzoqlar qayta ishlatiladi: noto'g'ri ot, qisqartirilmagan kasr, tengsizlikda ishora ag'darilishi, omil o'rniga hadlarni o'chirish, eski o'rniga yangining foizi. Xato daftari tuzoqni nomli dushmanga aylantiradi.",
            "Har bir qatorda sana, mavzu, nima qilganingiz, to'g'ri g'oya va qayta sinov sanasi bo'lishi kerak. Qayta sinov sanasisiz daftar — kundalik, asbob emas.",
            "SAY: Keyingi darsni yangi ma'ruza bilan emas, bitta daftar qatori bilan boshlang. Imtihon yaqinida tuzatish qamrovdan ustun.",
        ),
    ),
}


def depth_for(code: str) -> tuple[tuple[str, ...], tuple[str, ...]]:
    return DEPTH.get(code, ((), ()))
