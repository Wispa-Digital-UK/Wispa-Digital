"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout, FormSection } from "@/components/admin/FormSection";
import { SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField, ObjectListField } from "@/components/admin/json-fields";
import { socialPlatforms } from "@/config/options";
import type { SiteSettings } from "@/models/system";
import type { FormAction } from "@/types/actions";

export function SiteSettingsForm({ action, initial }: { action: FormAction; initial: SiteSettings }) {
  return (
    <AdminForm action={action} submitLabel="Save settings">
      <EditorLayout
        main={
          <>
            <FormSection title="Brand">
              <TextField name="siteName" label="Site name" required defaultValue={initial.siteName} maxLength={80} />
              <div className="grid gap-5 sm:grid-cols-2">
                <ImageField name="logo" label="Logo" defaultValue={initial.logo} hint="SVG or transparent PNG. The text wordmark shows if empty." />
                <ImageField name="favicon" label="Favicon" defaultValue={initial.favicon} hint="Square PNG or ICO, at least 48 × 48." />
              </div>
            </FormSection>

            <FormSection title="Contact details" description="Shown in the footer and on the Contact page.">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="contactEmail" label="Email" type="email" required defaultValue={initial.contactEmail} />
                <TextField name="contactPhone" label="Phone" type="tel" defaultValue={initial.contactPhone} maxLength={40} />
              </div>
              <TextareaField name="address" label="Address" rows={3} maxLength={300} defaultValue={initial.address} />
            </FormSection>

            <FormSection title="Social links">
              <ObjectListField
                name="socialLinks"
                label="Profiles"
                addLabel="Add profile"
                columns={[
                  { key: "platform", label: "Platform", options: socialPlatforms, width: "w-44" },
                  { key: "url", label: "URL", placeholder: "https://" },
                ]}
                defaultValue={initial.socialLinks.map((link) => ({ platform: link.platform, url: link.url }))}
              />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Announcement bar" description="A thin banner above the header on every page.">
              <SwitchField name="announcementEnabled" label="Show announcement" defaultChecked={initial.announcementEnabled} />
              <TextField name="announcementText" label="Text" defaultValue={initial.announcementText} maxLength={160} />
              <TextField name="announcementHref" label="Link (optional)" defaultValue={initial.announcementHref} placeholder="/work or https://…" />
            </FormSection>
            <FormSection title="SEO defaults" description="Used when a page has no SEO of its own.">
              <TextField name="seoTitle" label="Default meta title" required defaultValue={initial.seoTitle} maxLength={70} />
              <TextareaField name="seoDescription" label="Default meta description" required rows={3} maxLength={170} defaultValue={initial.seoDescription} />
              <ImageField name="ogImage" label="Default social share image" defaultValue={initial.ogImage} hint="1200 × 630 works best." />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
