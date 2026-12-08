"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useGSAP, batchReveal } from "@/lib/gsap";
import { contactOptions } from "@/lib/content";
import { Button } from "@/components/site/Button";
import { TextLink } from "@/components/site/TextLink";
import { cn } from "@/lib/utils";

const EMAIL = "hello@wispadigital.com";

const NEXT_STEPS = [
  "We read your note properly and come back with questions, not a template.",
  "A short call to understand the goal, the constraints and the timeline.",
  "A clear proposal: scope, team, programme and cost.",
];

const caption = "text-xs leading-none font-semibold tracking-[0.14em] text-muted uppercase";
const control =
  "w-full rounded-[14px] bg-canvas px-4.5 py-3.75 text-[16.5px] leading-[1.5] font-normal text-fg shadow-[inset_0_0_0_1px_var(--line-2)] transition-shadow duration-300 focus:shadow-[inset_0_0_0_2px_var(--accent)] focus:outline-none";

function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-2.5">
      <span className={caption}>{label}</span>
      {children}
    </label>
  );
}

function pill(on: boolean) {
  return cn(
    "h-10.5 cursor-pointer rounded-full px-4.5 text-[14.5px] leading-none font-medium [transition:background-color_0.35s_var(--ease-out-expo),color_0.35s,box-shadow_0.35s]",
    on
      ? "bg-accent text-accent-ink"
      : "text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)] hover:text-fg hover:shadow-[inset_0_0_0_1px_var(--fg)]",
  );
}

/** Project enquiry. There is no form backend yet, so sending opens the visitor's email app with everything filled in. */
export default function ContactForm() {
  const root = useRef<HTMLElement>(null);
  const [needs, setNeeds] = useState<string[]>([]);
  const [timing, setTiming] = useState("");
  const [sent, setSent] = useState(false);
  useGSAP(() => batchReveal(root.current!), { scope: root });

  const toggle = (n: string) => setNeeds((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = [
      `Name: ${f.get("name")}`,
      `Email: ${f.get("email")}`,
      `Company: ${f.get("company") || "-"}`,
      `Website: ${f.get("website") || "-"}`,
      `Looking for: ${needs.join(", ") || "-"}`,
      `Timing: ${timing || "-"}`,
      "",
      String(f.get("message") || ""),
    ].join("\n");
    const subject = `Project enquiry${f.get("company") ? ` — ${f.get("company")}` : ""}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section className="relative section-y" ref={root} aria-labelledby="cform-h">
      <div className="wrap grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] items-start gap-[clamp(28px,4vw,64px)] max-lg:grid-cols-1">
        <form
          className="grid gap-6.5 rounded-panel bg-surface p-[clamp(28px,3.4vw,52px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]"
          onSubmit={submit}
          data-reveal
        >
          <h2 className="font-display text-[clamp(30px,2.8vw,44px)] leading-[1.05] font-bold tracking-[-0.04em]" id="cform-h">
            Tell us about the project
          </h2>
          <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
            <Field label="Your name">
              <input className={control} name="name" required autoComplete="name" />
            </Field>
            <Field label="Email">
              <input className={control} name="email" type="email" required autoComplete="email" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
            <Field label="Company">
              <input className={control} name="company" autoComplete="organization" />
            </Field>
            <Field
              label={
                <>
                  Website <em className="tracking-normal not-italic normal-case">(optional)</em>
                </>
              }
            >
              <input className={control} name="website" inputMode="url" placeholder="yourcompany.com" autoComplete="url" />
            </Field>
          </div>
          <fieldset className="flex min-w-0 flex-wrap gap-2.5">
            <legend className={cn(caption, "mb-3 w-full")}>What do you need?</legend>
            {contactOptions.needs.map((n) => (
              <button key={n} type="button" className={pill(needs.includes(n))} aria-pressed={needs.includes(n)} onClick={() => toggle(n)}>
                {n}
              </button>
            ))}
          </fieldset>
          <fieldset className="flex min-w-0 flex-wrap gap-2.5" role="radiogroup">
            <legend className={cn(caption, "mb-3 w-full")}>When would you like to start?</legend>
            {contactOptions.timing.map((n) => (
              <button key={n} type="button" role="radio" className={pill(timing === n)} aria-checked={timing === n} onClick={() => setTiming(n)}>
                {n}
              </button>
            ))}
          </fieldset>
          <Field label="Tell us a little more">
            <textarea
              className={control}
              name="message"
              rows={5}
              placeholder="Where you are now, where you want to get to, and anything we should know."
            />
          </Field>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button type="submit" label="Send enquiry" />
            <p className="max-w-[26em] text-[14px] text-muted">
              {sent
                ? "Your email app should now be open with everything filled in. Hit send and we’ll take it from there."
                : "This opens your email app with everything filled in, ready to send."}
            </p>
          </div>
        </form>
        <aside className="sticky top-[120px] grid gap-7 rounded-panel p-[clamp(28px,3vw,44px)] theme-dark bg-canvas text-fg max-lg:static" data-reveal>
          <dl className="grid border-t border-line-2">
            <div className="border-b border-line-2 py-4">
              <dt className="mb-2 text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase">New business</dt>
              <dd className="text-[16px]">
                <TextLink href={`mailto:${EMAIL}`} label={EMAIL} arrow={false} roll={false} />
              </dd>
            </div>
            <div className="border-b border-line-2 py-4">
              <dt className="mb-2 text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase">Base</dt>
              <dd className="text-[16px]">Islamabad, working worldwide</dd>
            </div>
          </dl>
          <h3 className="font-display text-[26px] leading-[1.1] font-bold tracking-[-0.03em]">What happens next</h3>
          <ol className="grid gap-4.5">
            {NEXT_STEPS.map((step, i) => (
              <li key={step} className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 text-[15px] text-fg-2">
                <span className="text-[12.5px] leading-[1.6] font-semibold text-accent">0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </section>
  );
}
