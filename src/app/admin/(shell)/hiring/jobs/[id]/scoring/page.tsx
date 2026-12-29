import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ScoringSetupForm } from "@/components/admin/scoring/ScoringSetupForm";
import { jobEditHref } from "@/lib/hiring-links";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getJob } from "@/services/careers";
import { getJobScoring, listSetupsToCopy } from "@/services/job-scoring";

export const metadata: Metadata = { title: "Scoring setup" };

/** The preview reads CVs while the page waits. */
export const maxDuration = 60;

/** How a job's CVs are scored: 100 points across its categories, and where Accept and Hold start. */
export default async function ScoringSetupPage({ params }: PageProps<"/admin/hiring/jobs/[id]/scoring">) {
  const actor = await requirePermission("jobs:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const job = await getJob(actor, id);
  if (!job) notFound();
  const [scoring, others] = await Promise.all([getJobScoring(actor, id), listSetupsToCopy(actor, id)]);
  return (
    <>
      <AdminPageHeader title="Scoring setup" description={`How CVs for ${job.title} are scored. It only suggests: your team decides.`} back={{ href: jobEditHref(id), label: job.title }} />
      <ScoringSetupForm key={`${scoring.version}-${scoring.draft}`} jobId={id} scoring={scoring} others={others} />
    </>
  );
}
