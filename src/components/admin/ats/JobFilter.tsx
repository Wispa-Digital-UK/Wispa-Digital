"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/Select";
import type { JobFilterProps } from "@/types/admin";

/** Narrows the board to one job opening. */
export function JobFilter({ jobs, jobId, hrefs }: JobFilterProps) {
  const router = useRouter();
  return (
    <Select
      aria-label="Filter by job opening"
      value={jobId ?? ""}
      onChange={(event) => router.push(hrefs[event.target.value] ?? hrefs[""])}
      className="h-10 w-56 rounded-full bg-card shadow-soft"
    >
      <option value="">All job openings</option>
      {jobs.map((job) => (
        <option key={job.id} value={job.id}>
          {job.label}
        </option>
      ))}
    </Select>
  );
}
