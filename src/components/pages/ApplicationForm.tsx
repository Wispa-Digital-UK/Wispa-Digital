"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { submitApplicationAction } from "@/app/(website)/careers/apply/actions";
import { Check } from "@/components/icons";
import { Button } from "@/components/site/Button";
import { GENERAL_APPLICATION } from "@/config/options";
import { readAnswers } from "@/lib/application-answers";
import { CONTACT_EMAIL } from "@/lib/contact";
import { candidatePrivacyPath } from "@/lib/content-paths";
import { cvProblem, uploadCv } from "@/lib/cv-upload";
import { cn } from "@/lib/utils";
import type { ApplicationFormProps } from "@/types/sections";
import ApplicationQuestions from "./ApplicationQuestions";
import ContactField from "./ContactField";
import { caption, control } from "./contactFormClasses";

const noSubscribe = () => () => {};
/** ?job=<slug> from an older link to the apply page picks that role. */
const jobFromUrl = () => new URLSearchParams(window.location.search).get("job");

const roleCard =
  "relative grid cursor-pointer gap-1.5 rounded-[18px] p-5 shadow-[inset_0_0_0_1px_var(--line-2)] transition-shadow duration-300 hover:shadow-[inset_0_0_0_1px_var(--fg)] has-checked:shadow-[inset_0_0_0_2px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

const panel = "rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]";

const requiredMark = (
  <span className="ml-1 text-accent" aria-hidden="true">
    *
  </span>
);

/**
 * The job application: tell us about yourself and attach a CV. On the apply page the visitor picks a role (or applies
 * generally); on a job's own page the role is set and the picker is left out.
 */
