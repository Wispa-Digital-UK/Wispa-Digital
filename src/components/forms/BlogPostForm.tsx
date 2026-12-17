"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { RichTextField } from "@/components/admin/RichTextField";
import { DateTimeField, SelectField, SlugField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField, TagsField } from "@/components/admin/json-fields";
import { SeoFields } from "@/components/forms/SeoFields";
import { OTHER_AUTHOR } from "@/config/options";
import { toSelectOptions } from "@/lib/form-fields";
import { emptyDoc } from "@/lib/rich-text";
import type { BlogPostFormProps } from "@/types/forms";
import type { PostStatus } from "@/types/models/content";

export function BlogPostForm({ action, initial, authors }: BlogPostFormProps) {
  const [status, setStatus] = useState<PostStatus>(initial?.status ?? "draft");
  const [authorId, setAuthorId] = useState(initial?.authorId ?? "");

  return (
    <AdminForm action={action} submitLabel={initial ? "Save post" : "Create post"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Post">
              <TextField name="title" label="Title" required defaultValue={initial?.title} maxLength={160} />
              <SlugField defaultValue={initial?.slug} prefix="/blog/" />
              <TextareaField name="excerpt" label="Excerpt" required rows={3} maxLength={300} defaultValue={initial?.excerpt} hint="Shown on the blog list and in search results." />
            </FormSection>
            <FormSection title="Body">
              <RichTextField name="body" label="Body" defaultValue={initial?.body ?? emptyDoc()} minHeight="lg" />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <fieldset>
                <legend className="text-[13px] font-medium text-ink-800">Status</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["draft", "published"] as const).map((value) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-sm has-[:checked]:border-accent-500 has-[:checked]:bg-accent-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-500"
                    >
                      <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} className="accent-accent-600" />
                      {value === "draft" ? "Draft" : "Published"}
                    </label>
                  ))}
                </div>
              </fieldset>
              <DateTimeField
                name="publishedAt"
                label="Publish date"
                defaultValue={initial?.publishedAt ? initial.publishedAt.toISOString() : null}
                hint={
                  status === "published"
                    ? "Leave empty to publish now. A future date schedules the post."
                    : "Optional. Used when you publish."
                }
              />
              <SelectField
                name="authorId"
                label="Author"
                options={[...toSelectOptions(authors), { value: OTHER_AUTHOR, label: "Other" }]}
                emptyLabel="No author"
                defaultValue={initial?.authorId}
                onChange={setAuthorId}
                hint="Authors come from Team."
              />
              {authorId === OTHER_AUTHOR ? (
                <TextField name="authorName" label="Author name" required maxLength={80} hint="Added to the author list for your next posts." />
              ) : null}
              <TagsField name="tags" label="Tags" defaultValue={initial?.tags ?? []} />
            </FormSection>
            <FormSection title="Cover image">
              <ImageField name="cover" label="Cover" defaultValue={initial?.cover ?? null} />
            </FormSection>
            <SeoFields seoTitle={initial?.seoTitle} seoDescription={initial?.seoDescription} />
          </>
        }
      />
    </AdminForm>
  );
}
