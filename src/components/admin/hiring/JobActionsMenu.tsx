"use client";

import { ArrowDown, ArrowUp, Copy, ExternalLink, MoreHorizontal, Pencil, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { duplicateJobAction, moveJobAction, setJobStatusAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { CloseJobDialog } from "@/components/admin/hiring/CloseJobDialog";
import { DeleteJobDialog } from "@/components/admin/hiring/DeleteJobDialog";
import { jobChangeIcons } from "@/components/admin/hiring/job-change-icons";
import { JobMenuButton } from "@/components/admin/hiring/JobMenuButton";
import { jobStatusChanges } from "@/config/hiring";
import { usePopover } from "@/hooks/usePopover";
import { jobPath } from "@/lib/content-paths";
import { jobStatusChangesFor } from "@/lib/hiring";
import { applicantsHref, jobEditHref } from "@/lib/hiring-links";
import { cn } from "@/lib/utils";
import type { JobActionsMenuProps } from "@/types/hiring";

const itemClass =
  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-ink-700 transition-colors duration-150 hover:bg-paper hover:text-ink-950 focus-visible:bg-paper focus-visible:outline-none [&_svg]:size-4 [&_svg]:text-ink-500";

const CloseIcon = jobChangeIcons.close;

const divider = <li role="separator" className="mx-2 my-1 h-px bg-line" />;

/** Everything a job's row can do, grouped: open it, change its status, copy or move it, and delete it. */
export function JobActionsMenu({ job, access, last }: JobActionsMenuProps) {
  const { open, setOpen, root, button } = usePopover();
  const [dialog, setDialog] = useState<"close" | "delete" | null>(null);
  const menuId = useId();
  const done = () => setOpen(false);
  const changes = access.publish ? jobStatusChangesFor(job.status) : [];
  const ask = (which: "close" | "delete") => {
    setOpen(false);
    setDialog(which);
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`More actions for ${job.title}`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "grid size-9 place-items-center rounded-xl text-ink-500 ring-1 ring-line transition-colors duration-150 ring-inset hover:bg-ink-50 hover:text-ink-900",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400",
          open && "bg-ink-50 text-ink-900",
        )}
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>
      <ul
        id={menuId}
        role="menu"
        aria-label={`Actions for ${job.title}`}
        hidden={!open}
        className="absolute top-[calc(100%+8px)] right-0 z-30 w-60 origin-top-right animate-fade-in rounded-2xl border border-line bg-card/95 p-1.5 shadow-lift backdrop-blur-xl"
      >
        {access.edit ? (
          <li role="none">
            <Link role="menuitem" href={jobEditHref(job.id)} className={itemClass}>
              <Pencil strokeWidth={1.75} aria-hidden="true" /> Edit details
            </Link>
          </li>
        ) : null}
        <li role="none">
          <Link role="menuitem" href={applicantsHref({ job: job.id })} className={itemClass}>
            <Users strokeWidth={1.75} aria-hidden="true" /> View applicants
            <span className="ml-auto text-xs text-ink-400 tabular-nums">{job.applicationCount}</span>
          </Link>
        </li>
        {job.status === "open" ? (
          <li role="none">
            <a role="menuitem" href={jobPath(job.slug)} target="_blank" rel="noopener" className={itemClass}>
              <ExternalLink strokeWidth={1.75} aria-hidden="true" /> View on Careers
            </a>
          </li>
        ) : null}

        {changes.length ? divider : null}
        {changes.map((change) =>
          change === "close" ? (
            <li role="none" key={change}>
              <button type="button" role="menuitem" onClick={() => ask("close")} className={itemClass}>
                <CloseIcon strokeWidth={1.75} aria-hidden="true" /> Close job…
              </button>
            </li>
          ) : (
            <li role="none" key={change}>
              <JobMenuButton
                action={() => setJobStatusAction(job.id, change)}
                label={change === "reopen" && job.status === "paused" ? "Resume" : jobStatusChanges[change].label}
                icon={jobChangeIcons[change]}
                onDone={done}
              />
            </li>
          ),
        )}

        {access.create || access.edit ? divider : null}
        {access.create ? (
          <li role="none">
            <JobMenuButton action={() => duplicateJobAction(job.id)} label="Duplicate as draft" icon={Copy} onDone={done} />
          </li>
        ) : null}
        {access.edit ? (
          <>
            <li role="none">
              <JobMenuButton action={() => moveJobAction(job.id, job.position - 1)} label="Move up" icon={ArrowUp} disabled={job.position === 0} onDone={done} />
            </li>
            <li role="none">
              <JobMenuButton action={() => moveJobAction(job.id, job.position + 1)} label="Move down" icon={ArrowDown} disabled={last} onDone={done} />
            </li>
          </>
        ) : null}

        {access.delete ? (
          <>
            {divider}
            <li role="none">
              {job.applicationCount ? (
                <p className="flex items-start gap-3 px-3 py-2 text-xs leading-5 text-ink-500">
                  <Trash2 className="mt-0.5 size-4 shrink-0 text-ink-400" strokeWidth={1.75} aria-hidden="true" />
                  People applied to this job, so it can’t be deleted. Close it to keep their history.
                </p>
              ) : (
                <button type="button" role="menuitem" onClick={() => ask("delete")} className={cn(itemClass, "text-danger-700 hover:text-danger-700 [&_svg]:text-danger-600")}>
                  <Trash2 strokeWidth={1.75} aria-hidden="true" /> Delete…
                </button>
              )}
            </li>
          </>
        ) : null}
      </ul>

      <CloseJobDialog job={job} open={dialog === "close"} onClose={() => setDialog(null)} />
      <DeleteJobDialog job={job} open={dialog === "delete"} onClose={() => setDialog(null)} />
    </div>
  );
}
