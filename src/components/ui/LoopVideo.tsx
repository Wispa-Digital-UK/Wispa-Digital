"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "@/components/icons";
import { useInViewPlayback } from "@/hooks/useInViewPlayback";
import { variantLoader } from "@/lib/media-variants";
import { cn } from "@/lib/utils";
import type { LoopVideoProps } from "@/types/ui";

const POSTER_WIDTH = 1024;

/**
 * A muted loop that fills its (relative) parent: it plays while on screen, with a button to pause it for good.
 * With reduced motion it waits on its poster until the visitor presses play.
 */
export function LoopVideo({ video, preload = "none", className }: LoopVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // Set when the visitor pauses, so scrolling back into view doesn't restart it.
  const [held, setHeld] = useState(false);
  useInViewPlayback(ref, !held);

  const poster = video.poster ? variantLoader({ src: video.poster.src, width: POSTER_WIDTH }) : undefined;
  const type = video.src.endsWith(".webm") ? "video/webm" : "video/mp4";

  const toggle = () => {
    const el = ref.current!;
    if (playing) {
      setHeld(true);
      el.pause();
    } else {
      setHeld(false);
      el.play().catch(() => undefined);
    }
  };

  return (
    <>
      <video
        ref={ref}
        className={cn("absolute inset-0 size-full object-cover", className)}
        poster={poster}
        aria-label={video.title}
        muted
        loop
        playsInline
        preload={preload}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={video.src} type={type} />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${video.title}` : `Play ${video.title}`}
        className="absolute right-[clamp(12px,1.4vw,22px)] bottom-[clamp(12px,1.4vw,22px)] z-1 grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur-md transition-[background-color,scale] duration-300 hover:scale-105 hover:bg-black/75 [&_svg]:size-4"
      >
        {playing ? <Pause /> : <Play />}
      </button>
    </>
  );
}
