"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { Clock, ExternalLink, Languages, PlayCircle } from "lucide-react";
import { useState } from "react";
import type { LessonEmbed } from "@/lib/videos";

/**
 * YouTube lessons behind a click-to-play cover: the page only shows a thumbnail, and
 * the player (from youtube-nocookie.com) loads when the student presses play.
 */
export function LessonEmbeds({ videos }: { videos: LessonEmbed[] }) {
  return (
    <div className="no-print space-y-6">
      {videos.map((video) => (
        <EmbedCard key={video.youtubeId} video={video} />
      ))}
    </div>
  );
}

function EmbedCard({ video }: { video: LessonEmbed }) {
  const en = useEn();
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${video.youtubeId}`;

  return (
    <figure className="card overflow-hidden">
      <div className="relative aspect-video w-full bg-black">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&cc_load_policy=1`}
            title={(en ? `Video lesson: ${video.title}` : `Video dars: ${video.title}`)}
            className="absolute inset-0 size-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group absolute inset-0 size-full"
            aria-label={(en ? `Watch the video: ${video.title}` : `Videoni ko'rish: ${video.title}`)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail, loaded lazily */}
            <img
              src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="size-full object-cover opacity-80 transition group-hover:opacity-100"
            />
            <PlayCircle
              className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-lg transition group-hover:scale-110"
              aria-hidden
            />
          </button>
        )}
      </div>
      <figcaption className="p-4">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-heading">
          <PlayCircle className="size-4 text-brand" aria-hidden /> {video.title}
          {video.minutes > 0 && (
            <span className="chip">
              <Clock className="size-3.5" aria-hidden /> {video.minutes}{" "}<T uz={"daqiqa"} en={"minutes"} />
            </span>
          )}
          <span className="chip">
            <Languages className="size-3.5" aria-hidden />{" "}<T uz={"inglizcha ·"} en={"English ·"} />{" "}{video.channel}
          </span>
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{video.blurb}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink"><T uz={"Kalit so'zlar:"} en={"Key words:"} /></span> {video.terms}
        </p>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-sm text-brand hover:underline"
        >
          <T uz={"YouTube'da ochish"} en={"Open on YouTube"} />{" "}<ExternalLink className="size-3.5" aria-hidden />
        </a>
      </figcaption>
    </figure>
  );
}
