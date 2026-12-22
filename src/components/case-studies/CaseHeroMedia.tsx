import { CmsVideo } from "@/components/ui/CmsVideo";
import { LoopVideo } from "@/components/ui/LoopVideo";
import { frameRatio } from "@/lib/case-sections";
import { youtubeId } from "@/lib/media-kinds";
import type { CaseHeroMediaProps } from "@/types/site";
import { CaseFrame } from "./CaseFrame";
import { CaseMedia } from "./CaseMedia";

const SIZES = "(min-width: 1000px) 66vw, 100vw";

/**
 * The hero's visual, in order of preference: its film (a pausable loop, or a click-to-play YouTube link), its
 * cover image (preloaded, as the page's largest paint), its animated visual, else a placeholder of the same shape.
 */
export function CaseHeroMedia({ item }: CaseHeroMediaProps) {
  const video = item.heroVideo;
  if (video) {
    return (
      <CaseFrame ratio={frameRatio("auto", video, "16/10")} sizes={SIZES}>
        {youtubeId(video.src) ? (
          <div className="absolute inset-0 [&>*]:size-full">
            <CmsVideo video={video} />
          </div>
        ) : (
          <LoopVideo video={video} preload="auto" />
        )}
      </CaseFrame>
    );
  }
  if (item.cover) return <CaseFrame image={item.cover} ratio={frameRatio("auto", item.cover, "16/10")} sizes={SIZES} preload />;
  if (item.art) {
    return (
      <CaseFrame ratio="16/10" sizes={SIZES}>
        <CaseMedia item={item} active film />
      </CaseFrame>
    );
  }
  return <CaseFrame ratio="16/10" sizes={SIZES} placeholder="Hero film" />;
}
