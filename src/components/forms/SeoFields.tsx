"use client";

import { FormSection } from "@/components/admin/FormSection";
import { TextareaField, TextField } from "@/components/admin/fields";

/** Optional per-item SEO overrides. */
export function SeoFields({ seoTitle, seoDescription }: { seoTitle?: string | null; seoDescription?: string | null }) {
  return (
    <FormSection title="SEO" description="Optional. Defaults to the title and summary.">
      <TextField name="seoTitle" label="Meta title" defaultValue={seoTitle} maxLength={70} />
      <TextareaField name="seoDescription" label="Meta description" defaultValue={seoDescription} rows={3} maxLength={170} />
    </FormSection>
  );
}
