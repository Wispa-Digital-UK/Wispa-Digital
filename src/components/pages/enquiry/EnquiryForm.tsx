"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/site/Button";
import { TextLink } from "@/components/site/TextLink";
import { CONTACT_EMAIL } from "@/lib/contact";
import { uploadAttachment } from "@/lib/enquiry-upload";
import { cn } from "@/lib/utils";
import type { EnquiryFormProps } from "@/types/sections";
import ContactField from "../ContactField";
import { caption, control, pill } from "../contactFormClasses";
import AttachmentPicker from "./AttachmentPicker";
import ChoicePills from "./ChoicePills";

/**
 * The project enquiry form and its side panel, as on the contact page. Attachments upload straight
 * to private storage first; then `send` saves the enquiry to the admin inbox.
 */
export default function EnquiryForm({ content, titleId, send, intro, budget, onSent }: EnquiryFormProps) {
  const [needs, setNeeds] = useState<string[]>([]);
  const [timing, setTiming] = useState("");
  const [budgetValue, setBudgetValue] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, startSending] = useTransition();

  const toggle = (n: string) => setNeeds((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = { ...Object.fromEntries(new FormData(form)), needs, timing, budget: budgetValue };
    setError("");
    startSending(async () => {
      try {
        setUploading(files.length > 0);
        const attachments = await Promise.all(files.map(uploadAttachment));
        setUploading(false);
        const result = await send({ ...fields, attachments });
        if (!result.ok) {
          setError(result.message);
          return;
        }
      } catch (problem) {
        setUploading(false);
        setError(problem instanceof Error ? problem.message : "Something went wrong.");
        return;
      }
      form.reset();
      setNeeds([]);
      setTiming("");
      setBudgetValue("");
      setFiles([]);
      setSent(true);
      onSent?.();
    });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] items-start gap-[clamp(28px,4vw,64px)] max-lg:grid-cols-1">
      <form
        className="grid gap-6.5 rounded-panel bg-surface p-[clamp(28px,3.4vw,52px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]"
        onSubmit={submit}
        data-reveal
      >
        <h2 className="font-display text-[clamp(30px,2.8vw,44px)] leading-[1.05] font-bold tracking-[-0.04em]" id={titleId}>
          {content.title}
        </h2>
        {intro}
        <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
          <ContactField label={content.nameLabel}>
            <input className={control} name="name" required autoComplete="name" />
          </ContactField>
          <ContactField label={content.emailLabel}>
            <input className={control} name="email" type="email" required autoComplete="email" />
          </ContactField>
        </div>
        <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
          <ContactField label={content.companyLabel}>
            <input className={control} name="company" autoComplete="organization" />
          </ContactField>
          <ContactField
            label={
              <>
                {content.websiteLabel}
                {content.websiteHint ? (
                  <>
                    {" "}
                    <em className="tracking-normal not-italic normal-case">{content.websiteHint}</em>
                  </>
                ) : null}
              </>
            }
          >
            <input className={control} name="website" inputMode="url" placeholder={content.websitePlaceholder || undefined} autoComplete="url" />
          </ContactField>
        </div>
        <fieldset className="flex min-w-0 flex-wrap gap-2.5">
          <legend className={cn(caption, "mb-3 w-full")}>{content.needsLabel}</legend>
          {content.needs.map(({ label: n }) => (
            <button key={n} type="button" className={pill(needs.includes(n))} aria-pressed={needs.includes(n)} onClick={() => toggle(n)}>
              {n}
            </button>
          ))}
        </fieldset>
        {budget ? <ChoicePills label={budget.label} options={budget.options} value={budgetValue} onChange={setBudgetValue} /> : null}
        <ChoicePills label={content.timingLabel} options={content.timing} value={timing} onChange={setTiming} />
        <ContactField label={content.messageLabel}>
          <textarea className={control} name="message" rows={5} placeholder={content.messagePlaceholder || undefined} />
        </ContactField>
        <AttachmentPicker label={content.attachLabel} hint={content.attachHint} files={files} onChange={setFiles} onProblem={setError} />
        {/* Honeypot: hidden from people and screen readers; bots that fill it in are ignored. */}
        <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
          <input name="confirm_email" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button
            type="submit"
            label={uploading ? "Uploading files…" : sending ? "Sending…" : content.submitLabel}
            disabled={sending}
            aria-busy={sending}
          />
          <p className="max-w-[26em] text-[14px] text-muted" role="status">
            {error ? (
              <span className="text-fg">
                {error} You can also email{" "}
                <a className="underline underline-offset-3" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
                .
              </span>
            ) : sent ? (
              content.sentNote
            ) : (
              content.note
            )}
          </p>
        </div>
      </form>
      <aside className="sticky top-[120px] grid gap-7 rounded-panel p-[clamp(28px,3vw,44px)] theme-dark bg-canvas text-fg max-lg:static" data-reveal>
        <dl className="grid border-t border-line-2">
          <div className="border-b border-line-2 py-4">
            <dt className="mb-2 text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase">{content.contactLabel}</dt>
            <dd className="text-[16px]">
              <TextLink href={`mailto:${content.contactEmail}`} label={content.contactEmail} arrow={false} roll={false} />
            </dd>
          </div>
          {content.baseLabel && content.base ? (
            <div className="border-b border-line-2 py-4">
              <dt className="mb-2 text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase">{content.baseLabel}</dt>
              <dd className="text-[16px]">{content.base}</dd>
            </div>
          ) : null}
        </dl>
        <h3 className="font-display text-[26px] leading-[1.1] font-bold tracking-[-0.03em]">{content.nextTitle}</h3>
        <ol className="grid gap-4.5">
          {content.nextSteps.map((step, i) => (
            <li key={i} className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 text-[15px] text-fg-2">
              <span className="text-[12.5px] leading-[1.6] font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
              {step.text}
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
