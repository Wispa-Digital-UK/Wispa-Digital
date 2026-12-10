import { cn } from "@/lib/utils";
import type { PostMetaProps } from "@/types/site";

/** A post's tags as small outlined pills. */
export function PostTags({ post, className }: PostMetaProps) {
  if (!post.tags.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Tags">
      {post.tags.map((tag) => (
        <li key={tag} className="rounded-full border border-line-2 px-3 py-1.5 text-[11.5px] leading-none font-semibold tracking-[0.08em] text-fg-2 uppercase">
          {tag}
        </li>
      ))}
    </ul>
  );
}
