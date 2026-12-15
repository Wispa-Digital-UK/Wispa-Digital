import { hiringSteps } from "@/config/careers";
import { jobHeading } from "./jobClasses";

/** Under a job's lists: what happens after someone applies, as four numbered cards. */
export function JobNextSteps() {
  return (
    <section aria-labelledby="next-steps-h" data-reveal>
      <h2 id="next-steps-h" className={jobHeading}>
        What happens next
      </h2>
      <ol className="mt-6 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        {hiringSteps.map((step, i) => (
          <li key={step} className="grid content-start gap-3 rounded-[20px] bg-surface p-5.5 text-[15.5px] leading-[1.55] text-fg-2 shadow-[inset_0_0_0_1px_var(--line)]">
            <span className="text-[12.5px] leading-none font-semibold tracking-[0.08em] text-accent">{String(i + 1).padStart(2, "0")}</span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}
