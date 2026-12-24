import { templatePlaceholders } from "@/config/hr-email-templates";
import type { TemplatePlaceholder } from "@/types/hiring";

/** The placeholders every email can use, and what each becomes. A line whose placeholders are all empty is left out. */
export function PlaceholderGuide() {
  return (
    <aside className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-line" aria-label="Placeholders">
      <h3 className="text-sm font-semibold text-ink-950">Placeholders</h3>
      <p className="mt-1 text-[13px] text-ink-500">Type them with double braces. A line whose placeholders are all empty is left out, e.g. the link line for an in-person interview.</p>
      <dl className="mt-4 grid gap-2 text-[13px]">
        {(Object.keys(templatePlaceholders) as TemplatePlaceholder[]).map((key) => (
          <div key={key} className="grid gap-0.5">
            <dt>
              <code className="rounded bg-ink-950/[0.05] px-1.5 py-0.5 font-mono text-xs text-ink-900">{`{{${key}}}`}</code>
            </dt>
            <dd className="text-ink-600">{templatePlaceholders[key]}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
