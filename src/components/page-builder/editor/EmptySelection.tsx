import { MousePointerClick } from "lucide-react";

/** Settings panel before anything is selected. */
export function EmptySelection() {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <span className="mx-auto grid size-11 place-items-center rounded-xl border border-ink-200 bg-ink-50 text-ink-400">
          <MousePointerClick className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-4 text-sm font-medium text-ink-900">Select a section</p>
        <p className="mx-auto mt-1 max-w-56 text-[13px] text-ink-500">Click a section in the list or in the preview to edit its content.</p>
      </div>
    </div>
  );
}
