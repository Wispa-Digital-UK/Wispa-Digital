import { exportCsv } from "@/lib/csv";
import { humanize } from "@/lib/text";
import { formatWithZone } from "@/lib/dates";
import { activityFiltersSchema } from "@/lib/validations/system";
import { exportActivity } from "@/services/activity-log";
import type { ActivityEntry } from "@/types/models/system";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<ActivityEntry>[] = [
  { label: "When", value: (entry) => formatWithZone(entry.createdAt) },
  { label: "Who", value: (entry) => entry.actorEmail },
  { label: "Action", value: (entry) => humanize(entry.action) },
  { label: "Record", value: (entry) => humanize(entry.entityType) },
  { label: "Record id", value: (entry) => entry.entityId },
  { label: "What", value: (entry) => entry.summary },
];

/** The log entries the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = activityFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("activity:export", "activity-log", columns, (actor) => exportActivity(actor, filters));
}
