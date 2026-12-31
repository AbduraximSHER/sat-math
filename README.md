# SAT Math — o'qituvchi qo'llanmasi

Kasrlarni qo'shish, ayirish, ko'paytirish va bo'lishni biladigan sinf uchun raqamli SAT Math kursi. Har bir dars inglizcha va o'zbekcha: maqsad, o'qituvchi yo'li, chuqurlashtirilgan tushuntirish, yechilgan misollar, uchta odatiy xato, beshta sinf mashqi va saytda o'quvchi o'zi tekshiradigan 100 ta qo'shimcha misol.

Bu College Board nashri emas. Savollar original.

## Fayllar

Word kitoblar `python3 -m guide.build_guide` bilan `dist/` papkasiga yoziladi. Ular repoda saqlanmaydi: GitHub Actions har tekshiruvda ularni **word-books** artefakti sifatida yig'adi (Actions → oxirgi CI → Artifacts).

| Fayl | Nima |
| --- | --- |
| `dist/SAT-Math-Teacher-Guide.docx` | To'liq kitob: 44 dars, formula varaqasi, lug'at, barcha kalitlar, 20 savollik mini-test |
| `dist/01-asos.docx` | Ko'prik va son hissi |
| `dist/02-algebra.docx` | Algebra |
| `dist/03-advanced-math.docx` | Advanced Math |
| `dist/04-malumot-tahlili.docx` | Masala va ma'lumot |
| `dist/05-geometriya.docx` | Geometriya va trigonometriya |
| `dist/06-imtihon-hunari.docx` | Imtihon hunari |

Mashq javoblari har dars oxiridagi kulrang blokda. O'quvchiga varaq berishdan oldin o'sha blokni yoping.

## Sinfda

1. Maqsadni o'zbekcha o'qing.
2. Foundation misolni doskada yeching. Saytdagi «Qadamma-qadam» tugmasi qadamlarni birma-bir ochadi.
3. Mashqning birinchi ikkitasini sinfda bering.
4. SAT uslubidagi misolni so'zlar izohi bilan tarjima qiling va tuzoqni ayting.
5. Qolgan mashqni uyga bering. Bank savollarini o'quvchi saytda o'zi tekshiradi.

Raqamli SAT Math: 2 modul, 44 savol, 70 daqiqa, Desmos butun bo'limda ruxsat. Kitob scaled ball formulasini bermaydi.

## Sayt

Jonli: [https://sat-math.abenglish.workers.dev](https://sat-math.abenglish.workers.dev)

Sayt `site/` papkasida (Next.js, Cloudflare Workers).

**O'qituvchi uchun**

- **Kalit.** Kalit yopiq bo'lsa, javoblar brauzerga umuman yuborilmaydi. Ochilganda `/api/keys` orqali keladi.
- **Kalitni kim ochadi.** Kalit faqat o'qituvchiga ochiladi: «Kalit» tugmasi admin parolini (yoki `TEACHER_PIN` qo'yilgan bo'lsa, PIN'ni) so'raydi. `/admin` ga kirgan qurilmada kalit so'ramasdan ochiladi. PIN'ni qurilma 30 kun eslab qoladi. 8 marta noto'g'ri urinishdan keyin shu manzil 15 daqiqaga bloklanadi (admin kirishi uchun ham shunday).
- **PIN (ixtiyoriy).** Admin parolini sinfda yozishni istamasangiz, Cloudflare'da `TEACHER_PIN` sirini qo'shing: kalit uni ham qabul qiladi.
- **Mashq varag'i** (`/varaq`): bir yoki bir nechta darsdan daraja va son (200 tagacha) tanlab varaq tuziladi, Word fayl qilib yuklab olinadi yoki chop etiladi. «Yangi variant» aralashtiradi, havola o'sha variantni eslab qoladi. Kalit ochiq bo'lsa, javoblar alohida sahifada chiqadi (chop etishda ham, Word faylda ham).
- **Ekran rejimi** (`F`): yon panel yashirinadi, matn kengayadi. Shrift hajmi `+` va `−` bilan, mavzu yorug' yoki qorong'i.
- **Qidiruv** (`/` yoki `Ctrl K`): dars, atama va sahifalar, ikki tilda.
- **Tezkor tugmalar:** `←` `→` darslar orasida, `K` kalit, `L` til, `?` hammasi.

