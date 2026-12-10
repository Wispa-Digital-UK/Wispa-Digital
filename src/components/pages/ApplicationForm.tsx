"use client";

import { useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { submitApplicationAction } from "@/app/(website)/careers/apply/actions";
import { Button } from "@/components/site/Button";
import { GENERAL_APPLICATION } from "@/config/options";
import { CONTACT_EMAIL } from "@/lib/contact";
import { cvProblem, uploadCv } from "@/lib/cv-upload";
import { cn } from "@/lib/utils";
import type { ApplicationFormProps } from "@/types/sections";
import ContactField from "./ContactField";
import { caption, control } from "./contactFormClasses";

const noSubscribe = () => () => {};
/** ?job=<slug> from a link on the Careers page picks that role. */
const jobFromUrl = () => new URLSearchParams(window.location.search).get("job");

const roleCard =
  "relative grid cursor-pointer gap-1.5 rounded-[18px] p-5 shadow-[inset_0_0_0_1px_var(--line-2)] transition-shadow duration-300 hover:shadow-[inset_0_0_0_1px_var(--fg)] has-checked:shadow-[inset_0_0_0_2px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

/** The job application: pick a role (or apply generally), tell us about yourself, attach a CV. */
export default function ApplicationForm({ roles }: ApplicationFormProps) {
  const fromUrl = useSyncExternalStore(noSubscribe, jobFromUrl, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, startSending] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const jobId = picked ?? roles.find((role) => role.slug === fromUrl)?.id ?? "";

  const pickFile = (next: File | null) => {
    setFile(next);
    setError(next ? (cvProblem(next) ?? "") : "");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!file) {
      setError("Attach your CV to apply.");
      fileInput.current?.focus();
      return;
    }
    const problem = cvProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    const fields = Object.fromEntries(new FormData(form));
    setError("");
    startSending(async () => {
      try {
        setStatus("Uploading your CV…");
        const cvPath = await uploadCv(file);
        setStatus("Sending your application…");
        const result = await submitApplicationAction({ ...fields, jobId, cvPath, cvFilename: file.name, cv: undefined });
        if (!result.ok) {
          setError(result.message);
          return;
        }
        form.reset();
        setFile(null);
        setSent(true);
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Something went wrong. Please try again.");
      } finally {
        setStatus("");
      }
    });
  };

  if (sent) {
    return (
      <div className="grid gap-4 rounded-panel bg-surface p-[clamp(28px,3.4vw,52px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]" role="status">
        <p className={caption}>Application sent</p>
        <h2 className="font-display text-[clamp(30px,2.8vw,44px)] leading-[1.05] font-bold tracking-[-0.04em]">Thank you. We&rsquo;ve got it.</h2>
        <p className="max-w-[34em] text-fg-2">
          Our team reads every application. If there&rsquo;s a fit, we&rsquo;ll be in touch within two weeks to arrange a first conversation.
        </p>
      </div>
    );
  }

  return (
    <form
      id="apply"
      className="grid gap-7 rounded-panel bg-surface p-[clamp(28px,3.4vw,52px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]"
      onSubmit={submit}
      aria-labelledby="apply-form-h"
    >
      <h2 className="font-display text-[clamp(30px,2.8vw,44px)] leading-[1.05] font-bold tracking-[-0.04em]" id="apply-form-h">
        Apply to Wispa
      </h2>

      <fieldset className="grid min-w-0 gap-3">
        <legend className={cn(caption, "mb-3")}>The role</legend>
        {roles.map((role) => (
          <label key={role.id} className={roleCard}>
            <input type="radio" name="role" value={role.id} checked={jobId === role.id} onChange={() => setPicked(role.id)} className="sr-only" />
            <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="font-display text-[19px] font-bold tracking-[-0.02em]">{role.title}</span>
              <span className="text-[13.5px] text-muted">{role.meta}</span>
            </span>
            <span className="text-[15px] text-fg-2">{role.summary}</span>
            {role.requirements.length ? (
              <details className="group mt-1.5">
                <summary className="w-fit cursor-pointer list-none text-[13.5px] font-medium text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">What you&rsquo;ll need</span>
                  <span className="hidden group-open:inline">Hide requirements</span>
                </summary>
                <ul className="mt-3 grid gap-2 text-[14.5px] text-fg-2">
                  {role.requirements.map((item) => (
                    <li key={item} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">
                      <span className="mt-[0.55em] size-1.5 rounded-full bg-accent" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </label>
        ))}
        <label className={roleCard}>
          <input type="radio" name="role" value="" checked={jobId === ""} onChange={() => setPicked("")} className="sr-only" />
          <span className="font-display text-[19px] font-bold tracking-[-0.02em]">{GENERAL_APPLICATION}</span>
          <span className="text-[15px] text-fg-2">
            {roles.length ? "Don’t see your role? Tell us what you do best." : "No roles are open right now, but we always want to hear from great people."}
          </span>
        </label>
      </fieldset>

      <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
        <ContactField label="Your name">
          <input className={control} name="name" required maxLength={120} autoComplete="name" />
        </ContactField>
        <ContactField label="Email">
          <input className={control} name="email" type="email" required maxLength={200} autoComplete="email" />
        </ContactField>
      </div>
      <div className="grid grid-cols-2 gap-5.5 max-xs:grid-cols-1">
        <ContactField label="Phone (optional)">
          <input className={control} name="phone" type="tel" maxLength={40} autoComplete="tel" />
        </ContactField>
        <ContactField label="Portfolio, LinkedIn or GitHub (optional)">
          <input className={control} name="portfolioUrl" inputMode="url" maxLength={300} placeholder="yoursite.com" autoComplete="url" />
        </ContactField>
      </div>

      <div className="grid gap-2.5">
        <span className={caption} id="cv-label">
          CV
        </span>
        <label
          className={cn(
            "grid cursor-pointer place-items-center gap-1.5 rounded-[18px] border border-dashed border-line-2 bg-canvas px-6 py-8 text-center transition-colors duration-300 hover:border-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
            file && !cvProblem(file) && "border-solid border-accent",
          )}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            pickFile(event.dataTransfer.files[0] ?? null);
          }}
        >
          <input
            ref={fileInput}
            type="file"
            name="cv"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            aria-labelledby="cv-label"
            aria-describedby="cv-hint"
            onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
          />
          <span className="font-medium text-fg">{file ? file.name : "Drop your CV here, or choose a file"}</span>
          <span className="text-[13.5px] text-muted" id="cv-hint">
            {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · choose another to replace it` : "PDF or Word, up to 5 MB"}
          </span>
        </label>
      </div>

      <ContactField label="Why Wispa? (optional)">
        <textarea className={control} name="coverLetter" rows={5} maxLength={5000} placeholder="A few lines on you, what you’ve made, and what you want to do next." />
      </ContactField>

      {/* Honeypot: hidden from people and screen readers; bots that fill it in are ignored. */}
      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <input name="confirm_email" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Button type="submit" label={sending ? "Sending…" : "Send application"} disabled={sending} aria-busy={sending} />
        <p className="max-w-[28em] text-[14px] text-muted" role="status">
          {error ? (
            <span className="text-fg">
              {error} You can also email{" "}
              <a className="underline underline-offset-3" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
              .
            </span>
          ) : (
            status || "Your details are only seen by our hiring team."
          )}
        </p>
      </div>
    </form>
  );
}
