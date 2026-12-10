import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { PostCardProps } from "@/types/site";
import { PostMeta } from "./PostMeta";
import { PostTags } from "./PostTags";

/** One post in the blog list. The whole card is the link; the title names it for screen readers. */
export function PostCard({ post, featured = false }: PostCardProps) {
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-panel border border-line bg-surface transition-[border-color,translate] duration-500 ease-out-expo hover:-translate-y-1 hover:border-line-2",
        "outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-accent",
        featured && "col-span-2 max-md:col-span-1",
        featured && post.cover && "lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]",
      )}
    >
      {post.cover ? (
        <div className={cn("relative aspect-[16/10] overflow-hidden bg-surface-2", featured && "lg:aspect-auto lg:min-h-full")}>
          <Image
            src={post.cover.src}
            alt={post.cover.alt}
            fill
            sizes={featured ? "(min-width: 64rem) 55vw, 100vw" : "(min-width: 64rem) 33vw, 100vw"}
            className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <div className={cn("flex flex-1 flex-col gap-5 p-[clamp(26px,2.6vw,40px)]", featured && "justify-center")}>
        <PostTags post={post} />
        <h2
          className={cn(
            "font-display leading-[1.08] font-bold tracking-[-0.035em] text-balance text-fg",
            featured ? "text-[clamp(32px,3.4vw,54px)]" : "text-[clamp(24px,2vw,30px)]",
          )}
        >
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? <p className={cn("text-fg-2", featured ? "type-lead max-w-[34em]" : "text-[15.5px] leading-[1.6]")}>{post.excerpt}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-5">
          <PostMeta post={post} />
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line-2 text-fg transition-colors duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3.5"
          >
            <Arrow dir="ne" />
          </span>
        </div>
      </div>
    </article>
  );
}