**O'quvchi uchun**

- Har bir bank savolining ostida javob qatori. Sayt javobni serverda tekshiradi va to'g'ri yoki noto'g'ri ekanini aytadi, kalitni ochmaydi. Shakl xato bo'lsa, SAT qoidasini eslatadi: aralash son emas (7/2), vergul emas nuqta (3.5), qisqartirilgan kasr va ildiz.
- Ikki marta noto'g'ri javobdan keyin shu bitta savolning yechimini ochish mumkin. Server yechimni faqat to'g'ri bo'lmagan javob bilan birga beradi. Yechimi ochilgan savol «yechilgan» hisoblanmaydi va «Xatolarim»da qoladi.
- To'liq amaliy test (`/test`): Digital SAT Math formatida 6 variant — 2 modul × 22 savol, har modul 35 daqiqa, 2-modul 1-modul natijasiga qarab qiyinroq yoki osonroq. Desmos kalkulyatori, formulalar varag'i, savollarni belgilash, taxminiy ball (200–800), bo'limlar tahlili va har savol yechimi. Savollar `guide/exam.py` da yaratiladi (`python3 -m guide.build_guide`); kalitlar faqat serverda (`site/data/exams-keys.json`).
- Mashq rejimi (`/mashq`): savollar bittadan, darhol tekshiruv, `Enter` bilan keyingisi. Dars, daraja yoki «Xatolarim» tanlanadi.
- SAT uslubidagi savollar (`/mashq/sat`): 31 mavzu × 3 daraja × 6 = 558 ta A–D variantli savol, 4 ta SAT bo'limi bo'yicha guruhlangan. Variant tanlanadi, server tekshiradi, keyin to'liq yechim chiqadi. Mavzu yoki bo'lim bo'yicha aralash, «SAT xatolarim». Klaviatura: A–D va Enter. Savollar `guide/exam.py` dagi `write_practice()` da yaratiladi; kalitlar faqat serverda (`site/data/sat-practice-keys.json`).
- Takrorlash (`/takrorlash`): xato qilingan yoki yechimi ochilgan savol (dars banki ham, SAT uslubidagisi ham) ertasi kuni qaytadi; to'g'ri yechilsa 3 kundan, keyin 7 kundan keyin yana chiqadi, uchinchi marta to'g'ri bo'lsa ro'yxatdan chiqadi.
- Bugun (bosh sahifa va `/natijam`): kunlik maqsad (savollar soni), maqsad bajarilgan kunlar seriyasi, bugun takrorlanadigan savollar va SAT kunigacha qolgan kunlar.
- Natijalarim (`/natijam`): zaif mavzular (dars savollari, SAT savollari va oxirgi 3 test bo'yicha 75% dan past darslar), kunlik maqsad va imtihon sanasi sozlamasi, oxirgi 14 kun faolligi; darslar bo'yicha yechilgan savollar, xatolar ro'yxati va natijani boshqa qurilmaga ko'chirish kodi.
- Daraja aniqlash testi (`/daraja`): 4 bosqich × 6 savol (asos, algebra, yuqori matematika va ma'lumot, SAT darajasi). Bosqichdan o'tish uchun kamida 4 ta to'g'ri javob kerak, o'tolmasa test shu yerda tugaydi. Natija: 1–5-daraja, boshlash darsi va takrorlanadigan darslar. Sinfga kirgan o'quvchining natijasi o'qituvchiga boradi (admin panel, o'quvchi oynasi); test bir marta topshiriladi, qayta topshirishga o'qituvchi ruxsat beradi. Savollar `guide/placement.py` da; kalitlar faqat serverda (`site/data/placement-keys.json`).
- Mini-test (`/mini`): 35 daqiqalik taymer, topshirgandan keyin natija va har bir xato uchun takrorlash kerak bo'lgan dars.
- Natijalar shu brauzerda saqlanadi. Ro'yxatdan o'tish shart emas; sinfga qo'shilgan o'quvchining natijalari o'qituvchiga ham boradi (pastda «Admin panel»).
- Telefonda «Bosh ekranga qo'shish» mumkin. Ochilgan darslar internet uzilganda ham ochiladi.

### PIN qo'yish

Cloudflare dashboard → Workers → **sat-math** → Settings → Variables and Secrets → **Add** → turi *Secret*, nomi `TEACHER_PIN`, qiymati PIN. Yoki terminaldan:

```bash
cd site
npx wrangler secret put TEACHER_PIN
```

Kamida 6 belgili PIN tanlang. PIN o'zgarsa, barcha qurilmalardan kalit qayta so'raladi.

### Admin panel

### Claude ulanishi (faqat o'qish)

`/mcp` — Claude kabi yordamchilar natijalarni o'qishi uchun MCP server. Vositalar: o'quvchilar ro'yxati, bitta o'quvchi natijasi, sinf hisoboti. O'zgartiradigan vosita yo'q.

- **Ulash:** Claude → Connectors → Add custom connector → `https://sat-math.abenglish.workers.dev/mcp`. Admin paroli faqat saytning ruxsat sahifasida yoziladi.
- **Uzish:** ruxsat sahifasidagi «Hamma ulanishni uzish» tugmasi yoki admin parolini almashtirish.
- PIN, sinf kodi va shaxsiy xabarlar berilmaydi. Kod: `site/src/lib/mcp.ts`, `site/src/lib/mcp-tools.ts`.

`/admin` — o'qituvchi uchun panel (Cloudflare D1 bazasida):

- **Statistika**: sinflar, o'quvchilar, oxirgi 7 kunda faol bo'lganlar, testlar va o'rtacha ball, eng qiyin darslar.
- **Sinflar**: sinf yaratish, har sinfning 6 belgili kodi, o'quvchilar jadvali (bugungi maqsad, seriya, bank va SAT natijalari, oxirgi test), o'quvchi tafsilotlari, PIN'ni tiklash, nomini o'zgartirish, o'chirish.
- **Darslar ketma-ket ochilsin** (Sinflar bo'limida, har sinf uchun): tanlangan darsdan boshlab keyingi dars faqat oldingisi tugagach ochiladi. Tugagan dars: «O'tildi» deb belgilangan va bankdagi 100 savolning hammasi yechilgan yoki ikki xatodan keyin yechimi ko'rilgan. Oldingi darslar ochiq qoladi. Faqat sinfga kirgan o'quvchiga ta'sir qiladi: darslar ochiq sahifa, shuning uchun bu tartib uchun, maxfiylik uchun emas. Qoida: `site/src/lib/gate.ts`.
- **Topshiriqlar**: dars savollari, SAT uslubidagi mavzu yoki to'liq amaliy test; muddat bilan. Har o'quvchining bajarilishi ko'rinadi.
- **Sinflar** jadvalida **CSV** tugmasi: butun sinf jadvalini (haftalik faollik, bank, SAT, testlar, zaif darslar, har topshiriq holati) Excel yoki Google Sheets uchun yuklab oladi.
- **Hisobot**: har sinf bo'yicha oxirgi 7 kun — faol o'quvchilar, yechilgan savollar va o'tgan haftaga nisbatan farq, topshirilgan testlar, muddati o'tgan topshiriqlar va kim bajarmagani. **Matnni nusxalash** hisobotni Telegram yoki ota-onalar guruhiga qo'yish uchun tayyor matn qilib beradi; bu hafta mashq qilmaganlarga bir tugma bilan eslatma yuborish mumkin.
- **E'lonlar**: hammaga yoki bitta sinfga; saytning yuqorisida chiqadi.
- **Xatolar**: o'quvchilar har bir bank va SAT savoli ostidagi "Xato bormi?" tugmasi bilan yuborgan xabarlar, savol matni va havolasi bilan. Tekshirib, "Hal qilindi" deb belgilanadi. Ochiq xabarlar soni bo'lim nomi yonida ko'rinadi.
- **Shaxsiy xabar**: o'quvchi tafsilotlarida (ismini bosing) faqat shu o'quvchiga xabar yozing. U saytga kirganida sahifa tepasida chiqadi; o'quvchi "O'qidim" bosgach, panelda "o'qildi" deb ko'rinadi.

O'quvchi `/kirish` sahifasida sinf kodi, ism va 4–8 raqamli PIN bilan kiradi (birinchi kirishda shu bilan sinfga qo'shiladi). Shundan keyin natijalari avtomatik saqlanadi va boshqa qurilmada ham ochiladi. Chiqishda shu qurilmadagi natijalar tozalanadi.

**Deploydan keyin darhol** `/admin` ni oching va admin parolini o'rnating: birinchi o'rnatgan kishi admin bo'ladi. Buni xavfsizroq qilish uchun `TEACHER_PIN` qo'ying — u bo'lsa, parol o'rnatishda so'raladi. Parolni unutsangiz: Cloudflare → D1 → `sat-math-classroom` → Console:

```sql
DELETE FROM admin;
```

So'ng `/admin` da yangi parol o'rnating. Baza (`sat-math-classroom`) birinchi deployda avtomatik yaratiladi, jadvallar birinchi so'rovda paydo bo'ladi.

### O'quvchi uchun o'rganish algoritmlari

Hammasi shu qurilmadagi natijalardan hisoblanadi (`site/src/lib/`):

- **Takrorlash jadvali** (`study.ts`): xato yoki yechimi ochilgan savol ertaga qaytadi, har to'g'ri javobdan keyin 3, 7, 14 va 30 kunlik oraliqda, so'ng ro'yxatdan chiqadi. SAT sanasi kiritilgan bo'lsa, oraliqlar qisqartiriladi: oxirgi takrorlash imtihondan bir kun oldin bo'ladi.
- **O'zlashtirish balli** (`mastery.ts`): faqat to'g'ri javoblar ulushi emas. Birinchi urinishdagi javob to'liq ball, ko'proq urinish 0.6 / 0.45, faqat o'qilgan yechim 0.1; SAT darajasi 2, o'rta 1.5, oson 1 og'irlikda; bugun takrorlashga qolgan savol ballining yarmini beradi; dalil kam bo'lsa ball past turadi. "O'zlashtirildi" uchun SAT darajasidagi kamida 4 savolning 70% i to'g'ri bo'lishi kerak.
- **Moslashuvchan mashq** (`adaptive.ts`, `/mashq?dars=...&daraja=moslashuvchan`): boshlang'ich daraja o'zlashtirishdan olinadi; ketma-ket 3 ta to'g'ri javobdan keyin daraja ko'tariladi, ikki xil savolda xatodan keyin tushadi. Faqat har savolning birinchi urinishi hisoblanadi.
- **Bugungi reja** (`plan.ts`): takrorlash (imtihon yaqin bo'lsa ko'proq), eng zaif dars bo'yicha moslashuvchan mashq (hajmi kunlik maqsad bilan bog'liq), keyingi dars, imtihon yaqinlashganda to'liq test. Bosh sahifada va "Natijalarim" da ko'rinadi.

