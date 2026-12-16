import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BlogPostForm } from "@/components/forms/BlogPostForm";
import { requirePermission } from "@/lib/session";
import { listAuthorOptions } from "@/services/team";
import { createPostAction } from "../actions";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  const actor = await requirePermission("content:create");
  const authors = await listAuthorOptions(actor);
  return (
    <>
      <AdminPageHeader title="New post" back={{ href: "/admin/blog", label: "Blog posts" }} />
      <BlogPostForm action={createPostAction} authors={authors} />
    </>
  );
}
