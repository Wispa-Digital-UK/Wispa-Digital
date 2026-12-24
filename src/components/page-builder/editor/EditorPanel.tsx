import type { EditorPanelProps } from "@/types/editor";

/** The settings panel's frame: a fixed header and a scrolling body. */
export function EditorPanel({ title, description, actions, children }: EditorPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-ink-100 px-5 pt-4 pb-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold text-ink-950">{title}</h2>
            {description ? <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-0.5">{actions}</div> : null}
        </div>
      </header>
      <div className="relative min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
    </div>
  );
}
