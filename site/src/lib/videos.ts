/**
 * Video lessons shown on a lesson page, keyed by lesson code.
 * The files live in public/videos and are served through /video/[file], which adds
 * Range support so the player can seek. Cloudflare Workers serves each static asset
 * up to 25 MiB, so every file here must stay below that (see README).
 */
export type LessonVideo = {
  src: string;
  poster: string;
  title: string;
  minutes: number;
  /** Exact file size in bytes; the Range route needs it (a test checks it against public/videos). */
  bytes: number;
  blurb: string;
};

export const LESSON_VIDEOS: Record<string, LessonVideo[]> = {
  "1.9": [
    {
      src: "/video/Dars-1.9-darslik.mp4",
      poster: "/videos/Dars-1.9-darslik.jpg",
      title: "To'liq darslik",
      minutes: 30,
      bytes: 22803507,
      blurb:
        "Har bir qoida qayerdan kelgani va isboti bilan: ta'rif, geometriya, soddalashtirish, amallar, maxrajdagi ildiz, soxta yechimlar, SAT mashq va uyga vazifa.",
    },
    {
      src: "/video/Dars-1.9.mp4",
      poster: "/videos/Dars-1.9.jpg",
      title: "Qisqa variant",
      minutes: 16,
      bytes: 14109409,
      blurb: "Asosiy g'oyalar va tez takrorlash uchun: ta'rif, ko'paytma qoidasi, soddalashtirish va SAT misollari.",
    },
  ],
};

/** Size in bytes of a served video file, by file name. */
export function videoBytes(file: string): number | undefined {
  for (const list of Object.values(LESSON_VIDEOS)) {
    const found = list.find((video) => video.src.endsWith(`/${file}`));
    if (found) return found.bytes;
  }
  return undefined;
}

/**
 * Extra video lessons for the harder topics, embedded from YouTube (Khan Academy,
 * the College Board's official SAT practice partner). They are in English, so each
 * card says in Uzbek what to watch for and gives the key English terms.
 * Nothing loads from YouTube until the student presses play (see lesson-embeds.tsx).
 */
export type LessonEmbed = {
  /** The 11-character YouTube video id. */
  youtubeId: string;
  title: string;
  channel: string;
  /** Length in whole minutes; 0 when not known (the card then shows none). */
  minutes: number;
  blurb: string;
  /** Key English terms heard in the video, with their Uzbek meaning. */
  terms: string;
};

