import { RecordNotFound } from "@/components/admin/RecordNotFound";
import { hiringPaths } from "@/lib/hiring-links";

export default function ApplicantNotFound() {
  return <RecordNotFound title="Applicant not found" backHref={hiringPaths.applicants} backLabel="Back to applicants" />;
}
