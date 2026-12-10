"use client";

import { ChevronDown, ExternalLink, PenLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { saveSeoEntryAction } from "@/app/admin/(shell)/seo/listings/actions";
import { SearchPreview } from "@/components/admin/seo/SearchPreview";
import { SeoLengthMeter } from "@/components/admin/seo/SeoLengthMeter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { DESCRIPTION_RANGE, TITLE_RANGE } from "@/config/seo";
import { postPath } from "@/lib/blog";
import { entryDescription, entryTitle, lengthStatus } from "@/lib/seo-score";
import { cn } from "@/lib/utils";
import type { SeoListingRowProps, StatusMessage } from "@/types/admin";
import type { FieldErrors } from "@/types/actions";

const DOTS = { critical: "bg-danger-500", warning: "bg-sun-400", pass: "bg-success-600" } as const;

/** One page or post in the bulk editor: its listing at a glance, and an inline editor with live length meters and preview. */
export function SeoListingRow({ entry, titleTemplate }: SeoListingRowProps) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ metaTitle: entry.metaTitle, metaDescription: entry.metaDescription, slug: entry.slug ?? "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<StatusMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const shown = { ...entry, ...draft };
  const title = entryTitle(shown, titleTemplate);
  const description = entryDescription(shown);
  const path = entry.kind === "post" ? postPath(draft.slug || entry.slug || "") : entry.path;
  const statuses = [lengthStatus(title.length, TITLE_RANGE), lengthStatus(description.length, DESCRIPTION_RANGE)];
  const band = statuses.includes("missing") ? "critical" : statuses.every((status) => status === "good") ? "pass" : "warning";
  const dirty = draft.metaTitle !== entry.metaTitle || draft.metaDescription !== entry.metaDescription || draft.slug !== (entry.slug ?? "");
  const set = (key: keyof typeof draft) => (event: { target: { value: string } }) => setDraft((current) => ({ ...current, [key]: event.target.value }));

  const save = () =>
    startTransition(async () => {
      const input = entry.kind === "post" ? { kind: "post", id: entry.id, ...draft } : { kind: "page", id: entry.id, metaTitle: draft.metaTitle, metaDescription: draft.metaDescription };
      const result = await saveSeoEntryAction(input);
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}));
      setMessage({ tone: result.ok ? "ok" : "error", text: result.message ?? "Saved." });
      if (result.ok) router.refresh();
    });

  const reset = () => {
    setDraft({ metaTitle: entry.metaTitle, metaDescription: entry.metaDescription, slug: entry.slug ?? "" });
    setErrors({});
    setMessage(null);
  };

  return (
    <li className="group/row">
      <div className="flex items-start gap-3 px-5 py-4">
        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOTS[band])} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-ink-950">{entry.label}</span>
            <Badge tone={entry.kind === "page" ? "accent" : "neutral"}>{entry.kind === "page" ? "Page" : "Post"}</Badge>
            {entry.draft ? <Badge tone="warning">Not live</Badge> : null}
          </p>
          <p className="mt-0.5 truncate font-mono text-xs text-ink-500">{path}</p>
          <p className="mt-2 line-clamp-1 text-[13px] text-ink-800">{title}</p>
          <p className="line-clamp-1 text-xs text-ink-500">{description}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <SeoLengthMeter length={title.length} range={TITLE_RANGE} />
            <SeoLengthMeter length={description.length} range={DESCRIPTION_RANGE} />
          </div>
        </div>
        <Button size="sm" variant="secondary" aria-expanded={open} aria-controls={`${id}-editor`} onClick={() => setOpen((value) => !value)}>
          <PenLine aria-hidden="true" /> Edit
          <ChevronDown className={cn("transition-transform", open && "rotate-180")} aria-hidden="true" />
          <span className="sr-only"> listing for {entry.label}</span>
        </Button>
      </div>

      {open ? (
        <div id={`${id}-editor`} className="grid gap-5 border-t border-line bg-paper/50 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <div className="grid content-start gap-4">
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-title`} className="text-[13px] font-medium text-ink-800">
                Meta title
              </label>
              <Input id={`${id}-title`} value={draft.metaTitle} onChange={set("metaTitle")} maxLength={70} placeholder={entry.fallbackTitle} />
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-500">{draft.metaTitle.trim() ? (entry.usesTemplate ? "Shown through the title template." : "Shown as written.") : "Blank uses the placeholder."}</span>
                <SeoLengthMeter length={title.length} range={TITLE_RANGE} />
              </span>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-description`} className="text-[13px] font-medium text-ink-800">
                Meta description
              </label>
              <Textarea id={`${id}-description`} rows={3} value={draft.metaDescription} onChange={set("metaDescription")} maxLength={170} placeholder={entry.fallbackDescription} />
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-500">{draft.metaDescription.trim() ? "" : "Blank uses the placeholder."}</span>
                <SeoLengthMeter length={description.length} range={DESCRIPTION_RANGE} />
              </span>
            </div>
            {entry.kind === "post" ? (
              <div className="grid gap-1.5">
                <label htmlFor={`${id}-slug`} className="text-[13px] font-medium text-ink-800">
                  Address
                </label>
                <span className="flex items-center rounded-lg">
                  <span className="pr-1.5 font-mono text-xs text-ink-500">/blog/</span>
                  <Input
                    id={`${id}-slug`}
                    value={draft.slug}
                    onChange={set("slug")}
                    maxLength={120}
                    className="font-mono text-[13px]"
                    aria-invalid={errors.slug ? true : undefined}
                    aria-describedby={`${id}-slug-hint`}
                  />
                </span>
                <span id={`${id}-slug-hint`} className={cn("text-xs", errors.slug ? "text-danger-600" : "text-ink-500")}>
                  {errors.slug?.[0] ?? (entry.draft ? "Lowercase words joined by hyphens." : "Changing it redirects the old address here automatically.")}
                </span>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={save} disabled={pending || !dirty}>
                {pending ? "Saving…" : "Save"}
              </Button>
              <Button size="sm" variant="ghost" onClick={reset} disabled={pending || !dirty}>
                Undo changes
              </Button>
              <Link href={entry.editHref} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-accent-700 hover:underline">
                Full editor <ExternalLink className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <p aria-live="polite" className={cn("text-[13px]", message?.tone === "error" ? "text-danger-600" : "text-success-600")}>
              {message?.text}
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-ink-500">Preview</p>
            <SearchPreview title={title} description={description} path={path} />
          </div>
        </div>
      ) : null}
    </li>
  );
}
