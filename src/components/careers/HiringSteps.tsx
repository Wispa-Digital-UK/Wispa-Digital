import { hiringSteps } from "@/config/careers";

/** Beside the application form: what happens after someone applies. */
export function HiringSteps() {
  return (
    <aside className="sticky top-[120px] grid gap-7 rounded-panel p-[clamp(28px,3vw,44px)] theme-dark bg-canvas text-fg max-lg:static">
      <h2 className="font-display text-[26px] leading-[1.1] font-bold tracking-[-0.03em]">What happens next</h2>
      <ol className="grid gap-4.5">
        {hiringSteps.map((step, i) => (
          <li key={step} className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 text-[15px] text-fg-2">
            <span className="text-[12.5px] leading-[1.6] font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
            {step}
          </li>
        ))}
      </ol>
    </aside>
  );
}
