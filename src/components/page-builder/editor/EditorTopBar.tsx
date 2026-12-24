"use client";

import { Check, ExternalLink, LoaderCircle, Monitor, Redo2, Smartphone, Tablet, Undo2, X } from "lucide-react";
import { IconButton } from "@/components/admin/IconButton";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import type { EditorDevice, EditorTopBarProps } from "@/types/editor";

const DEVICES: Array<{ value: EditorDevice; label: string; Icon: typeof Monitor }> = [
  { value: "desktop", label: "Desktop", Icon: Monitor },
  { value: "tablet", label: "Tablet", Icon: Tablet },
  { value: "mobile", label: "Mobile", Icon: Smartphone },
];

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Exit, page switcher, device preview, undo/redo, save status and Save. */
export function EditorTopBar({ href, links, exitHref, liveHref, device, onDevice, dirty, saveState, onSave, history, onNavigate }: EditorTopBarProps) {
  const mod = isMac() ? "⌘" : "Ctrl+";
  const status =
    saveState === "saving" ? "Saving…" : dirty ? "Unsaved changes" : !liveHref ? "Draft saved" : saveState === "saved" ? "Saved and live" : "All changes are live";

  return (
    <header className="relative z-30 grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-ink-200 bg-card px-3">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton label="Exit editor" onClick={() => onNavigate(exitHref)} className="size-9 [&_svg]:size-[18px]">
          <X />
        </IconButton>
        <span className="h-6 w-px bg-ink-200" aria-hidden="true" />
        <label className="sr-only" htmlFor="editor-page">
          Page
        </label>
        <Select
          id="editor-page"
          value={href}
          onChange={(event) => onNavigate(event.target.value)}
          className="w-48 [&_select]:h-9 [&_select]:border-transparent [&_select]:bg-ink-50 [&_select]:font-medium [&_select]:shadow-none hover:[&_select]:bg-ink-100"
        >
          {links.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.links.map((link) => (
                <option key={link.href} value={link.href}>
                  {link.title}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        {liveHref ? (
          <a
            href={liveHref}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-500 hover:bg-ink-50 hover:text-ink-900 xl:inline-flex"
          >
            View live <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        ) : null}
      </div>

      <div role="radiogroup" aria-label="Preview size" className="hidden items-center rounded-lg bg-ink-100 p-0.5 lg:flex">
        {DEVICES.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={device === value}
            aria-label={label}
            title={label}
            onClick={() => onDevice(value)}
            className={cn(
              "grid h-8 w-10 place-items-center rounded-md transition-all duration-150",
              device === value ? "bg-card text-ink-950 shadow-sm" : "text-ink-500 hover:text-ink-900",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <IconButton label={`Undo (${mod}Z)`} disabled={!history.canUndo} onClick={history.undo} className="size-9">
          <Undo2 />
        </IconButton>
        <IconButton label={`Redo (${mod}Shift+Z)`} disabled={!history.canRedo} onClick={history.redo} className="size-9">
          <Redo2 />
        </IconButton>
        <span className="mx-2 hidden items-center gap-1.5 text-xs text-ink-500 md:inline-flex" role="status" aria-live="polite">
          {saveState === "saving" ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : dirty ? (
            <span className="size-1.5 rounded-full bg-warning-600" aria-hidden="true" />
          ) : (
            <Check className="size-3.5 text-success-600" aria-hidden="true" />
          )}
          {status}
        </span>
        <Button size="sm" onClick={onSave} disabled={!dirty || saveState === "saving"} title={`Save (${mod}S)`} className="min-w-20">
          {saveState === "saving" ? "Saving…" : "Save"}
        </Button>
      </div>
    </header>
  );
}
