"use client";

import { useState } from "react";
import { preconnect } from "react-dom";
import { cn } from "@/lib/utils";
import type { YouTubeFacadeProps } from "@/types/ui";

const EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/**
 * A YouTube video as a thumbnail and a play button. YouTube's player (~1 MB of script) loads only
 * after a click; hovering warms up the connection so it starts quickly.
 */
export function YouTubeFacade({ id, title, poster, className }: YouTubeFacadeProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className={cn("relative aspect-video overflow-hidden bg-black", className)}>
      {playing ? (
        <iframe
          src={`${EMBED_ORIGIN}/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          onPointerEnter={() => preconnect(EMBED_ORIGIN)}
          className="group absolute inset-0 size-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a remote thumbnail, shown as-is */}
          <img
            src={poster ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-black/70 text-white transition-transform duration-200 group-hover:scale-110">
            <svg viewBox="0 0 24 24" className="ml-1 size-7 fill-current" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="sr-only">Play video: {title}</span>
        </button>
      )}
    </div>
  );
}
