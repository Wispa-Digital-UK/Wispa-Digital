import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { BlogPostForm } from "@/components/forms/BlogPostForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { postState } from "@/models/content";
import { getPost } from "@/services/blog-posts";
import { listAuthorOptions } from "@/services/team";
import { updatePostAction } from "../actions";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params, searchParams }: PageProps<"/admin/blog/[id]">) {
  const actor = await requirePermission("content:write");
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const [post, authors] = await Promise.all([getPost(actor, id), listAuthorOptions(actor)]);
  if (!post) notFound();
  const state = postState(post);

  return (
    <>
      <AdminPageHeader
        title={post.title}
        description={<StatusBadge status={state} />}
        back={{ href: "/admin/blog", label: "Blog posts" }}
        actions={
          state === "published" ? (
            <LinkButton href={`/blog/${post.slug}`} target="_blank" variant="secondary">
              <ExternalLink aria-hidden="true" /> View on site
            </LinkButton>
          ) : null
        }
      />
      <CreatedNotice show={query.saved === "created"} label="Post" />
      <BlogPostForm action={updatePostAction.bind(null, post.id)} initial={post} authors={authors} />
    </>
  );
}
