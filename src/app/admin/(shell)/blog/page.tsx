import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { PostDetails } from "@/components/admin/details";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { countWhere } from "@/lib/array";
import { requirePermission } from "@/lib/session";
import { postState } from "@/models/content";
import { listPosts } from "@/services/blog-posts";
import { deletePostAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Blog posts" };

export default async function BlogAdminPage() {
  const actor = await requirePermission("content:view");
  await connection();
  const posts = await listPosts(actor);
  const now = new Date();

  return (
    <>
      <AdminPageHeader
        title="Blog posts"
        stats={[
          { label: "total", value: posts.length, tone: "accent" },
          { label: "published", value: countWhere(posts, (post) => postState(post, now) === "published"), tone: "success" },
          { label: "scheduled", value: countWhere(posts, (post) => postState(post, now) === "scheduled"), tone: "warning" },
          { label: "drafts", value: countWhere(posts, (post) => postState(post, now) === "draft") },
        ]}
        description="Drafts stay private. Published posts with a future date go live automatically."
        actions={
          <LinkButton href="/admin/blog/new">
            <Plus aria-hidden="true" /> New post
          </LinkButton>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Blog posts"
          title="Blog posts"
          rows={posts}
          rowKey={(post) => post.id}
          searchText={(post) => `${post.title} ${post.slug} ${post.author?.name ?? ""} ${post.tags.join(" ")} ${postState(post, now)}`}
          empty={<EmptyState title="No posts yet" action={<LinkButton href="/admin/blog/new">Write a post</LinkButton>} />}
          columns={[
            {
              key: "title",
              header: "Title",
              sortValue: (post) => post.title,
              cell: (post) => (
                <RecordCell
                  title={post.title}
                  href={`/admin/blog/${post.id}`}
                  subtitle={`/blog/${post.slug}`}
                  mono
                  image={post.cover?.src}
                  fallback={post.title.charAt(0).toUpperCase()}
                />
              ),
            },
            {
              key: "status",
              header: "Status",
              sortValue: (post) => postState(post, now),
              cell: (post) => <StatusBadge status={postState(post, now)} />,
            },
            {
              key: "author",
              header: "Author",
              hideBelow: "lg",
              cellClassName: "text-ink-600",
              sortValue: (post) => post.author?.name,
              cell: (post) => post.author?.name ?? "—",
            },
            {
              key: "date",
              header: "Publish date",
              hideBelow: "md",
              cellClassName: "whitespace-nowrap text-ink-600",
              sortValue: (post) => post.publishedAt,
              cell: (post) => <LocalTime value={post.publishedAt} />,
            },
          ]}
          actions={(post) => (
            <TableActions label={post.title}>
              <ViewAction label={post.title} title={post.title} description="Blog post details" editHref={`/admin/blog/${post.id}`}>
                <PostDetails post={post} state={postState(post, now)} />
              </ViewAction>
              <EditAction href={`/admin/blog/${post.id}`} label={post.title} />
              <DeleteAction
                action={deletePostAction.bind(null, post.id)}
                label={post.title}
                title="Delete this post?"
                body={
                  <>
                    <strong>{post.title}</strong> will be permanently deleted.
                  </>
                }
              />
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
