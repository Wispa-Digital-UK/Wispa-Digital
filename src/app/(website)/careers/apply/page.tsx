import type { Metadata } from "next";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import ApplicationForm from "@/components/pages/ApplicationForm";
import { employmentTypes, labelFor, workModes } from "@/config/options";
import { listOpenJobs } from "@/services/careers";
import type { ApplyRole } from "@/types/sections";

export const metadata: Metadata = {
  title: "Apply",
  description: "Apply to join Wispa Digital: pick an open role or send a general application with your CV.",
  alternates: { canonical: "/careers/apply" },
};

const steps = [
  "We read every application within a week.",
  "If there’s a fit, a 30-minute call with the team lead.",
  "A short, paid task or a portfolio walk-through.",
  "Meet the team, then an offer.",
];

/** The job application page. Static: open roles are cached until a job opening is saved. */
export default async function ApplyPage() {
  const jobs = await listOpenJobs();
  const roles: ApplyRole[] = jobs.map((job) => ({
    id: job.id,
    slug: job.slug,
    title: job.title,
    meta: [job.department, job.location, labelFor(employmentTypes, job.employmentType), labelFor(workModes, job.workMode)].join(" · "),
    summary: job.summary,
    requirements: job.requirements,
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
      <section className="relative section-y" aria-label="Application">
        <div className="wrap grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] items-start gap-[clamp(28px,4vw,64px)] max-lg:grid-cols-1">
          <ApplicationForm roles={roles} />
          <aside className="sticky top-[120px] grid gap-7 rounded-panel p-[clamp(28px,3vw,44px)] theme-dark bg-canvas text-fg max-lg:static">
            <h2 className="font-display text-[26px] leading-[1.1] font-bold tracking-[-0.03em]">What happens next</h2>
            <ol className="grid gap-4.5">
              {steps.map((step, i) => (
                <li key={step} className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 text-[15px] text-fg-2">
                  <span className="text-[12.5px] leading-[1.6] font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {step}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
      <MotionKit />
    </main>
  );
}
