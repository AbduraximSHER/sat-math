import { T } from "@/components/t";
import { Clock, PlayCircle } from "lucide-react";
import type { LessonVideo } from "@/lib/videos";

/** Native video players; nothing downloads until the student presses play. */
export function LessonVideos({ videos }: { videos: LessonVideo[] }) {
  return (
    <div className="no-print space-y-6">
      {videos.map((video) => (
        <figure key={video.src} className="card overflow-hidden">
          <video
            controls
            playsInline
            preload="none"
            poster={video.poster}
            className="aspect-video w-full bg-black"
            aria-label={`Video dars: ${video.title}`}
          >
            <source src={video.src} type="video/mp4" />
            <T uz={"Brauzeringiz videoni ko'rsata olmaydi."} en={"Your browser cannot play the video."} />{" "}<a href={video.src}><T uz={"Faylni yuklab oling"} en={"Download the file"} /></a>.
          </video>
          <figcaption className="p-4">
            <p className="flex flex-wrap items-center gap-2 font-semibold text-heading">
              <PlayCircle className="size-4 text-brand" aria-hidden /> {video.title}
              <span className="chip">
                <Clock className="size-3.5" aria-hidden /> {video.minutes}{" "}<T uz={"daqiqa"} en={"minutes"} />
              </span>
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{video.blurb}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
