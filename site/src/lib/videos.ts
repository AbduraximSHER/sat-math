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
