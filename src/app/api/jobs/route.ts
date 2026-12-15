import { NextResponse } from "next/server";
import { toPublicJob } from "@/lib/careers";
import { listOpenJobs } from "@/services/careers";

/** Every open job, in the order the admin set. The list is cached until a job opening is saved. */
export async function GET() {
  const jobs = await listOpenJobs();
  return NextResponse.json({ jobs: jobs.map(toPublicJob) });
}
