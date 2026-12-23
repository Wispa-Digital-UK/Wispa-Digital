import Link from "next/link";
import { Arrow } from "@/components/icons";
import { CmsImage } from "@/components/ui/CmsImage";
import { postArtHue, postPath } from "@/lib/blog";
import { formatLongDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { PostCardProps } from "@/types/site";

/**
 * A post as a card linking to it: its cover, or a gridded panel with its category written large in outline,
 * over the category, date, reading time, title and excerpt. `feature` puts the artwork beside the copy.
 */
export function PostCard({ post, category, feature = false }: PostCardProps) {
  const Heading = feature ? "h2" : "h3";

  return (
    <article className={cn("min-w-0", feature && "col-span-full")} data-reveal>
      <Link
        href={postPath(post.slug)}
        className={cn(
          "group grid h-full overflow-hidden rounded-[26px] bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] transition-[translate,box-shadow] duration-700 ease-out-expo hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] focus-visible:-translate-y-1.5 focus-visible:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)]",
          feature ? "grid-cols-2 max-lg:grid-cols-1" : "grid-rows-[auto_1fr]",
        )}
      >
        <div
          className={cn(
            "relative overflow-hidden bg-[#06101d]",
            feature ? "min-h-90 max-lg:min-h-55" : "min-h-50",
            !post.cover &&
              "bg-[image:radial-gradient(70%_90%_at_80%_10%,hsl(var(--hue)_70%_55%/0.34),transparent_65%),linear-gradient(rgb(92_227_223/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(92_227_223/0.07)_1px,transparent_1px)] bg-size-[auto,32px_32px,32px_32px]",
            !post.cover && postArtHue(category),
          )}
          aria-hidden="true"
        >
          {post.cover ? (
            <CmsImage
              image={post.cover}
              fill
              alt=""
              sizes={feature ? "(min-width: 64rem) 50vw, 100vw" : "(min-width: 700px) 50vw, 100vw"}
              className="object-cover transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.04]"
            />
          ) : category ? (
            <span
              className={cn(
                "absolute -bottom-[0.16em] left-5.5 font-display leading-none font-extrabold tracking-[-0.06em] whitespace-nowrap text-transparent [-webkit-text-stroke:1.5px_rgb(92_227_223/0.5)] transition-transform duration-1000 ease-out-expo group-hover:translate-x-3",
                feature ? "text-[clamp(96px,11vw,190px)]" : "text-[clamp(64px,7vw,120px)]",
              )}
            >
              {category}
            </span>
          ) : null}
        </div>
        <div className={cn("grid gap-3.5", feature ? "content-center p-[clamp(28px,3.4vw,56px)]" : "content-start p-[clamp(22px,2.4vw,34px)]")}>
          <p className="flex flex-wrap items-center gap-x-4.5 gap-y-2 text-[11.5px] leading-[1.3] font-semibold tracking-[0.14em] text-muted uppercase">
            {category ? <span className="text-accent">{category}</span> : null}
            {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{formatLongDate(post.publishedAt)}</time> : null}
            <span>{post.readingMinutes} min read</span>
          </p>
          <Heading
            className={cn(
              "font-display font-bold tracking-[-0.03em] text-balance",
              feature ? "text-[clamp(30px,3.2vw,52px)] leading-[1.04]" : "text-[clamp(22px,1.9vw,30px)] leading-[1.12]",
            )}
          >
            {post.title}
          </Heading>
          {post.excerpt ? <p className="max-w-[34em] text-base text-fg-2">{post.excerpt}</p> : null}
          <span className="mt-1.5 inline-flex items-center gap-2.5 text-[15px] font-semibold [&_svg]:size-3.25 [&_svg]:transition-[rotate] [&_svg]:duration-500 [&_svg]:ease-out-expo group-hover:[&_svg]:rotate-45">
            Read article <Arrow />
          </span>
        </div>
      </Link>
    </article>
  );
}
