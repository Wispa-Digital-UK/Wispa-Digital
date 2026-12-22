"use client";

import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { caseSectionDefinitions, caseSectionHead } from "@/config/case-sections";
import { useAnyError } from "@/hooks/useAnyError";
import { textValue } from "@/lib/page-content";
import { cn } from "@/lib/utils";
import type { CaseSectionCardProps } from "@/types/admin";
import type { FieldMap } from "@/types/pages";

/** One chapter in the builder: a header to fold, move or remove it, and its fields drawn from the chapter type's spec. */
export function CaseSectionCard({ path, section, n, isFirst, isLast, defaultOpen, onChange, onMove, onRemove }: CaseSectionCardProps) {
  const definition = caseSectionDefinitions[section.type];
  const [open, setOpen] = useState(defaultOpen);
  const error = useAnyError(path);
  const bodyId = useId();
  const title = textValue(section.settings.title).replace(/\*/g, "").trim();

  // A save that comes back with errors in this chapter opens it, so the message is in view.
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error) setOpen(true);
  }

  const update = (key: string, value: unknown) => onChange({ ...section, settings: { ...section.settings, [key]: value } });
  const renderFields = (fields: FieldMap) =>
    Object.entries(fields).map(([key, spec]) => (
      <ContentFieldEditor key={key} path={`${path}.settings.${key}`} spec={spec} value={section.settings[key]} onChange={(value) => update(key, value)} />
    ));

  return (
    <div className={cn("rounded-card border bg-card", error ? "border-danger-500/40" : "border-ink-200")}>
      <div className="flex items-center gap-2 py-2 pr-2 pl-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left"
        >
          <span
            className={cn(
              "inline-grid h-6 min-w-9 shrink-0 place-items-center rounded-full px-2 text-[11px] font-semibold tracking-wide",
              n ? "bg-accent-50 text-accent-700" : "bg-ink-100 text-ink-500",
            )}
          >
            {n ?? "↳"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-medium text-ink-900">{title || (n ? "Untitled chapter" : "Continues the chapter above")}</span>
            <span className="block truncate text-xs text-ink-500">
              {definition.label}
              {error ? <span className="text-danger-600"> · Needs attention</span> : null}
            </span>
          </span>
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-ink-400 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <div className="flex shrink-0">
          <IconButton label="Move chapter up" disabled={isFirst} onClick={() => onMove(-1)}>
            <ArrowUp />
          </IconButton>
          <IconButton label="Move chapter down" disabled={isLast} onClick={() => onMove(1)}>
            <ArrowDown />
          </IconButton>
          <IconButton label="Remove chapter" onClick={onRemove}>
            <Trash2 />
          </IconButton>
        </div>
      </div>

      <div id={bodyId} hidden={!open} className="space-y-5 border-t border-ink-100 p-4">
        <div className="space-y-4 rounded-lg bg-ink-50/60 p-4">
          <p className="text-[11px] font-semibold tracking-wider text-ink-500 uppercase">Chapter head</p>
          {renderFields(caseSectionHead)}
        </div>
        {renderFields(definition.fields)}
      </div>
    </div>
  );
}
