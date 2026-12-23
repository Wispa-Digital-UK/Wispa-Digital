import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailTags } from "@/components/admin/details/DetailTags";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { postPath } from "@/lib/blog";
import { richTextToPlain } from "@/lib/rich-text";
import { truncate } from "@/lib/utils";
import type { PostDetailsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** A blog post, read-only. The body is shown as a plain-text preview; the editor has the full article. */
export function PostDetails({ post, state }: PostDetailsProps) {
  return (
    <>
      <DetailSection title="Overview">
        <DetailItem label="Title">{post.title}</DetailItem>
        <DetailItem label="URL">
          <span className="font-mono text-[13px]">{postPath(post.slug)}</span>
        </DetailItem>
        <DetailItem label="Status">
          <StatusBadge status={state} />
        </DetailItem>
        <DetailItem label="Publish date">{post.publishedAt ? <LocalTime value={post.publishedAt} /> : null}</DetailItem>
        <DetailItem label="Author">
          {post.author ? (
            <>
              {post.author.name}
              {post.author.role ? <span className="text-ink-500"> · {post.author.role}</span> : null}
            </>
          ) : null}
        </DetailItem>
        <DetailItem label="Reading time">{`${post.readingMinutes} min read`}</DetailItem>
        <DetailItem label="Last updated"><LocalTime value={post.updatedAt} /></DetailItem>
        <DetailItem label="Cover image">
          <DetailImage src={post.cover?.src} />
        </DetailItem>
        <DetailItem label="Tags" wide>
          <DetailTags items={post.tags} />
        </DetailItem>
        <DetailItem label="Excerpt" wide>
          <DetailText text={post.excerpt} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Content">
        <DetailItem label="Body preview" wide>
          <DetailText text={truncate(richTextToPlain(post.body), 480)} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Search engines">
        <DetailItem label="SEO title" wide>
          {post.seoTitle}
        </DetailItem>
        <DetailItem label="SEO description" wide>
          {post.seoDescription}
        </DetailItem>
      </DetailSection>
    </>
  );
}
