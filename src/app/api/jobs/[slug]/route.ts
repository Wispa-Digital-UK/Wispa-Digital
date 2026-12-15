import { NextResponse, type NextRequest } from "next/server";
import { toPublicJob } from "@/lib/careers";
import { getOpenJob } from "@/services/careers";

/** One open job, or 404 when no open job has this slug. */
export async function GET(_request: NextRequest, { params }: RouteContext<"/api/jobs/[slug]">) {
  const { slug } = await params;
  const job = await getOpenJob(slug).catch((error: unknown) => {
    console.error("[careers] could not load a job", error);
    return null;
  });
  return job ? NextResponse.json({ job: toPublicJob(job) }) : NextResponse.json({ error: "Job not found" }, { status: 404 });
}
