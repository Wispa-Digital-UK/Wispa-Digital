"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { FormSection } from "@/components/admin/FormSection";
import { SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/json-fields";
import type { SeoSettingsFormProps } from "@/types/forms";

/** Site-wide SEO: default title and description, the title template, share image, indexing and Search Console. */
export function SeoSettingsForm({ action, initial }: SeoSettingsFormProps) {
  return (
    <AdminForm action={action} submitLabel="Save SEO">
      <div className="grid gap-6">
        <FormSection title="Search appearance" description="Used on every page that has no SEO of its own.">
          <TextField name="seoTitle" label="Default meta title" required defaultValue={initial.seoTitle} maxLength={70} hint="Shown for the home page and as a fallback. 30–60 characters." />
          <TextareaField
            name="seoDescription"
            label="Default meta description"
            required
            rows={3}
            maxLength={170}
            defaultValue={initial.seoDescription}
            hint="The grey text under the title in Google. 70–160 characters."
          />
          <TextField
            name="titleTemplate"
            label="Title template"
            required
            defaultValue={initial.titleTemplate}
            maxLength={80}
            hint="%s is replaced by each page's title, e.g. “About — Wispa Digital”."
          />
        </FormSection>
        <FormSection title="Social sharing" description="What links look like on LinkedIn, X, WhatsApp and Slack.">
          <ImageField name="ogImage" label="Default share image" defaultValue={initial.ogImage} hint="1200 × 630 works best. Pages can set their own in the page editor." />
          <TextField name="twitterHandle" label="X (Twitter) handle" defaultValue={initial.twitterHandle} maxLength={16} placeholder="@wispadigital" />
        </FormSection>
        <FormSection title="Indexing" description="How search engines treat the site.">
          <SwitchField
            name="robotsIndex"
            label="Allow search engines"
            description="Off adds noindex to every page and closes robots.txt. Use it only for a staging site."
            defaultChecked={initial.robotsIndex}
          />
          <TextField
            name="googleSiteVerification"
            label="Google Search Console verification"
            defaultValue={initial.googleSiteVerification}
            maxLength={120}
            placeholder="e.g. 1a2B3c4D5e6F7g8H9i0J"
            hint="In Search Console choose the HTML tag method and paste only its content value."
          />
        </FormSection>
      </div>
    </AdminForm>
  );
}
