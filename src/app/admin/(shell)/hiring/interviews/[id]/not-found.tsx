import { RecordNotFound } from "@/components/admin/RecordNotFound";
import { hiringPaths } from "@/lib/hiring-links";

export default function InterviewNotFound() {
  return <RecordNotFound title="Interview not found" backHref={hiringPaths.interviews} backLabel="Back to interviews" />;
}
