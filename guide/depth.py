"""Extra teaching depth appended to every lesson explanation.

These blocks sit after the core explain text. They keep the bilingual
rhythm: English first in the EN stream, Uzbek first in the UZ stream.
"""

from __future__ import annotations

# code -> (english paragraphs, uzbek paragraphs)
DEPTH: dict[str, tuple[tuple[str, ...], tuple[str, ...]]] = {
    "0.1": (
        (
            "Before you compute, decide which operation the words ask for. 'Of' means multiply, 'how many fit' means divide, 'in all' means add, and 'left' means subtract.",
            "Watch the whole that a fraction belongs to. '1/4 of the remaining money' is 1/4 of a smaller number, not of the budget. Drawing a grid, as in the figure, makes this clear.",
            "To compare two fractions, write them with a common denominator. For negative fractions the order turns around: −3/4 is less than −1/2.",
            "SAY: Keep the common denominator written until the student gets three problems right in a row. Then let them do it mentally.",
        ),
        (
            "Hisoblashdan oldin so'zlar qaysi amalni so'rayotganini aniqlang. 'Sonning qismi' — ko'paytirish, 'nechta sig'adi' — bo'lish, 'jami' — qo'shish, 'qoldi' — ayirish.",
            "Kasr qaysi butunga tegishli ekaniga qarang. 'Qolgan pulning 1/4 qismi' butun byudjetdan emas, undan kichikroq sondan olinadi. Rasmdagidek kataklar chizsangiz, bu aniq ko'rinadi.",
            "Ikki kasrni solishtirish uchun ularni umumiy maxrajga keltiring. Manfiy kasrlarda tartib teskari: −3/4 soni −1/2 dan kichik.",
            "SAY: O'quvchi ketma-ket uchta misolni to'g'ri yechguncha umumiy maxrajni yozib tursin. Keyin og'zaki bajarishi mumkin.",
        ),
    ),
    "1.1": (
        (
            "F: a − (−b) = a + b,   a + (−b) = a − b",
            "Clean the double signs before you compute. After that only additions and subtractions are left, and you go from left to right.",
            "Read |x − 3| = 5 as 'x is 5 away from 3'. That gives two answers, 3 + 5 and 3 − 5. The equation |x + 4| = 3 is the same idea, because x + 4 = x − (−4): the center is −4.",
            "In a story, up, gain and deposit are plus; down, loss and withdrawal are minus. Write the whole story as one expression and then compute.",
            "SAY: Ask out loud: distance from what to what? If the student cannot name both endpoints, it is too early to compute.",
        ),
        (
            "F: a − (−b) = a + b,   a + (−b) = a − b",
            "Hisoblashdan oldin qo'sh ishoralarni soddalashtiring. Shundan keyin faqat qo'shish va ayirish qoladi, ularni chapdan o'ngga bajarasiz.",
            "|x − 3| = 5 ni 'x soni 3 dan 5 birlik uzoqda' deb o'qing. Bundan ikki javob chiqadi: 3 + 5 va 3 − 5. |x + 4| = 3 ham shunday, chunki x + 4 = x − (−4): markaz −4 da.",
            "Matnli masalada ko'tarilish va kirim — plyus, pasayish va chiqim — minus. Butun masalani bitta ifoda qilib yozing, keyin hisoblang.",
            "SAY: Baland ovozda so'rang: qayerdan qayergacha masofa? O'quvchi ikkala uchini ayta olmasa, hisoblashga hali erta.",
        ),
    ),
    "1.2": (
        (
            "Multiplication does not come before division. They have the same rank, so take them in the order they are written: 12 ÷ 4 × 3 = 9, not 1. Addition and subtraction work the same way.",
            "When you put a negative number in place of a letter, use brackets. (−3)² = 9, but −3² = −9, because without brackets the power works only on 3.",
            "Rewrite the whole expression after each step and change only one thing at a time. The lines get longer, but a lost sign is easy to find.",
            "SAY: Ask the student to add the brackets where they think the order is. A wrong bracket shows the wrong idea at once.",
        ),
        (
            "Ko'paytirish bo'lishdan oldin turmaydi. Ular teng kuchli, shuning uchun yozilgan tartibda bajariladi: 12 ÷ 4 × 3 = 9, 1 emas. Qo'shish va ayirish ham shunday.",
            "Harf o'rniga manfiy son qo'yganda qavs yozing. (−3)² = 9, lekin −3² = −9, chunki qavssiz daraja faqat 3 ga tegishli.",
            "Har qadamdan keyin butun ifodani qayta yozing va bir vaqtda faqat bitta amalni bajaring. Yozuv ko'payadi, lekin yo'qolgan ishorani topish oson bo'ladi.",
            "SAY: O'quvchi amallar tartibini qavslar bilan ko'rsatib yozsin. Noto'g'ri qo'yilgan qavs xato fikrni darrov ko'rsatadi.",
        ),
    ),
    "1.3": (
        (
            "To compare decimals, give them the same number of digits after the point. Then 0.35 and 0.308 become 0.350 and 0.308, and the first is clearly greater.",
            "To divide by a decimal, multiply both numbers by the same power of 10 until the divisor is whole: 3.6 ÷ 0.15 = 360 ÷ 15. The quotient does not change.",
            "When a question mixes a fraction and a decimal, write both in the same form first. Choose the form that is exact: 1/3 stays a fraction.",
            "Estimate before you accept an answer. Dividing by a number less than 1 gives a result greater than the number you started with.",
            "SAY: Have the student say the place name out loud: tenths, hundredths, thousandths. Naming the place prevents 0.4 → 4/100.",
        ),
        (
            "O'nli kasrlarni solishtirish uchun nuqtadan keyingi raqamlar sonini tenglang. 0.35 va 0.308 o'rniga 0.350 va 0.308 yozilsa, birinchisi kattaligi darrov ko'rinadi.",
            "O'nli kasrga bo'lish uchun bo'luvchi butun bo'lguncha ikkala sonni 10 ning bir xil darajasiga ko'paytiring: 3.6 ÷ 0.15 = 360 ÷ 15. Bo'linma o'zgarmaydi.",
            "Savolda oddiy va o'nli kasr aralash bo'lsa, avval ikkalasini bir xil ko'rinishga keltiring. Aniq chiqadigan ko'rinishni tanlang: 1/3 kasrligicha qoladi.",
            "Javobni qabul qilishdan oldin chamalab ko'ring. 1 dan kichik musbat songa bo'linganda natija bo'linuvchidan katta chiqadi.",
            "SAY: O'quvchi xona nomini baland aytsin: o'ndan, yuzdan, mingdan. Shunda 0.4 → 4/100 xatosi kamayadi.",
        ),
    ),
    "1.4": (
        (
            "There are three question types and one equation: part = (p/100) × whole. Find which of the three numbers is missing, put x there and solve.",
            "F: part = (p/100) × whole",
            "Ten percent is a fast tool. Find 10% by moving the point one place, then build the rest: 35% is three times 10% plus half of it.",
            "With two percents, ask what each one is taken from. '35% of the girls' starts from the number of girls, not from the whole school.",
            "SAY: Before computing, ask the class which number is the whole, that is 100%. Most percent mistakes are a wrong whole.",
        ),
        (
            "Savol uch xil bo'ladi, tenglama esa bitta: qism = (p/100) × butun. Uch sondan qaysi biri noma'lum ekanini toping, o'rniga x yozing va yeching.",
            "F: qism = (p/100) × butun",
            "10 foiz — tez hisoblash usuli. Nuqtani bir o'rin surib 10% ni toping, qolganini undan yig'ing: 35% — uchta 10% va yana uning yarmi.",
            "Ikkita foiz berilgan bo'lsa, har biri nimadan olinganini so'rang. 'Qizlarning 35 foizi' butun maktabdan emas, qizlar sonidan olinadi.",
            "SAY: Hisoblashdan oldin sinfdan qaysi son butun, ya'ni 100% ekanini so'rang. Foizdagi xatolarning ko'pi butunni noto'g'ri tanlashdan chiqadi.",
        ),
    ),
    "1.5": (
        (
            "Turn every change into a factor: up 15% is × 1.15, down 20% is × 0.8. For several changes multiply the factors in any order.",
            "F: new = original × (1 ± r/100)",
            "To go back to the original, divide by the factor. If the price after a 15% increase is 230, the original is 230 ÷ 1.15. Taking 15% off 230 is wrong, because that 15% belongs to another number.",
            "If no starting number is given, take 100. The final number then shows the percent directly: 100 → 70 → 56 means a total discount of 44%.",
            "SAY: Write the factor 1.08 or 0.92 before you touch the calculator, and say what it means: 108% or 92% of the old number.",
        ),
        (
            "Har bir o'zgarishni ko'paytuvchiga aylantiring: 15% o'sish — × 1.15, 20% kamayish — × 0.8. O'zgarishlar bir nechta bo'lsa, ko'paytuvchilarni istalgan tartibda ko'paytiring.",
            "F: yangi = eski × (1 ± r/100)",
            "Dastlabki songa qaytish uchun ko'paytuvchiga bo'ling. 15% o'sishdan keyingi narx 230 bo'lsa, dastlabkisi 230 ÷ 1.15. 230 dan 15% ni ayirish xato, chunki u 15% boshqa sondan olingan.",
            "Boshlang'ich son berilmagan bo'lsa, 100 ni oling. Shunda oxirgi son foizni o'zi ko'rsatadi: 100 → 70 → 56, demak umumiy chegirma 44%.",
            "SAY: Kalkulyatorni olishdan oldin 1.08 yoki 0.92 ko'paytuvchisini yozing va ma'nosini ayting: eski sonning 108% yoki 92% i.",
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
            "Xarita va retsept savollarida usul bir xil: masshtab o'zgarmaydi. Xaritadagi masofa / xarita birligi = haqiqiy masofa / haqiqiy birlik; stakan / partiya o'lchami doimiy.",
            "SAY: Savolda qaysi ikki narsa solishtirilayotganini belgilang. Baland so'rang: qism-qismmi, yoki butunning ulushimi? Javob b ga bo'lishni yoki a + b ga bo'lishni belgilaydi.",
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
            "Proporsiya — ikkita teng nisbat. Ayqash ko'paytirish faqat ikkala nisbatda miqdorlar tartibi bir xil bo'lsa to'g'ri. Teskari proporsiya ko'paytmasi doimiy: xy = k.",
            "F: a/b = c/d  ⇒  ad = bc",
            "Matnli masalada noma'lumni ikkala nisbatda mos o'ringa yozing. Surat va maxraj almashib qolsa, javob xato chiqadi.",
            "SAY: Ayqash ko'paytirishdan oldin ikkala nisbatni birliklari bilan ovoz chiqarib o'qing. Ular mos kelmasa, proporsiyani qaytadan tuzing.",
        ),
    ),
    "1.8": (
        (
            "The rules work for multiplication and division of the same base. They do not work for addition: a² + a³ is not a⁵.",
            "F: (ab)ⁿ = aⁿ × bⁿ,   (a/b)ⁿ = aⁿ / bⁿ",
            "A power outside a bracket works on every factor, the number too: (3x²)³ = 27x⁶, not 3x⁶.",
            "If the unknown is in the exponent, write both sides with the same base. Useful families are 2, 4, 8, 16, 32 and 3, 9, 27, 81. Then set the exponents equal.",
            "SAY: When a student is not sure which rule to use, have them write out the factors for small exponents and count.",
        ),
        (
            "Qoidalar bir xil asosli darajalarni ko'paytirish va bo'lishda ishlaydi. Qo'shishda ishlamaydi: a² + a³ bu a⁵ emas.",
            "F: (ab)ⁿ = aⁿ × bⁿ,   (a/b)ⁿ = aⁿ / bⁿ",
            "Qavs tashqarisidagi daraja har bir ko'paytuvchiga, songa ham tegishli: (3x²)³ = 27x⁶, 3x⁶ emas.",
            "Noma'lum daraja ko'rsatkichida bo'lsa, ikki tomonni bir xil asosda yozing. Foydali qatorlar: 2, 4, 8, 16, 32 va 3, 9, 27, 81. Keyin ko'rsatkichlarni tenglang.",
            "SAY: O'quvchi qaysi qoidani ishlatishni bilmasa, kichik ko'rsatkichlar uchun ko'paytuvchilarni yoyib yozsin va sanasin.",
        ),
    ),
    "1.9": (
        (
            "To simplify, look for the largest square factor: 4, 9, 16, 25, 36, 49. If you miss the largest one, continue: √72 = 3√8 = 6√2. The answer is the same.",
            "F: √(a/b) = √a / √b,   (√a + √b)(√a − √b) = a − b",
            "A number in front of the root is multiplied by what comes out: 2√50 = 2 × 5√2 = 10√2.",
            "To put a number back under the root, square it: 5√3 = √(25 × 3) = √75. This helps when you compare two roots.",
            "SAY: Use the figure. Ask how many small squares fit along one side, and why the side is 3√2 and not 9√2.",
        ),
        (
            "Soddalashtirish uchun eng katta kvadrat ko'paytuvchini qidiring: 4, 9, 16, 25, 36, 49. Eng kattasini topmasangiz, davom eting: √72 = 3√8 = 6√2. Javob o'zgarmaydi.",
            "F: √(a/b) = √a / √b,   (√a + √b)(√a − √b) = a − b",
            "Ildiz oldidagi son ildizdan chiqqan songa ko'paytiriladi: 2√50 = 2 × 5√2 = 10√2.",
            "Sonni ildiz ostiga qaytarish uchun uni kvadratga oshiring: 5√3 = √(25 × 3) = √75. Bu ikki ildizni solishtirishda yordam beradi.",
            "SAY: Rasmdan foydalaning. Bir tomonga nechta kichik kvadrat sig'ishini va nega tomon 9√2 emas, 3√2 ekanini so'rang.",
        ),
    ),
    "1.10": (
        (
            "For a speed change two units, one at a time: first kilometers to meters, then hours to seconds. Write the units next to the numbers and cancel them.",
            "F: (a × 10ᵐ) / (b × 10ⁿ) = (a/b) × 10ᵐ⁻ⁿ",
            "If the coefficient comes out as 10 or more, move the point and raise the exponent: 12 × 10⁵ = 1.2 × 10⁶. If it is less than 1, do the opposite: 0.4 × 10⁵ = 4 × 10⁴.",
            "A quick check of the sign: numbers greater than 10 have a positive exponent, numbers between 0 and 1 have a negative one.",
            "SAY: Write the conversion as a fraction equal to 1, with the unwanted unit in the denominator, and cancel the units aloud.",
        ),
        (
            "Tezlikda ikki birlik o'zgaradi, ularni birma-bir aylantiring: avval kilometrni metrga, keyin soatni sekundga. Birliklarni sonlar yoniga yozing va qisqartiring.",
            "F: (a × 10ᵐ) / (b × 10ⁿ) = (a/b) × 10ᵐ⁻ⁿ",
            "Koeffitsient 10 yoki undan katta chiqsa, nuqtani suring va darajani oshiring: 12 × 10⁵ = 1.2 × 10⁶. 1 dan kichik chiqsa, aksincha: 0.4 × 10⁵ = 4 × 10⁴.",
            "Daraja ishorasini tez tekshirish: 10 dan katta sonlarda daraja musbat, 0 va 1 orasidagi sonlarda manfiy.",
            "SAY: Birlikni aylantirishni 1 ga teng kasr qilib yozing, keraksiz birlik maxrajda tursin. Birliklarni ovoz chiqarib qisqartiring.",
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
            "Decide what the given number is before you compute: one part, a group of parts, the total or a difference. In 2:7 with 6 liters of concentrate, 6 is two parts. In 3:5 with 16 more girls, 16 is the difference of two parts.",
            "F: one part = given number / its number of parts",
            "To join two ratios, make the shared quantity equal. a:b = 2:3 and b:c = 4:5 become 8:12 and 12:15, so a:b:c = 8:12:15.",
            "For rates write the units as a fraction and let them cancel. If the question says hours and the rate says minutes, change the units first.",
            "SAY: Cover the numbers and read only the words. If the student cannot say the ratio in words, it is too early for the digits.",
        ),
        (
            "Hisoblashdan oldin berilgan son nima ekanini aniqlang: bitta ulushmi, bir necha ulushmi, jamimi yoki ayirmami. 2:7 nisbatda 6 litr konsentrat — ikki ulush. 3:5 nisbatda 16 ta ko'p qiz — ikki ulushning o'zi, ya'ni ayirma.",
            "F: bitta ulush = berilgan son / uning ulushlari soni",
            "Ikki nisbatni birlashtirish uchun umumiy miqdorni tenglang. a:b = 2:3 va b:c = 4:5 o'rniga 8:12 va 12:15 yoziladi, demak a:b:c = 8:12:15.",
            "Tezlikda birliklarni kasr qilib yozing va qisqartiring. Savolda soat, tezlikda minut bo'lsa, avval birliklarni bir xil qiling.",
            "SAY: Sonlarni yopib, faqat so'zlarni o'qing. O'quvchi nisbatni so'z bilan ayta olmasa, sonlarga o'tishga hali erta.",
        ),
    ),
    "4.2": (
        (
            "Read a graph in this order: the title, the names of the axes, the units, the step of the scale, and only then the numbers. Many scales do not start at 0 or do not go up by 1.",
            "The value at x = 0 is the start. If the table does not show it, go back from a known row with the rate: 48 − 4 × 5 = 28.",
            "For a percent from a table or a bar graph, find the total first. 'Percent of the students' means that you divide by all the students in the question.",
            "SAY: Point with a finger to the exact cell or mark you will use, and say its unit.",
        ),
        (
            "Grafikni shu tartibda o'qing: sarlavha, o'qlarning nomi, birliklar, shkala qadami va shundan keyin sonlar. Ko'p shkalalar 0 dan boshlanmaydi yoki 1 tadan oshmaydi.",
            "x = 0 dagi qiymat — boshlang'ich qiymat. Jadvalda u bo'lmasa, ma'lum qatordan tezlik bilan orqaga qayting: 48 − 4 × 5 = 28.",
            "Jadval yoki ustunli diagrammadan foiz so'ralsa, avval jamini toping. 'O'quvchilarning necha foizi' deyilsa, savoldagi hamma o'quvchilar soniga bo'linadi.",
            "SAY: Ishlatadigan katak yoki belgini barmoq bilan ko'rsating va birligini ayting.",
        ),
    ),
    "4.3": (
        (
            "Most mean questions become easy when you turn the mean into a sum: sum = mean × count. Compare the old sum with the new one, and the difference is the missing number.",
            "F: sum = mean × count",
            "The median depends on order only. A very large or very small value moves the mean a lot, but it often leaves the median where it was. That is why the median describes incomes or house prices better.",
            "If the question asks which measure changes, check only the measures in the choices. You do not need to compute all four.",
            "SAY: Have students write the list in order even if it looks sorted. Most median mistakes come from an unsorted list.",
        ),
        (
            "O'rta arifmetikni yig'indiga aylantirsangiz, ko'p savol osonlashadi: yig'indi = o'rta arifmetik × sonlar soni. Eski va yangi yig'indini solishtiring, farqi — yetishmayotgan son.",
            "F: yig'indi = o'rta arifmetik × sonlar soni",
            "Mediana faqat tartibga bog'liq. Juda katta yoki juda kichik son o'rta arifmetikni ancha suradi, medianani esa ko'pincha o'zgartirmaydi. Shuning uchun daromad yoki uy narxlarini mediana yaxshiroq tasvirlaydi.",
            "Savol qaysi o'lchov o'zgarishini so'rasa, faqat variantlardagi o'lchovlarni tekshiring. To'rttasini ham hisoblash shart emas.",
            "SAY: Ro'yxat tartibli ko'rinsa ham, o'quvchilar uni tartiblab yozsin. Medianadagi xatolarning ko'pi tartiblanmagan ro'yxatdan chiqadi.",
        ),
    ),
    "4.4": (
        (
            "Read the slope with its units: 'y changes by about m for each 1 in x.' Read the intercept as the predicted value at x = 0. The word 'about' matters, because the line is a model.",
            "F: residual > 0: the point is above the line,   residual < 0: it is below",
            "A prediction inside the range of the data is more reliable than one far outside it. A plant that grows 0.8 cm a day now will not grow like that for ten years.",
            "A scatterplot shows that two quantities go together. It does not show that one causes the other: there may be a third reason for both.",
            "SAY: Cover the line and ask the class to draw it in the air. About half of the points should be on each side.",
        ),
        (
            "Burchak koeffitsientini birliklari bilan o'qing: 'x har 1 ga oshganda y taxminan m ga o'zgaradi.' y o'qi bilan kesishish — x = 0 dagi bashorat. 'Taxminan' so'zi muhim, chunki chiziq — model.",
            "F: qoldiq > 0: nuqta chiziqdan yuqorida,   qoldiq < 0: pastda",
            "Ma'lumotlar oralig'idagi bashorat uning tashqarisidagidan ishonchliroq. Hozir kuniga 0.8 sm o'sayotgan o'simlik o'n yil davomida shunday o'smaydi.",
            "Sochilma diagramma ikki miqdor birga o'zgarishini ko'rsatadi. Biri ikkinchisiga sabab ekanini ko'rsatmaydi: ikkalasining uchinchi sababi bo'lishi mumkin.",
            "SAY: Chiziqni yoping va sinfdan uni havoda chizib ko'rsatishni so'rang. Nuqtalarning taxminan yarmi har tomonda qolishi kerak.",
        ),
    ),
    "4.5": (
        (
            "The hardest step is the denominator. Look for words that limit the group: 'among those who', 'given that', 'a student who passed is chosen'. Divide by that group only.",
            "F: P(A and B) = P(A) × P(B after A)",
            "Without replacement the second draw has one marble less, both in the group and in the total. With replacement nothing changes.",
            "F: P(not A) = 1 − P(A)",
            "For 'at least one' the opposite is often easier: 1 − P(none).",
            "SAY: Before dividing, ask 'out of how many?' and let a student point to that total in the table.",
        ),
        (
            "Eng qiyin qadam — maxraj. Guruhni cheklaydigan so'zlarni qidiring: '... orasidan', '... bo'lsa', 'testdan o'tganlardan biri tanlanadi'. Faqat shu guruh soniga bo'ling.",
            "F: P(A va B) = P(A) × P(A dan keyin B)",
            "Shar qaytarib solinmasa, ikkinchi olishda guruhda ham, jamida ham bitta shar kam bo'ladi. Qaytarib solinsa, hech narsa o'zgarmaydi.",
            "F: P(A emas) = 1 − P(A)",
            "'Kamida bittasi' so'ralsa, ko'pincha teskarisini hisoblash osonroq: 1 − P(birortasi ham emas).",
            "SAY: Bo'lishdan oldin 'nechtadan?' deb so'rang va o'quvchi jadvalda shu jamini ko'rsatsin.",
        ),
    ),
    "4.6": (
        (
            "From an interval you can get everything back: the estimate is the middle, and the margin is half of the width.",
            "F: estimate = (low + high)/2,   margin = (high − low)/2",
            "Check a conclusion with three questions. Is it about the same group that was sampled? Does it say 'about' and not 'exactly' or 'all'? Does it speak only about what was measured?",
            "A larger random sample usually gives a smaller margin of error. A biased sample stays biased when it grows: asking 10,000 people at a stadium does not tell you how the whole city feels about sport.",
            "SAY: Have students say the claim again in one careful sentence before they judge it.",
        ),
        (
            "Oraliqdan hammasini qayta topish mumkin: taxmin — o'rtasi, xato chegarasi — kengligining yarmi.",
            "F: taxmin = (past + yuqori)/2,   chegara = (yuqori − past)/2",
            "Xulosani uch savol bilan tekshiring. U tanlanma olingan guruh haqidami? Unda 'aynan' yoki 'hamma' emas, 'taxminan' deyilganmi? U faqat o'lchangan narsa haqida gapiradimi?",
            "Tasodifiy tanlanma kattalashsa, xato chegarasi odatda kichrayadi. Bir tomonga og'gan tanlanma esa kattalashgani bilan to'g'rilanmaydi: stadionda 10,000 kishidan so'rash butun shahar sportga qanday qarashini ko'rsatmaydi.",
            "SAY: O'quvchilar da'voni baholashdan oldin uni bitta ehtiyotkor gap bilan qayta aytsin.",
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
            "One plan that works for many students has three passes. First answer everything you can do quickly and mark the rest. Then return to the marked questions, the easier ones first. In the last two minutes fill every blank.",
            "Questions usually get harder toward the end of a module, but not for everyone in the same way. A geometry question near the end may be easy for you, so look at every question at least once.",
            "For a number answer there are no choices, but you can still write something. Check that you typed what was asked, for example 5 and not x = 5.",
            "SAY: After a practice module ask one question about time: which question took the longest, and was it worth it?",
        ),
        (
            "Ko'p o'quvchiga mos keladigan reja uch bosqichdan iborat. Avval tez yechiladigan hamma savolga javob bering, qolganini belgilang. Keyin belgilanganlarga qayting, osonrog'idan boshlang. Oxirgi ikki daqiqada bo'sh javoblarni to'ldiring.",
            "Modul oxiriga borib savollar odatda qiyinlashadi, lekin bu hammaga bir xil emas. Oxirroqdagi geometriya savoli sizga oson bo'lishi mumkin, shuning uchun har bir savolga kamida bir marta qarang.",
            "Javobi son bilan yoziladigan savolda variantlar yo'q, lekin baribir biror son yozing. So'ralgan narsani kiritganingizni tekshiring, masalan x = 5 emas, 5.",
            "SAY: Mashq modulidan keyin vaqt haqida bitta savol bering: qaysi savol eng ko'p vaqt oldi va u bunga arzidimi?",
        ),
    ),
    "6.2": (
        (
            "Read the last sentence first. It says what to find. Then read the story and look only for what you need.",
            "F: at least → ≥,   at most → ≤,   per → ÷,   of → ×,   is → =",
            "Useful phrases: 'how many more' asks for a difference, 'in terms of x' asks for an expression, 'closest to' allows rounding, 'must be true' means true in every case, and 'could be true' means true in at least one.",
            "If the question asks for 6x − 1, write '6x − 1 = ?' next to the problem before you start. Then you will not stop at x.",
            "SAY: Make the student point to the exact words that become the equation.",
        ),
        (
            "Avval oxirgi gapni o'qing: unda nimani topish kerakligi yoziladi. Keyin matnni o'qib, faqat kerakli ma'lumotni qidiring.",
            "F: at least → ≥,   at most → ≤,   per → ÷,   of → ×,   is → =",
            "Foydali iboralar: 'how many more' ayirmani so'raydi, 'in terms of x' ifodani so'raydi, 'closest to' yaxlitlashga ruxsat beradi, 'must be true' — har qanday holatda to'g'ri, 'could be true' — kamida bitta holatda to'g'ri.",
            "Savol 6x − 1 ni so'rasa, boshlashdan oldin masala yoniga '6x − 1 = ?' deb yozib qo'ying. Shunda x da to'xtab qolmaysiz.",
            "SAY: O'quvchi tenglamaga aylanadigan aniq so'zlarni barmog'i bilan ko'rsatsin.",
        ),
    ),
    "6.3": (
        (
            "Desmos is fast for intersections, x-intercepts, a vertex and the number of solutions. Type each equation on its own line and click the gray points: it shows their coordinates.",
            "If a point is not on the screen, zoom out or change the window. An empty screen does not mean that there is no solution.",
            "Hand work is better when the answer must be an exact fraction, when the equation has a letter such as k, and when one step is enough. For 5x = 20 typing takes longer than solving.",
            "SAY: Ask for a written equation before the calculator opens. After it, ask: which number on the screen answers the question?",
        ),
        (
            "Desmos kesishish nuqtasi, x o'qi bilan kesishish, parabola uchi va yechimlar sonini tez topadi. Har bir tenglamani alohida qatorga yozing va kulrang nuqtalarni bosing: ularning koordinatalari chiqadi.",
            "Nuqta ekranda ko'rinmasa, uzoqlashtiring yoki oynani o'zgartiring. Bo'sh ekran yechim yo'q degani emas.",
            "Javob aniq kasr bo'lishi kerak bo'lsa, tenglamada k kabi harf bo'lsa yoki bitta qadam yetsa, qo'lda yechgan ma'qul. 5x = 20 ni yozish yechishdan uzoqroq vaqt oladi.",
            "SAY: Kalkulyatorni ochishdan oldin tenglamani qog'ozga yozishni so'rang. Keyin so'rang: ekrandagi qaysi son savolga javob beradi?",
        ),
    ),
    "6.4": (
        (
            "Before you mark an answer, check four things: the sign, the unit, the old value under a percent change, and what the question asks for. This takes ten seconds.",
            "Look at the wrong choices as well. On the SAT they usually come from common mistakes, so seeing your number among the choices does not prove that it is right.",
            "Write the cause of a mistake, not only the topic. 'Units: did not change meters' helps you next time, and 'geometry' does not. Give every row a date to solve it again.",
            "SAY: Start the next lesson with one row of the log, not with a new lecture.",
        ),
        (
            "Javobni belgilashdan oldin to'rt narsani tekshiring: ishora, birlik, foiz o'zgarishida eski qiymatga bo'linganmi va savol nimani so'rayapti. Bunga o'n soniya ketadi.",
            "Noto'g'ri variantlarga ham e'tibor bering. SAT da ular odatda ko'p uchraydigan xatolardan tuziladi. Shuning uchun chiqqan soningiz variantlar orasida bo'lsa ham, bu uning to'g'riligini isbotlamaydi.",
            "Faqat mavzuni emas, xatoning sababini yozing. 'Birliklar: metrni aylantirmadim' degan yozuv keyingi safar yordam beradi, 'geometriya' degani esa yo'q. Har qatorga qayta yechish sanasini qo'ying.",
            "SAY: Keyingi darsni yangi mavzu bilan emas, daftarning bitta qatori bilan boshlang.",
        ),
    ),
}


def depth_for(code: str) -> tuple[tuple[str, ...], tuple[str, ...]]:
    return DEPTH.get(code, ((), ()))
