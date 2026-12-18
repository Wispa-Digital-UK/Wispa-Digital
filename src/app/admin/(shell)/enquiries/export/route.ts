import { enquiryStatusLabels } from "@/config/crm";
import { exportCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/utils";
import { enquiryFiltersSchema } from "@/lib/validations/inbox";
import { exportEnquiries } from "@/services/enquiries";
import type { Enquiry } from "@/types/models/inbox";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<Enquiry>[] = [
  { label: "Name", value: (enquiry) => enquiry.name },
  { label: "Email", value: (enquiry) => enquiry.email },
  { label: "Phone", value: (enquiry) => enquiry.phone },
  { label: "Company", value: (enquiry) => enquiry.company },
  { label: "Website", value: (enquiry) => enquiry.website },
  { label: "Looking for", value: (enquiry) => enquiry.serviceLabel },
  { label: "Timing", value: (enquiry) => enquiry.timing },
  { label: "Status", value: (enquiry) => enquiryStatusLabels[enquiry.status] },
  { label: "Owner", value: (enquiry) => enquiry.assignedToName },
  { label: "Reference", value: (enquiry) => enquiry.reference },
  { label: "Received", value: (enquiry) => formatDateTime(enquiry.createdAt) },
  { label: "Message", value: (enquiry) => enquiry.message },
];

/** The enquiries the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = enquiryFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("enquiries:export", "enquiries", columns, (actor) => exportEnquiries(actor, filters));
}
