import { AmbientVideo } from "@/components/ui/AmbientVideo";
import { YouTubeFacade } from "@/components/ui/YouTubeFacade";
import { youtubeId } from "@/lib/media-kinds";
import { variantLoader } from "@/lib/media-variants";
import { cn } from "@/lib/utils";
import type { CmsVideoProps } from "@/types/ui";

/** A poster a little wider than most video frames on screen, not the 2048 px original. */
const POSTER_WIDTH = 1024;

/**
 * Renders a VideoRef from the CMS without costing the page load: YouTube links become a click-to-play
 * thumbnail, uploads load nothing before they play (`player`) or before they scroll into view (`ambient`).
 */
export function CmsVideo({ video, mode = "player", className }: CmsVideoProps) {
  const poster = video.poster ? variantLoader({ src: video.poster.src, width: POSTER_WIDTH }) : undefined;
  const youtube = youtubeId(video.src);
  if (youtube) return <YouTubeFacade id={youtube} title={video.title} poster={poster} className={className} />;

  const type = video.src.endsWith(".webm") ? "video/webm" : "video/mp4";
  const sized = cn("aspect-video w-full bg-black object-cover", className);
  if (mode === "ambient") return <AmbientVideo src={video.src} type={type} poster={poster} title={video.title} className={sized} />;

  return (
    <video className={sized} poster={poster} aria-label={video.title} controls playsInline preload="none" width={video.width ?? undefined} height={video.height ?? undefined}>
      <source src={video.src} type={type} />
    </video>
  );
}
