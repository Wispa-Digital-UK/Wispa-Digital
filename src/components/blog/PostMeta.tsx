import { cn, formatDate } from "@/lib/utils";
import type { PostMetaProps } from "@/types/site";

/** Date, reading time and author, in one quiet line. */
export function PostMeta({ post, className }: PostMetaProps) {
  const parts = [formatDate(post.publishedAt), `${post.readingMinutes} min read`, post.author?.name].filter(Boolean);
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] font-medium text-muted", className)}>
      {parts.map((part, i) => (
        <span key={part} className="inline-flex items-center gap-2.5">
          {i > 0 ? <span aria-hidden="true" className="size-1 rounded-full bg-line-2" /> : null}
          {part}
        </span>
      ))}
    </p>
  );
}
