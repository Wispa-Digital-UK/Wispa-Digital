import { Archive, Pause, RotateCcw, Send } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { JobStatusChange } from "@/types/models/hiring";

/** The icon beside each job status change, in the menu and on the job's page. */
export const jobChangeIcons: Record<JobStatusChange, LucideIcon> = {
  publish: Send,
  pause: Pause,
  close: Archive,
  reopen: RotateCcw,
};
