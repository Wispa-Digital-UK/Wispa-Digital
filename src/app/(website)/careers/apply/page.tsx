import type { Metadata } from "next";
import { HiringSteps } from "@/components/careers/HiringSteps";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import ApplicationForm from "@/components/pages/ApplicationForm";
import { jobTypeLabel, workModeLabel } from "@/lib/careers";
import { listOpenJobs } from "@/services/careers";
import type { ApplyRole } from "@/types/sections";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to join Wispa Digital: pick an open role or send a general application with your CV.",
  alternates: { canonical: "/careers/apply" },
};

/** The job application page. Static: open roles are cached until a job opening is saved. */
export default async function ApplyPage() {
  const jobs = await listOpenJobs();
  const roles: ApplyRole[] = jobs.map((job) => ({
    id: job.id,
    slug: job.slug,
    title: job.title,
    meta: [job.department, job.location, jobTypeLabel(job), workModeLabel(job)].join(" · "),
    summary: job.summary,
    requirements: job.requirements,
    questions: job.screeningQuestions,
    screened: job.screeningEnabled,
  }));

  return (
    <main id="main">
      <PageHero
        n=""
        content={{
          crumb: "Apply",
          label: "Careers",
          title: "Apply to *Wispa.*",
          lead: roles.length
            ? `${roles.length} ${roles.length === 1 ? "role is" : "roles are"} open now. Pick one, attach your CV, and the team will take it from there.`
            : "No roles are open right now, but we always want to hear from great people. Send a general application.",
          primaryLabel: "",
          primaryHref: "",
          secondaryLabel: "",
          secondaryHref: "",
          art: "careers",
        }}
      />
      <section className="relative section-y" id="apply" aria-label="Application">
        <div className="wrap grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] items-start gap-[clamp(28px,4vw,64px)] max-lg:grid-cols-1">
          <ApplicationForm roles={roles} />
          <HiringSteps />
        </div>
      </section>
      <MotionKit />
    </main>
  );
}
