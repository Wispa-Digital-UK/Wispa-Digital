"use client";

import { useState } from "react";
import { Play } from "@/components/icons";
import { CmsImage } from "@/components/ui/CmsImage";
import { CmsVideo } from "@/components/ui/CmsVideo";
import { frameRatio } from "@/lib/case-sections";
import { youtubeId } from "@/lib/media-kinds";
import type { CaseShowreelProps } from "@/types/site";
import { CaseFrame } from "../CaseFrame";

const SIZES = "(min-width: 1440px) 1440px, 100vw";

/**
 * The showreel: its poster with a large play button and a "Play · title" pill. Nothing of the film loads until
 * the visitor presses play; then it plays in place with the browser's controls. YouTube links use the site's facade.
 */
export function CaseShowreel({ video }: CaseShowreelProps) {
  const [playing, setPlaying] = useState(false);
  const ratio = frameRatio("auto", video, "16/9");

  if (!video) return <CaseFrame ratio={ratio} sizes={SIZES} placeholder="Showreel" />;

  if (youtubeId(video.src)) {
    return (
      <CaseFrame ratio={ratio} sizes={SIZES}>
        <div className="absolute inset-0 [&>*]:size-full">
          <CmsVideo video={video} />
        </div>
      </CaseFrame>
    );
  }

  return (
    <CaseFrame ratio={ratio} sizes={SIZES}>
      {playing ? (
        <video className="absolute inset-0 size-full bg-black object-contain" controls autoPlay playsInline aria-label={video.title}>
          <source src={video.src} type={video.src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
        </video>
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 size-full cursor-pointer" aria-label={`Play ${video.title}`}>
          {video.poster ? (
            <CmsImage image={video.poster} fill sizes={SIZES} alt="" className="transition-transform duration-[1400ms] ease-out-expo group-hover:scale-[1.02]" />
          ) : (
            <span className="absolute inset-0 bg-[radial-gradient(70%_70%_at_50%_40%,var(--glow),transparent_70%),linear-gradient(160deg,var(--surface-2),var(--surface))]" />
          )}
          <span className="absolute top-1/2 left-1/2 grid size-[clamp(72px,7.4vw,140px)] -translate-1/2 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_24px_60px_-20px_var(--accent)] transition-transform duration-500 ease-out-expo group-hover:scale-110 group-focus-visible:scale-110 [&_svg]:size-[30%] [&_svg]:translate-x-[6%]">
            <Play />
          </span>
          <span className="absolute bottom-[clamp(14px,1.6vw,26px)] left-[clamp(14px,1.6vw,26px)] max-w-[calc(100%-28px)] truncate rounded-full bg-black/60 px-4 py-2.5 text-[14px] leading-none font-semibold text-white backdrop-blur-md">
            Play · {video.title}
          </span>
        </button>
      )}
    </CaseFrame>
  );
}
