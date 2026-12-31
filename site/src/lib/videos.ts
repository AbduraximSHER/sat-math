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
  ],
};

/** Every lesson code that has a video of either kind. */
export function hasVideos(code: string): boolean {
  return Boolean(LESSON_VIDEOS[code]?.length || LESSON_EMBEDS[code]?.length);
}
