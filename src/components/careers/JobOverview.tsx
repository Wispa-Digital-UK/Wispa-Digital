import ApplicationForm from "@/components/pages/ApplicationForm";
import { RevealSection } from "@/components/site/RevealSection";
import { RichText } from "@/components/site/RichText";
import { jobLists } from "@/config/careers";
import { introDelay } from "@/lib/intro";
import { richTextToPlain } from "@/lib/rich-text";
import type { JobOverviewProps } from "@/types/site";
import { jobHeading } from "./jobClasses";
import { JobIntro } from "./JobIntro";
import { JobList } from "./JobList";
import { JobNextSteps } from "./JobNextSteps";
import { JobShare } from "./JobShare";

/**
 * A job's page in one piece: the title, summary and badges, then the role in full, with the application form beside it.
 * The form stays in view while the role scrolls past; on narrow screens it follows the text. It sticks by its bottom edge, so a form
 * taller than the screen scrolls with the page to its end instead of being cut off; the min height keeps a short one below the header.
 */
export function JobOverview({ job, url }: JobOverviewProps) {
  const hasDescription = richTextToPlain(job.body).trim() !== "";
  return (
    <RevealSection
      className="relative isolate pt-[clamp(140px,17vh,190px)] pb-[clamp(40px,5vw,72px)] before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(55%_40%_at_90%_0%,var(--glow),transparent_70%)] max-lg:pt-32.5"
      aria-labelledby="page-title"
      split={false}
    >
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(400px,520px)] items-start gap-[clamp(40px,4.5vw,88px)] max-lg:grid-cols-1">
        <div className="min-w-0 max-w-[780px]">
          <JobIntro job={job} />
          <div className="mt-[clamp(44px,5vw,64px)] grid gap-[clamp(44px,4.5vw,64px)] border-t border-line pt-[clamp(44px,5vw,64px)]">
            <section aria-labelledby="about-the-role" data-reveal>
              <h2 id="about-the-role" className={jobHeading}>
                About the role
              </h2>
              {hasDescription ? <RichText doc={job.body} className="mt-6" /> : <p className="type-lead mt-6">{job.summary}</p>}
            </section>
            {jobLists.map((list) => (job[list.key].length ? <JobList key={list.key} title={list.title} items={job[list.key]} /> : null))}
            <JobNextSteps />
            <JobShare url={url} title={job.title} />
          </div>
        </div>
        <aside
          id="apply"
          aria-label={`Apply for ${job.title}`}
          className="sticky bottom-8 min-h-[calc(100dvh-9.5rem)] scroll-mt-28 animate-lift self-end max-lg:static max-lg:min-h-0"
          style={introDelay(0.2)}
        >
          <ApplicationForm job={{ id: job.id, title: job.title, questions: job.screeningQuestions, screened: job.screeningEnabled }} compact />
        </aside>
      </div>
    </RevealSection>
  );
}
