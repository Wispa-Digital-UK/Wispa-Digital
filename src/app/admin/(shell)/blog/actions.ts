"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity, revalidateRedirects } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { blogPostSchema } from "@/lib/validations/content";
import { postState } from "@/models/content";
import { createPost, deletePost, updatePost } from "@/services/blog-posts";
import type { ActionResult, ActionState } from "@/types/actions";

export async function createPostAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const post = await createPost(actor, blogPostSchema.parse(formObject(formData)));
    revalidateEntity("posts", [post.slug]);
    redirect(`/admin/blog/${post.id}?saved=created`);
  });
}

export async function updatePostAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { post, previousSlug } = await updatePost(actor, parseId(id), blogPostSchema.parse(formObject(formData)));
    revalidateEntity("posts", [post.slug, previousSlug]);
    if (previousSlug !== post.slug) revalidateRedirects();
    const state = postState(post);
    const message =
      state === "scheduled"
        ? "Post saved. It will go live at the scheduled time."
        : state === "published"
          ? "Post saved. The site is updated."
          : "Draft saved.";
    return { ok: true, message };
  });
}

export async function deletePostAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await deletePost(actor, parseId(id));
    revalidateEntity("posts", [slug]);
    return { ok: true };
  });
}
