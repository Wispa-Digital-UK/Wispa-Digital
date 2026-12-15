import { toJobListing } from "@/lib/careers";
import { listOpenJobs } from "@/services/careers";
import type { SectionProps } from "@/types/page-builder";
import { OpeningsGrid } from "./OpeningsGrid";

/**
 * Careers: the open positions, from Job openings in the admin. The list is read (cached) on the server and only
 * the fields the cards show go to the browser, where the department filter runs.
 */
export default async function Openings({ n, content }: SectionProps<"openings">) {
  const jobs = await listOpenJobs();
  return <OpeningsGrid n={n} content={content} jobs={jobs.map(toJobListing)} />;
}
