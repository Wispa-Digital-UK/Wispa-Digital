import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionButton } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { postState } from "@/models/content";
import { listPosts } from "@/services/blog-posts";
import { deletePostAction } from "./actions";

export const metadata: Metadata = { title: "Blog posts" };

export default async function BlogAdminPage() {
  const actor = await requirePermission("content:write");
  await connection();
  const posts = await listPosts(actor);
  const now = new Date();

  return (
    <>
      <AdminPageHeader
        title="Blog posts"
        description="Drafts stay private. Published posts with a future date go live automatically."
        actions={
          <LinkButton href="/admin/blog/new">
            <Plus aria-hidden="true" /> New post
          </LinkButton>
        }
      />
      <Card>
        {posts.length === 0 ? (
          <EmptyState title="No posts yet" action={<LinkButton href="/admin/blog/new">Write a post</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Title</TH>
                <TH>Status</TH>
                <TH>Author</TH>
                <TH>Publish date</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {posts.map((post) => {
                const state = postState(post, now);
                return (
                  <TR key={post.id}>
                    <TD>
                      <Link href={`/admin/blog/${post.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                        {post.title}
                      </Link>
                      <p className="font-mono text-xs text-ink-500">/blog/{post.slug}</p>
                    </TD>
                    <TD>
                      <StatusBadge status={state} />
                    </TD>
                    <TD className="text-ink-600">{post.author?.name ?? "—"}</TD>
                    <TD className="text-ink-600">{formatDateTime(post.publishedAt)}</TD>
                    <TD>
                      <div className="flex justify-end gap-2">
                        <LinkButton href={`/admin/blog/${post.id}`} variant="secondary" size="sm">
                          Edit
                        </LinkButton>
                        <ActionButton
                          action={deletePostAction.bind(null, post.id)}
                          variant="ghost"
                          ariaLabel={`Delete ${post.title}`}
                          confirm={{ title: "Delete this post?", body: <><strong>{post.title}</strong> will be permanently deleted.</> }}
                        >
                          Delete
                        </ActionButton>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
