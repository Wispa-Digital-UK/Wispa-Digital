"use client";

import { ExternalLink, RotateCcw } from "lucide-react";
import { useState } from "react";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { Button } from "@/components/ui/Button";
import { pageTemplate } from "@/lib/page-builder";
import { seoFields } from "@/lib/page-fields";
import type { PageSettingsProps } from "@/types/editor";
import type { PageSeo } from "@/types/page-builder";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorPanel } from "./EditorPanel";

/** Right panel for the page itself: SEO, and resetting the whole page to its template. */
export function PageSettings({ pageKey, seo, onChange, onReset, resetting }: PageSettingsProps) {
  const template = pageTemplate(pageKey);
  const [confirm, setConfirm] = useState(false);

  return (
    <EditorPanel title="Page settings" description={`${template.title} · ${template.path}`}>
      <section className="space-y-5">
        <div>
          <h3 className="text-[13px] font-semibold text-ink-900">Search and sharing</h3>
          <p className="mt-0.5 text-xs text-ink-500">Blank fields use: “{template.seo.metaTitle}”.</p>
        </div>
        {(Object.keys(seoFields) as Array<keyof PageSeo>).map((key) => (
          <ContentFieldEditor key={key} path={`seo.${key}`} spec={seoFields[key]} value={seo[key]} onChange={(value) => onChange(key, value)} />
        ))}
      </section>

      <section className="mt-8 rounded-xl border border-ink-200 p-4">
        <h3 className="text-[13px] font-semibold text-ink-900">Live page</h3>
        <a
          href={template.path}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-accent-700 hover:underline"
        >
          {template.path} <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </section>

      <section className="mt-4 rounded-xl border border-danger-600/15 bg-danger-50/50 p-4">
        <h3 className="text-[13px] font-semibold text-ink-900">Reset page</h3>
        <p className="mt-0.5 text-xs text-ink-600">Restores the original sections, order and copy, and publishes it straight away.</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => setConfirm(true)} disabled={resetting}>
          <RotateCcw aria-hidden="true" /> {resetting ? "Resetting…" : "Reset to default layout"}
        </Button>
      </section>

      <ConfirmDialog
        open={confirm}
        title="Reset this page?"
        body="Every section, its order and its copy go back to the original layout, and the live page updates immediately. This can't be undone."
        confirmLabel="Reset page"
        danger
        onConfirm={onReset}
        onClose={() => setConfirm(false)}
      />
    </EditorPanel>
  );
}
