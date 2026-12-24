"use client";

import { ExternalLink } from "lucide-react";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { Button } from "@/components/ui/Button";
import { caseSettingsFields } from "@/config/case-parts";
import { pageEditorPath } from "@/lib/content-paths";
import type { CaseSettingsProps } from "@/types/case-editor";
import { EditorPanel } from "./EditorPanel";
import { SettingSwitch } from "./SettingSwitch";

/** Right panel for the case study itself: publishing, its address, departments and SEO. */
export function CaseSettings({ settings, liveHref, onChange, onNavigate }: CaseSettingsProps) {
  return (
    <EditorPanel title="Case study settings" description="Publishing, web address, departments and search.">
      <div className="mb-6 divide-y divide-ink-100 rounded-xl border border-ink-200 bg-ink-50/60">
        <SettingSwitch
          label="Published"
          description="Visible on the website once saved."
          checked={settings.isPublished}
          onChange={(value) => onChange("isPublished", value)}
        />
        <SettingSwitch label="Featured" description="Shown on the home page." checked={settings.isFeatured} onChange={(value) => onChange("isFeatured", value)} />
      </div>

      <div className="space-y-5">
        {Object.entries(caseSettingsFields).map(([key, spec]) => (
          <ContentFieldEditor key={key} path={`page.${key}`} spec={spec} value={settings[key]} onChange={(value) => onChange(key, value)} />
        ))}
      </div>

      {liveHref ? (
        <section className="mt-8 rounded-xl border border-ink-200 p-4">
          <h3 className="text-[13px] font-semibold text-ink-900">Live page</h3>
          <a href={liveHref} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-[13px] break-all text-accent-700 hover:underline">
            {liveHref} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        </section>
      ) : null}

      <section className="mt-4 rounded-xl border border-ink-200 p-4">
        <h3 className="text-[13px] font-semibold text-ink-900">Contact band</h3>
        <p className="mt-0.5 text-xs text-ink-600">Every case study ends with the next one and the contact band of the Case studies page.</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => onNavigate(pageEditorPath("work"))}>
          Customize the Case studies page
        </Button>
      </section>
    </EditorPanel>
  );
}
