import { suggestForJobAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { BetterJobNoticeProps } from "@/types/second-check";

/** A live job this CV is closer to, and putting the person forward for it. */
export function BetterJobNotice({ applicationId, name, job, canSuggest }: BetterJobNoticeProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-950/[0.03] px-3.5 py-3 ring-1 ring-ink-950/[0.08] ring-inset">
      <p className="text-[13px] leading-5 text-ink-700">
        May fit better: <span className="font-semibold text-ink-950">{job.title}</span>
      </p>
      {canSuggest ? (
        <ActionButton
          action={suggestForJobAction.bind(null, applicationId, job.id)}
          confirm={{
            title: `Suggest ${name} for ${job.title}?`,
            body: "This makes a new application in New for that job, with the same CV. This one stays as it is. Nothing is emailed, so let them know yourself.",
            confirmLabel: "Suggest them",
            tone: "primary",
          }}
        >
          Suggest for this job
        </ActionButton>
      ) : null}
    </div>
  );
}
