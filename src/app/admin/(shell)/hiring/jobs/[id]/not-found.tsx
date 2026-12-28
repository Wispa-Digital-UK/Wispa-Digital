import { RecordNotFound } from "@/components/admin/RecordNotFound";
import { hiringPaths } from "@/lib/hiring-links";

export default function JobNotFound() {
  return <RecordNotFound title="Job opening not found" backHref={hiringPaths.jobs} backLabel="Back to job openings" />;
}
