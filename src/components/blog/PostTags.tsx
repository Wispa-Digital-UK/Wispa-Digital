import { TagPills } from "@/components/site/TagPills";
import type { PostMetaProps } from "@/types/site";

/** A post's tags as small outlined pills. */
export function PostTags({ post, className }: PostMetaProps) {
  return <TagPills tags={post.tags} className={className} />;
}