export const LESSON_EMBEDS: Record<string, LessonEmbed[]> = {
  "2.7": [
    {
      youtubeId: "ogEddosP1G8",
      title: "Number of solutions to a system of equations algebraically",
      channel: "Khan Academy",
      minutes: 6,
      blurb:
        "Sistemaning nechta yechimi borligini grafik chizmasdan, tenglamalarni solishtirib topish: bitta yechim, yechim yo'q (parallel to'g'ri chiziqlar) yoki cheksiz ko'p yechim (bir xil to'g'ri chiziq). SAT'da eng ko'p xato qilinadigan savol turi.",
      terms: "no solution — yechimi yo'q · infinitely many solutions — cheksiz ko'p yechim · slope — burchak koeffitsienti",
    },
  ],
  "3.3": [
    {
      youtubeId: "1213qW5k55I",
      title: "Discriminant for types of solutions for a quadratic",
      channel: "Khan Academy",
      minutes: 5,
      blurb:
        "Diskriminant b² − 4ac ning ishorasi kvadrat tenglamaning nechta haqiqiy ildizi borligini qanday aytishi: musbat bo'lsa ikkita, nol bo'lsa bitta, manfiy bo'lsa haqiqiy ildiz yo'q.",
      terms: "discriminant — diskriminant · real solution — haqiqiy ildiz · quadratic formula — kvadrat tenglama formulasi",
    },
    {
      youtubeId: "iulx0z1lz8M",
      title: "Example 1: Using the quadratic formula",
      channel: "Khan Academy",
      minutes: 6,
      blurb:
        "Kvadrat tenglamani formula bilan yechish, boshidan oxirigacha bitta misolda: a, b, c ni aniqlash, diskriminantni hisoblash va ikki ildizni topish.",
      terms: "quadratic formula — kvadrat tenglama formulasi · coefficient — koeffitsient · root — ildiz",
    },
  ],
  "3.4": [
    {
      youtubeId: "7QMoNY6FzvM",
      title: "Graphing a parabola in vertex form",
      channel: "Khan Academy",
      minutes: 3,
      blurb:
        "y = a(x − h)² + k ko'rinishidan parabolaning uchini (h; k) darhol o'qish va grafikni chizish. SAT'da eng katta yoki eng kichik qiymatni so'raydigan savollar shunga tayanadi.",
      terms: "vertex — parabolaning uchi · vertex form — uch ko'rinishi · axis of symmetry — simmetriya o'qi",
    },
  ],
  "3.6": [
    {
      youtubeId: "3RdNPrNUi4s",
      title: "Rational equations intro",
      channel: "Khan Academy",
      minutes: 3,
      blurb:
        "Maxrajida o'zgaruvchi bor tenglamani yechish: umumiy maxrajga ko'paytirib kasrdan qutulish, so'ng topilgan javobni maxrajni nolga aylantirmasligini tekshirish.",
      terms: "rational equation — ratsional tenglama · denominator — maxraj · common denominator — umumiy maxraj",
    },
  ],
  "3.7": [
    {
      youtubeId: "y4C81qAa3pY",
      title: "Solving radical equations 1",
      channel: "Khan Academy",
      minutes: 2,
      blurb:
        "Qisqa boshlanish: ildizni bir tomonda yolg'iz qoldirib, ikkala tomonni kvadratga ko'tarish va hosil bo'lgan oddiy tenglamani yechish.",
      terms: "radical — ildiz · isolate — yolg'iz qoldirish · square both sides — ikkala tomonni kvadratga ko'tarish",
    },
    {
      youtubeId: "-k6K-NoklSo",
      title: "When and why extraneous solutions happen",
      channel: "Khan Academy",
      minutes: 0,
      blurb:
        "Chet ildiz (soxta yechim) nega paydo bo'ladi: kvadratga ko'tarish yoki o'zgaruvchiga ko'paytirish teskari qaytarib bo'lmaydigan qadam, shuning uchun har bir javobni asl tenglamaga qo'yib tekshirish shart. SAT aynan shu tuzoqni qo'yadi.",
      terms: "extraneous solution — chet ildiz · original equation — asl tenglama · check — tekshirish",
    },
  ],
  "3.8": [
    {
      youtubeId: "6WMZ7J0wwMI",
      title: "Exponential growth functions",
      channel: "Khan Academy",
      minutes: 8,
      blurb:
        "Har qadamda bir xil songa ko'payib boradigan miqdor: y = a·bˣ dagi a boshlang'ich qiymat, b esa o'sish ko'paytuvchisi ekanini jadval va grafik orqali ko'rish.",
      terms: "exponential growth — eksponensial o'sish · initial value — boshlang'ich qiymat · growth factor — o'sish ko'paytuvchisi",
    },
    {
      youtubeId: "Cy1Pxz_wLfA",
      title: "Quadratic systems: a line and a parabola",
      channel: "Khan Academy",
      minutes: 6,
      blurb:
        "Darsning ikkinchi qismi uchun: to'g'ri chiziq va parabola sistemasini grafikda va algebraik usulda yechish, ikkala usulni solishtirish.",
      terms: "system — sistema · parabola — parabola · intersection — kesishish nuqtasi · substitution — o'rniga qo'yish",
    },
  ],
  "5.4": [
    {
      youtubeId: "yiH6GoscimY",
      title: "Sine and cosine of complements example",
      channel: "Khan Academy",
      minutes: 4,
      blurb:
        "To'g'ri burchakli uchburchakda bir o'tkir burchakning sinusi ikkinchisining kosinusiga teng: sin x = cos(90° − x). SAT bu qoidani deyarli har variantda so'raydi.",
      terms: "complementary angles — yig'indisi 90° bo'lgan burchaklar · sine — sinus · cosine — kosinus",
    },
  ],
  "5.7": [
    {
      youtubeId: "XyDMsotfJhE",
      title: "Completing the square to write equation in standard form of a circle",
      channel: "Khan Academy",
      minutes: 4,
      blurb:
        "x² + y² + Dx + Ey + F = 0 ko'rinishidagi aylana tenglamasini to'la kvadratga keltirib (x − h)² + (y − k)² = r² ga aylantirish, so'ng markaz va radiusni o'qish.",
      terms: "completing the square — to'la kvadratga keltirish · center — markaz · radius — radius",
    },
    {
      youtubeId: "u8JFdwmBvvQ",
      title: "Area of a sector given a central angle",
      channel: "Khan Academy",
      minutes: 2,
      blurb:
        "Markaziy burchak berilganda sektor yuzini topish: sektor butun doiraning burchak/360 qismi. Yoy uzunligi ham xuddi shu nisbat bilan topiladi.",
      terms: "sector — sektor · central angle — markaziy burchak · arc — yoy",
    },
  ],
  "2.6": [
    {
      youtubeId: "V6Xynlqc_tc",
      title: "Converting linear equations to slope-intercept form",
      channel: "Khan Academy",
      minutes: 5,
      blurb:
        "Har xil ko'rinishda berilgan to'g'ri chiziq tenglamasini y = mx + b ga keltirish, so'ng burchak koeffitsienti m va y o'qini kesish nuqtasi b ni darhol o'qish.",
      terms: "slope-intercept form — y = mx + b ko'rinishi · slope — burchak koeffitsienti · y-intercept — y o'qi bilan kesishish",
    },
  ],
  "3.2": [
    {
      youtubeId: "u1SAo2GiX8A",
      title: "Example 2: Factoring quadratics by grouping",
      channel: "Khan Academy",
      minutes: 4,
      blurb:
        "Bosh koeffitsienti 1 bo'lmagan kvadrat uchhadni guruhlab ko'paytuvchilarga ajratish: o'rta hadni ikkiga bo'lib, juft-juft umumiy ko'paytuvchini chiqarish.",
      terms: "factor — ko'paytuvchilarga ajratish · grouping — guruhlash · common factor — umumiy ko'paytuvchi",
    },
  ],
  "4.4": [
    {
      youtubeId: "OhUkMQtBGmE",
      title: "Fitting a line to data",
      channel: "Khan Academy",
      minutes: 8,
      blurb:
        "Sochilma diagrammadagi nuqtalarga mos chiziq o'tkazish va uning tenglamasidan bashorat qilish. SAT'da chiziqning burchak koeffitsienti va kesishish nuqtasi nimani anglatishini so'rashadi.",
      terms: "scatterplot — sochilma diagramma · line of best fit — eng mos chiziq · predict — bashorat qilish",
    },
  ],
  "5.2": [
    {
      youtubeId: "9ThXDY9Y3oU",
      title: "Similar triangle basics",
      channel: "Khan Academy",
      minutes: 9,
      blurb:
        "O'xshash uchburchaklar nima: burchaklari teng, tomonlari esa bir xil nisbatda. Mos tomonlarni to'g'ri juftlashni shu videodan o'rganing.",
      terms: "similar — o'xshash · corresponding sides — mos tomonlar · ratio — nisbat",
    },
  ],
  "5.3": [
    {
      youtubeId: "tSHitjFIjd8",
      title: "45-45-90 triangles",
      channel: "Khan Academy",
      minutes: 10,
      blurb:
        "Teng yonli to'g'ri burchakli uchburchakda tomonlar nisbati 1 : 1 : √2 ekani va katetdan gipotenuzani, gipotenuzadan katetni topish.",
      terms: "hypotenuse — gipotenuza · leg — katet · isosceles right triangle — teng yonli to'g'ri burchakli uchburchak",
    },
  ],
};

/** Every lesson code that has a video of either kind. */
export function hasVideos(code: string): boolean {
  return Boolean(LESSON_VIDEOS[code]?.length || LESSON_EMBEDS[code]?.length);
}
