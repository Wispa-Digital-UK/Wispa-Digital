import Light from "@/components/Light";
import { jobPostingJsonLd, jobUrl, relatedJobs } from "@/lib/careers";
import { jobPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { listOpenJobs } from "@/services/careers";
import type { SlugArticleProps } from "@/types/site";
import { JobOverview } from "./JobOverview";
import { JobRelated } from "./JobRelated";

/** One job: the role in full beside its sticky application form, then other openings. Closed or unknown jobs follow a saved redirect or 404. */
export async function JobArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const jobs = await listOpenJobs();
  const job = jobs.find((j) => j.slug === slug);
  if (!job) return redirectOrNotFound(jobPath(slug));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jobPostingJsonLd(job) }} />
      <Light top>
        <JobOverview job={job} url={jobUrl(job.slug)} />
        <div className="wrap">
          <hr className="border-line" />
        </div>
        <JobRelated n="01" job={job} jobs={relatedJobs(jobs, job)} />
      </Light>
    </>
  );
}