### Kompyuterda ishga tushirish

```bash
cd site
npm install
npm run dev
```

Brauzerda `http://127.0.0.1:3847`. Tekshiruvlar:

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

Cloudflare muhitining o'zida sinash (`wrangler dev`):

```bash
npm run preview
```

### Deploy

Sayt `main` ga push bo'lganda **Cloudflare Workers Builds** orqali avtomatik deploy bo'ladi (repo Cloudflare dashboard'ida ulangan). Jonli saytda darslar tayyor sahifa sifatida beriladi.

GitHub Actions `main` da va har PR da tekshiruvni yuritadi: Python tekshiruvi, lint, tiplar, testlar, worker yig'ish va Workers muhitida smoke-test. `main` da u deploy ham qila oladi (`npx opennextjs-cloudflare deploy`), lekin buning uchun repoda ikki sir kerak: `CLOUDFLARE_API_TOKEN` va `CLOUDFLARE_ACCOUNT_ID` (GitHub → Settings → Secrets and variables → Actions). Ular qo'yilmagan bo'lsa, deploy qadami o'zini o'tkazib yuboradi va yugurish yashil qoladi.

Ikkalasi ham yoqilsa, har push ikki marta deploy bo'ladi. Zarari yo'q, lekin bittasi yetarli.

## Qayta yig'ish

```bash
python3 -m pip install -r requirements.txt
```

```bash
python3 -m guide.build_guide
```

Tekshiruv har bir javobni SymPy bilan qayta hisoblaydi. Bankdagi 4 400 savolning 3 700 dan ortig'i savol matnining o'zidan qayta o'qib hisoblanadi, shuning uchun formatdagi xato ham noto'g'ri kalitga aylanmaydi. Xato bo'lsa, Word fayl ham, sayt ma'lumoti ham yozilmaydi.

Bitta dars uchun Word fayl (bir sahifalik qisqa konspekt + batafsil dars), qisqa konspekt hozircha 1.6–1.9 uchun:

```bash
python3 -m guide.handout 1.7
```

Fayl `dist/Dars-1.7.docx` ga yoziladi. Faqat o'zbekcha variant (har misol va mashq yechimi bilan): `python3 -m guide.handout --uz 1.7` → `dist/Dars-1.7-uz.docx`. U har qanday dars uchun ishlaydi; qisqa konspekt faqat `SUMMARIES` da bor darslarga qo'shiladi. Boshqa dars uchun `guide/handout.py` dagi `SUMMARIES` ga konspekt qo'shing.

`build_guide` buyrug'i `site/data/guide.json`, `site/data/keys.json` va `site/public/figures/*.svg` ni yangilaydi. Mazmun o'zgarsa, shularni ham commit qiling: CI ma'lumot Python manbaiga mos kelmasa, to'xtaydi.

## Video darslar

Video darslar `site/public/videos/` da turadi va dars sahifasida «Video dars» bo'limida o'ynaydi (`site/src/lib/videos.ts` dars kodiga video biriktiradi). Hozir 1.9 uchun ikkita:

- `Dars-1.9-darslik.mp4` — **to'liq darslik** (30 daqiqa, 900p, ovoz va subtitr bilan): maqsadlar, atamalar, har bir qoidaning geometriyasi va isboti, ildizni baholash, soxta yechimlar, hayotiy misol, SAT mashq, xatolar va uyga vazifa. Ssenariy: `guide/video/lesson19_v2.py`.
- `Dars-1.9.mp4` — qisqa variant (16 daqiqa, 1080p). Ssenariy: `guide/video/lesson19.py`.

**Qiyin darslar uchun YouTube videolari.** 2.6, 2.7, 3.2, 3.3, 3.4, 3.6, 3.7, 3.8, 4.4, 5.2, 5.3, 5.4 va 5.7 darslarida Khan Academy'ning inglizcha videolari ham bor (`site/src/lib/videos.ts` dagi `LESSON_EMBEDS`). Har bir kartada o'zbekcha izoh va kalit so'zlar turadi. Sahifa faqat rasmni ko'rsatadi, o'quvchi «play» bosgandagina video youtube-nocookie.com dan yuklanadi. Yangi video qo'shish: `LESSON_EMBEDS` ga dars kodi bilan `youtubeId`, nom, daqiqa, izoh va kalit so'zlarni yozing.

**Oldinga surish.** Cloudflare statik fayllari `Range` so'rovini qabul qilmaydi (butun faylni qaytaradi), shuning uchun video oldinga surilmaydi. Shu sabab sahifa videoni `/video/<fayl>` orqali oladi (`site/src/app/video/[file]/route.ts`): u faylni oqim sifatida o'qib, faqat so'ralgan baytlarni (206) beradi. Fayl hajmi `site/src/lib/videos.ts` dagi `bytes` da turadi; video almashsa, shuni yangilang (test fayl hajmi bilan solishtiradi).

**Hajm chegarasi.** Cloudflare Workers har bir statik faylni 25 MiB gacha beradi. Har bir video shundan kichik bo'lishi kerak. Ssenariy 1080p yozadi, uzun darsni saytga qo'yishdan oldin siqing:

```bash
ffmpeg -i Dars.mp4 -vf scale=1600:900 -c:v libx264 -preset slow -crf 29 -tune stillimage -c:a aac -b:a 48k -ac 1 -movflags +faststart site/public/videos/Dars.mp4
```

Qayta yig'ish (ovoz Microsoft Edge neyron TTS orqali, internet kerak; `ffmpeg` o'rnatilgan bo'lishi kerak):

```bash
python3 -m pip install -r requirements.txt -r requirements-video.txt
```

```bash
python3 guide/video/lesson19_v2.py
```

Natija `site/public/videos/Dars-1.9-darslik.mp4` ga yoziladi. Matnni o'zgartirsangiz, ovoz shu matn uchun qayta yaratiladi. Yangi dars uchun `lesson19_v2.py` ni nusxalab, sahnalarni almashtiring va `site/src/lib/videos.ts` ga qo'shing.

## Subagent

Loyihadagi mentor: `.cursor/agents/sat-math-mentor.md`.

Cursor da yangi dars yoki mashq so'rash:

```text
Use the sat-math-mentor subagent to write the next practice set for lesson 2.3.
```
