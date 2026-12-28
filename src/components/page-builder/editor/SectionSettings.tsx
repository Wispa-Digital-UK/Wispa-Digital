"use client";

import { ArrowDown, ArrowUp, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { ContentFieldEditor } from "@/components/forms/ContentFieldEditor";
import type { SectionSettingsProps } from "@/types/editor";
import type { SectionTone } from "@/types/page-builder";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorPanel } from "./EditorPanel";
import { SegmentedControl } from "./SegmentedControl";
import { SettingSwitch } from "./SettingSwitch";

const TONES = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const satisfies ReadonlyArray<{ value: SectionTone; label: string }>;

/** Right panel for one section: visibility, tone, order, and every field of its content. */
export function SectionSettings(props: SectionSettingsProps) {
  const { section, definition, isFirst, isLast, tone, onChange, onTone, onToggleHidden, onMove, onRemove, onRestore } = props;
  const [confirm, setConfirm] = useState<"remove" | "restore" | null>(null);

  return (
    <EditorPanel
      title={definition.label}
      description={definition.description}
      actions={
        <>
          {onMove ? (
            <>
              <IconButton label="Move section up" disabled={isFirst} onClick={() => onMove(-1)}>
                <ArrowUp />
              </IconButton>
              <IconButton label="Move section down" disabled={isLast} onClick={() => onMove(1)}>
                <ArrowDown />
              </IconButton>
            </>
          ) : null}
          {onRestore ? (
            <IconButton label="Restore default content" onClick={() => setConfirm("restore")}>
              <RotateCcw />
            </IconButton>
          ) : null}
          {onRemove ? (
            <IconButton label="Remove section" onClick={() => setConfirm("remove")} className="hover:bg-danger-50 hover:text-danger-600">
              <Trash2 />
            </IconButton>
          ) : null}
        </>
      }
    >
      {onToggleHidden || onTone ? (
        <div className="mb-6 divide-y divide-ink-100 rounded-xl border border-ink-200 bg-ink-50/60">
          {onToggleHidden ? (
            <SettingSwitch label="Show on page" description="Hidden sections keep their content." checked={!section.hidden} onChange={onToggleHidden} />
          ) : null}
          {onTone && tone ? (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <span>
                <span className="block text-[13px] font-medium text-ink-900">Background</span>
                <span className="block text-xs text-ink-500">Light sections next to each other share one band.</span>
              </span>
              <SegmentedControl label="Background" value={tone} options={TONES} onChange={onTone} />
            </div>
          ) : null}
        </div>
      ) : null}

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
        onConfirm={() => onRemove?.()}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "restore"}
        title="Restore default content?"
        body="Every field in this section goes back to the site's original copy. You can undo until you save."
        confirmLabel="Restore defaults"
        onConfirm={() => onRestore?.()}
        onClose={() => setConfirm(null)}
      />
    </EditorPanel>
  );
}
