import { BriefcaseBusiness } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApplicantsTable } from "@/components/admin/ats/ApplicantsTable";
import { ApplicantWorkspace } from "@/components/admin/ats/ApplicantWorkspace";
import { AtsBoard } from "@/components/admin/ats/AtsBoard";
import { AtsTabs } from "@/components/admin/ats/AtsTabs";
import { JobFilter } from "@/components/admin/ats/JobFilter";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { atsStages } from "@/config/ats";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref } from "@/lib/url";
import { firstParam, formatShortDate, parsePage } from "@/lib/utils";
import { applicationStatusSchema } from "@/lib/validations/inbox";
import { idSchema } from "@/lib/validations/common";
import {
  countApplicationsByStatus,
  listApplicationBoard,
  listApplications,
  listJobOptions,
} from "@/services/careers";
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from "@/types/models/inbox";

export const metadata: Metadata = { title: "Applicants" };

const validId = (value: string | undefined) => (value && idSchema.safeParse(value).success ? value : undefined);

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  const actor = await requirePermission("careers:manage");
  const params = await searchParams;
  const parsedStatus = applicationStatusSchema.safeParse(firstParam(params.status));
  const status = parsedStatus.success ? parsedStatus.data : undefined;
  const jobId = validId(firstParam(params.job));
  const page = parsePage(params.page);

  const [counts, jobs, board, list] = await Promise.all([
    countApplicationsByStatus(actor, jobId),
    listJobOptions(actor),
    status ? null : listApplicationBoard(actor, jobId),
    status ? listApplications(actor, { page, status, jobId }) : null,
  ]);
  const jobTitle = jobId ? jobs.find((job) => job.id === jobId)?.label : undefined;

  const href = (next: { status?: ApplicationStatus; job?: string; page?: number; open?: string }) =>
    listHref("/admin/applications", { status: next.status, job: next.job, page: next.page, open: next.open });
  const here = { status, job: jobId, page };
  const shown: Application[] = board ? APPLICATION_STATUSES.flatMap((value) => board[value]) : (list?.items ?? []);
  const openHref = Object.fromEntries(shown.map((application) => [application.id, href({ ...here, open: application.id })]));
  const received = Object.fromEntries(shown.map((application) => [application.id, formatShortDate(application.createdAt)]));
  const tabHrefs = {
    all: href({ job: jobId }),
    ...Object.fromEntries(APPLICATION_STATUSES.map((value) => [value, href({ status: value, job: jobId })])),
  } as Record<ApplicationStatus | "all", string>;
  const jobHrefs = { "": href({ status }), ...Object.fromEntries(jobs.map((job) => [job.id, href({ status, job: job.id })])) };

  return (
    <>
      <AdminPageHeader
        title="Applicants"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description={
          jobTitle ? (
            <>
              Applicants for <strong className="text-ink-900">{jobTitle}</strong>.{" "}
              <Link href={href({ status })} className="text-accent-700 hover:underline">
                Show every opening
              </Link>
            </>
          ) : (
            "Everyone who applied through the Careers page. Drag a card to move them to the next stage."
          )
        }
        actions={
          <>
            {jobs.length ? <JobFilter jobs={jobs} jobId={jobId} hrefs={jobHrefs} /> : null}
            <Link href="/admin/careers" className={buttonClasses("secondary")}>
              <BriefcaseBusiness aria-hidden="true" /> Job openings
            </Link>
          </>
        }
      />

      <ApplicantWorkspace applications={shown} actorId={actor.userId} canDeleteAnyNote={actor.role === "owner"}>
        <div className="mb-5 motion-safe:animate-rise">
          <AtsTabs status={status} counts={counts} hrefs={tabHrefs} />
        </div>

        <div className="motion-safe:animate-rise motion-safe:[animation-delay:80ms]">
          {counts.all === 0 ? (
            <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <EmptyState
                title={jobTitle ? "No applicants for this opening yet" : "No applicants yet"}
                description="Applications sent from the Careers page will appear here, ready to move through each stage."
              />
            </div>
          ) : board ? (
            <AtsBoard board={board} counts={counts} openHref={openHref} received={received} stageHref={tabHrefs} />
          ) : list && status ? (
            <section aria-label={`${atsStages[status].label} applicants`} className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <ApplicantsTable
                applications={list.items}
                openHref={openHref}
                title={
                  <>
                    <span className={`size-2 rounded-full ${atsStages[status].dot}`} aria-hidden="true" />
                    {atsStages[status].label}
                    <span className="text-xs font-normal text-ink-500">· {atsStages[status].hint}</span>
                  </>
                }
                serverPage={{ total: list.total, offset: (list.page - 1) * list.pageSize }}
                footer={<Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(p) => href({ status, job: jobId, page: p })} />}
                empty={<EmptyState title={`No one is ${atsStages[status].label.toLowerCase()}`} description="Move applicants here from the board or their drawer." />}
              />
            </section>
          ) : null}
        </div>
      </ApplicantWorkspace>
    </>
  );
}
