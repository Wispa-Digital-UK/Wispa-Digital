"use client";

import { ArrowDown, ArrowUp, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import { Switch } from "@/components/ui/Switch";
import { sectionDefinition } from "@/lib/page-builder";
import type { SectionSettingsProps } from "@/types/editor";
import type { SectionTone } from "@/types/page-builder";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorPanel } from "./EditorPanel";
import { SegmentedControl } from "./SegmentedControl";

const TONES = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const satisfies ReadonlyArray<{ value: SectionTone; label: string }>;

/** Right panel for one section: visibility, tone, order, and every field of its content. */
export function SectionSettings({ section, index, count, onChange, onTone, onToggleHidden, onMove, onRemove, onRestore }: SectionSettingsProps) {
  const definition = sectionDefinition(section.type);
  const [confirm, setConfirm] = useState<"remove" | "restore" | null>(null);

  return (
    <EditorPanel
      title={definition.label}
      description={definition.description}
      actions={
        <>
          <IconButton label="Move section up" disabled={index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp />
          </IconButton>
          <IconButton label="Move section down" disabled={index === count - 1} onClick={() => onMove(index + 1)}>
            <ArrowDown />
          </IconButton>
          <IconButton label="Restore default content" onClick={() => setConfirm("restore")}>
            <RotateCcw />
          </IconButton>
          <IconButton label="Remove section" onClick={() => setConfirm("remove")} className="hover:bg-danger-50 hover:text-danger-600">
            <Trash2 />
          </IconButton>
        </>
      }
    >
      <div className="mb-6 divide-y divide-ink-100 rounded-xl border border-ink-200 bg-ink-50/60">
        <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
          <span>
            <span className="block text-[13px] font-medium text-ink-900">Show on page</span>
            <span className="block text-xs text-ink-500">Hidden sections keep their content.</span>
          </span>
          <Switch checked={!section.hidden} onChange={onToggleHidden} />
        </label>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span>
            <span className="block text-[13px] font-medium text-ink-900">Background</span>
            <span className="block text-xs text-ink-500">Light sections next to each other share one band.</span>
          </span>
          <SegmentedControl label="Background" value={section.tone} options={TONES} onChange={onTone} />
        </div>
      </div>

      <div className="space-y-5">
        {Object.entries(definition.fields).map(([key, spec]) => (
          <ContentFieldEditor
            key={key}
            path={`${section.id}.${key}`}
            spec={spec}
            value={section.settings[key]}
            onChange={(value) => onChange(key, value)}
          />
        ))}
        {!Object.keys(definition.fields).length ? <p className="text-[13px] text-ink-500">This section has no editable content.</p> : null}
      </div>

      <ConfirmDialog
        open={confirm === "remove"}
        title={`Remove ${definition.label}?`}
        body="The section and its content leave the page. You can add it back from “Add section”, or undo until you save."
        confirmLabel="Remove section"
        danger
        onConfirm={onRemove}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "restore"}
        title="Restore default content?"
        body="Every field in this section goes back to the site's original copy. You can undo until you save."
        confirmLabel="Restore defaults"
        onConfirm={onRestore}
        onClose={() => setConfirm(null)}
      />
    </EditorPanel>
  );
}
