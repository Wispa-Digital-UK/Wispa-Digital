import type { Metadata } from "next";
import { Suspense } from "react";
import { JobArticle } from "@/components/careers/JobArticle";
import MotionKit from "@/components/MotionKit";
import { jobPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { getOpenJob, listOpenJobs } from "@/services/careers";

/** Open jobs prerender at build; new ones render on their first visit and are cached from then on.
    The route needs at least one param to build its shell, so with no open jobs it prerenders a slug that 404s. */
export async function generateStaticParams() {
  const jobs = await listOpenJobs();
  return jobs.length ? jobs.map((job) => ({ slug: job.slug })) : [{ slug: "first-job" }];
}

export async function generateMetadata({ params }: PageProps<"/careers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const job = await getOpenJob(slug);
  if (!job) return redirectOrNotFound(jobPath(slug));
  const title = `${job.title}, ${job.location}`;
  return {
    title,
    description: job.summary,
    alternates: { canonical: jobPath(job.slug) },
    openGraph: { title, description: job.summary },
  };
}

/** The job is read inside Suspense, so a slug that wasn't prerendered still gets the page shell straight away. */
export default function JobPage({ params }: PageProps<"/careers/[slug]">) {
  return (
    <main id="main">
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <JobArticle params={params} />
      </Suspense>
      <MotionKit />
    </main>
  );
}