export default function ApplicationForm({ roles = [], job, compact = false }: ApplicationFormProps) {
  const fromUrl = useSyncExternalStore(noSubscribe, jobFromUrl, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, startSending] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const padding = compact ? "p-[clamp(24px,2.2vw,32px)]" : "p-[clamp(28px,3.4vw,52px)]";
  const heading = cn(
    "font-display font-bold text-balance",
    compact ? "text-[clamp(24px,1.9vw,30px)] leading-[1.1] tracking-[-0.03em]" : "text-[clamp(30px,2.8vw,44px)] leading-[1.05] tracking-[-0.04em]",
  );
  const pair = cn("grid grid-cols-2 max-xs:grid-cols-1", compact ? "gap-4" : "gap-5.5");

  const jobId = job ? job.id : (picked ?? roles.find((role) => role.slug === fromUrl)?.id ?? "");
  const role = job ?? roles.find((item) => item.id === jobId);
  const questions = role?.questions ?? [];
  const fileOk = file && !cvProblem(file);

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
    const formData = new FormData(form);
    const fields = Object.fromEntries(formData);
    const answers = readAnswers(questions, formData);
    setError("");
    startSending(async () => {
      try {
        setStatus("Uploading your CV…");
        const cvPath = await uploadCv(file);
        setStatus("Sending your application…");
        const result = await submitApplicationAction({ ...fields, answers, screeningNotice: Boolean(role?.screened), cvPath, cvFilename: file.name, cv: undefined });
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
      <div className={cn(panel, padding, "grid justify-items-start gap-4")} role="status">
        <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-ink [&_svg]:size-6" aria-hidden="true">
          <Check />
        </span>
        <p className={cn(caption, "mt-2")}>Application sent</p>
        <h2 className={heading}>
          {job ? `Thank you! Your application for ${job.title} has been received.` : "Thank you. We’ve got it."}
        </h2>
        <p className="max-w-[34em] text-fg-2">
          Our team reads every application. If there&rsquo;s a fit, we&rsquo;ll be in touch within two weeks to arrange a first conversation.
        </p>
      </div>
    );
  }

  return (
    <form className={cn(panel, padding, "grid", compact ? "gap-5.5" : "gap-7")} onSubmit={submit} aria-labelledby="apply-form-h">
      <div className="grid gap-3">
        <h2 className={heading} id="apply-form-h">
          {compact ? "Apply for this role" : job ? `Apply for ${job.title}` : "Apply to Wispa"}
        </h2>
        <p className="text-[14.5px] text-muted">
          Fields marked <span className="text-accent">*</span> are required.
        </p>
      </div>

      <input type="hidden" name="jobId" value={jobId} />

      {job ? null : (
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
      )}

      <div className={pair}>
        <ContactField label={<>Full name{requiredMark}</>}>
          <input className={control} name="name" required maxLength={120} autoComplete="name" />
        </ContactField>
        <ContactField label={<>Email{requiredMark}</>}>
          <input className={control} name="email" type="email" required maxLength={200} autoComplete="email" />
        </ContactField>
      </div>
      <div className={pair}>
        <ContactField label="Phone / WhatsApp">
          <input className={control} name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="With country code, e.g. +44 7700 900123" />
        </ContactField>
        <ContactField label={compact ? "Portfolio" : "Portfolio or LinkedIn URL"}>
          <input className={control} name="portfolioUrl" inputMode="url" maxLength={300} placeholder={compact ? "LinkedIn or site" : "yoursite.com"} autoComplete="url" />
        </ContactField>
      </div>

      <div className="grid gap-2.5">
        <span className={caption} id="cv-label">
          CV{requiredMark}
        </span>
        <label
          className={cn(
            "grid cursor-pointer place-items-center gap-1.5 rounded-[18px] border border-dashed border-line-2 bg-canvas px-6 text-center transition-colors duration-300 hover:border-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
            compact ? "py-5" : "py-8",
            fileOk && "border-solid border-accent",
            file && !fileOk && "border-solid border-[#f87171]",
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
            aria-invalid={file && !fileOk ? true : undefined}
            onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
          />
          {fileOk ? (
            <span className="mb-1 grid size-9 place-items-center rounded-full bg-accent text-accent-ink [&_svg]:size-4" aria-hidden="true">
              <Check />
            </span>
          ) : null}
          <span className="font-medium text-fg">{file ? file.name : "Drop your CV here, or choose a file"}</span>
          <span className="text-[13.5px] text-muted" id="cv-hint">
            {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · choose another to replace it` : "PDF or Word, up to 5 MB"}
          </span>
        </label>
      </div>

      {questions.length ? <ApplicationQuestions key={jobId} questions={questions} compact={compact} /> : null}

      <ContactField label="Cover letter">
        <textarea className={control} name="coverLetter" rows={compact ? 3 : 5} maxLength={5000} placeholder="A few lines on you, what you’ve made, and what you want to do next." />
      </ContactField>

      {/* Honeypot: hidden from people and screen readers; bots that fill it in are ignored. */}
      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <input name="confirm_email" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5">
        {error ? (
          <p className="rounded-[14px] bg-[#f87171]/10 px-4.5 py-3.5 text-[15px] text-fg shadow-[inset_0_0_0_1px_rgb(248_113_113/0.45)]" role="alert">
            {error} You can also email{" "}
            <a className="underline underline-offset-3" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        ) : null}
        {role?.screened ? (
          <p className="rounded-[14px] bg-canvas px-4.5 py-3.5 text-[14px] leading-[1.55] text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)]">
            For this role, software may compare your CV and answers with what the job needs. It never rejects anyone: a person makes every decision. You can{" "}
            <Link href={candidatePrivacyPath} target="_blank" className="underline underline-offset-3 hover:text-fg">
              ask us to review your application without it
            </Link>
            .
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button
            type="submit"
            label={sending ? "Sending…" : "Send application"}
            disabled={sending}
            aria-busy={sending}
            className={compact ? "w-full justify-between" : undefined}
            magnetic={!compact}
          />
          <p className="max-w-[28em] text-[14px] text-muted" role="status">
            {status || (
              <>
                We only use your details for hiring. See our{" "}
                <Link href={candidatePrivacyPath} target="_blank" className="underline underline-offset-3 hover:text-fg">
                  candidate privacy notice
                </Link>
                .
              </>
            )}
          </p>
        </div>
      </div>
    </form>
  );
}
