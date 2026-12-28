import type { CSSProperties } from "react";
import { Arrow } from "@/components/icons";
import { Accent } from "@/components/site/Accent";
import { SiteLink } from "@/components/site/SiteLink";
import { AmbientVideo } from "@/components/ui/AmbientVideo";
import { ISF_HOMEPAGE_VIDEO } from "@/lib/case-pages";
import { caseStudyPath } from "@/lib/content-paths";
import { youtubeId } from "@/lib/media-kinds";
import { variantLoader } from "@/lib/media-variants";
import { cn } from "@/lib/utils";
import type { CaseFeatureLayout, CaseFeatureProps } from "@/types/site";
import { CaseMedia } from "./CaseMedia";

const POSTER_WIDTH = 1024;

const fill = "absolute inset-0 size-full object-cover";

/*
 * The film fills 75% of the frame's width, so its drawing grid is carried out to the frame's edges in CSS.
 * The film is 1200 px wide at 75cqw, so one film pixel is 1/16 cqw: cells are 54 px, every fifth line heavier.
 */
const drawingGrid: CSSProperties = {
  backgroundColor: "#eeeae2",
  backgroundImage:
    "linear-gradient(90deg, #d6d2cb 2px, transparent 2px), linear-gradient(#d6d2cb 2px, transparent 2px), " +
    "linear-gradient(90deg, #e2ded6 1px, transparent 1px), linear-gradient(#e2ded6 1px, transparent 1px)",
  backgroundSize: "16.875cqw 16.875cqw, 16.875cqw 16.875cqw, 3.375cqw 3.375cqw, 3.375cqw 3.375cqw",
  backgroundPosition: "23.75cqw 0, 0 8.525cqw, 13.625cqw 0, 0 1.775cqw",
};

/** What changes with the card's place: its width, the frame's shape, where the copy sits and the title's size. */
const layouts: Record<CaseFeatureLayout, { card: string; link: string; media: string; copy: string; title: string }> = {
  lead: {
    card: "col-span-full",
    link: "",
    media: "aspect-[2/1]",
    copy: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-10 pr-[clamp(22px,3.8vw,72px)] max-md:grid-cols-1",
    title: "text-[clamp(24px,2.1vw,40px)]",
  },
  half: {
    card: "",
    link: "flex flex-col",
    media: "aspect-[16/10]",
    copy: "flex flex-1 flex-col justify-between",
    title: "text-[clamp(22px,1.9vw,32px)]",
  },
  split: {
    card: "col-span-full",
    link: "lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]",
    media: "aspect-[2/1] lg:aspect-[16/10]",
    copy: "flex flex-col justify-between lg:p-[clamp(28px,3vw,48px)]",
    title: "text-[clamp(24px,2.4vw,42px)]",
  },
};


export function CaseFeature({ item, study, layout }: CaseFeatureProps) {
  const { video, client, kind, title, tags, href } = item;
  const styles = layouts[layout];
  const lead = layout === "lead";
  const onGrid = lead && video?.src === ISF_HOMEPAGE_VIDEO.src;
  const youtube = video ? youtubeId(video.src) : null;

  return (
    <article className={cn("min-w-0", styles.card)} data-client={client} data-reveal>
      <SiteLink
        href={study ? caseStudyPath(study.slug) : href || "/contact"}
        className={cn(
          "group relative block h-full overflow-hidden rounded-[26px] bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] transition-[translate,box-shadow] duration-700 ease-out-expo hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] focus-visible:-translate-y-1.5 focus-visible:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)]",
          styles.link,
        )}
      >
        <div className={cn("@container relative overflow-hidden max-sm:aspect-[10/7]", styles.media)} data-cursor="View">
          <div
            className="absolute inset-0 transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
            style={onGrid ? drawingGrid : undefined}
          >
            {youtube ? (
              // eslint-disable-next-line @next/next/no-img-element -- a remote thumbnail, shown as-is; the card is a link, so nothing plays in it
              <img src={`https://i.ytimg.com/vi/${youtube}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" className={fill} />
            ) : video ? (
              <AmbientVideo
                key={video.src}
                src={video.src}
                type={video.src.endsWith(".webm") ? "video/webm" : "video/mp4"}
                poster={video.poster ? variantLoader({ src: video.poster.src, width: POSTER_WIDTH }) : undefined}
                preload={lead ? "auto" : "none"}
                title={video.title || `${client} project film`}
                className={onGrid ? "absolute top-[-1.7%] left-[12.5%] aspect-[10/7] w-[75%] max-w-none max-sm:inset-0 max-sm:aspect-auto max-sm:size-full max-sm:object-cover" : fill}
              />
            ) : (
              <CaseMedia item={study ?? { art: null, cover: null }} active={false} />
            )}
          </div>
        </div>

        <div className={cn("gap-y-5 p-[clamp(22px,2.4vw,34px)]", styles.copy)}>
          <div className="grid min-w-0 gap-4">
            <p className="flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] leading-[1.3] font-semibold tracking-[0.16em] text-muted uppercase">
              <span className="text-accent">{client}</span>
              <span>{kind}</span>
            </p>
            <h3 className={cn(styles.title, "font-display leading-[1.12] font-bold tracking-[-0.03em] text-balance [&_em]:text-fg-2 [&_em]:not-italic")}>
              <Accent text={title} />
            </h3>
          </div>
          <div className="flex items-center gap-9">
            {tags.length ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="Departments">
                {tags.map((tag) => (
                  <li key={tag.label} className="inline-flex h-6.5 items-center rounded-full bg-surface-2 px-2.5 text-[12.5px] text-fg-2">
                    {tag.label}
                  </li>
                ))}
              </ul>
            ) : null}
            <i
              className="ml-auto grid size-14 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-[background-color,color,rotate] duration-600 ease-out-expo group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink group-focus-visible:rotate-45 group-focus-visible:bg-accent group-focus-visible:text-accent-ink [&_svg]:size-3.5"
              aria-hidden="true"
            >
              <Arrow />
            </i>
          </div>
        </div>
      </SiteLink>
    </article>
  );
}
