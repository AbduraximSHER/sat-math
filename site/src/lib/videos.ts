/**
 * Video lessons shown on a lesson page, keyed by lesson code.
 * The files live in public/videos. Cloudflare Workers serves each static asset
 * up to 25 MiB, so every file here must stay below that (see README).
 */
export type LessonVideo = {
  src: string;
  poster: string;
  title: string;
  minutes: number;
  blurb: string;
};

export const LESSON_VIDEOS: Record<string, LessonVideo[]> = {
  "1.9": [
    {
      src: "/videos/Dars-1.9-darslik.mp4",
      poster: "/videos/Dars-1.9-darslik.jpg",
      title: "To'liq darslik",
      minutes: 30,
      blurb:
        "Har bir qoida qayerdan kelgani va isboti bilan: ta'rif, geometriya, soddalashtirish, amallar, maxrajdagi ildiz, soxta yechimlar, SAT mashq va uyga vazifa.",
    },
    {
      src: "/videos/Dars-1.9.mp4",
      poster: "/videos/Dars-1.9.jpg",
      title: "Qisqa variant",
      minutes: 16,
      blurb: "Asosiy g'oyalar va tez takrorlash uchun: ta'rif, ko'paytma qoidasi, soddalashtirish va SAT misollari.",
    },
  ],
};
