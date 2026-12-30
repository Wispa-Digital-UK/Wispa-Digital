import { atsStages } from "@/config/ats";
import { decisionKinds, suggestions } from "@/config/scoring";
import { hiringProgressSteps, interviewStatuses, interviewTypes, offerStatuses, recommendations } from "@/config/hiring";
import { formatDate, formatDateTime } from "@/lib/dates";
import { capitalize, humanize } from "@/lib/text";
import type { BackupTables, CandidateListRow, DriveLayout, ExportRow } from "@/types/drive";
import type { Sheet, SheetCell } from "@/types/reports";

/*
 * The Excel files kept in Drive. Every value goes in as text, so nothing a candidate wrote can run as a formula, and phone
 * numbers and dates stay as they were written.
 */

type Column<T> = [label: string, width: number, value: (row: T) => string | number | null | undefined];

const textCell = (value: string | number | null | undefined): SheetCell => ({ value: value === null || value === undefined ? "" : String(value), style: "text" });

function sheet<T>(name: string, columns: Column<T>[], rows: T[], empty = "Nothing yet"): Sheet {
  return {
    name,
    widths: columns.map(([, width]) => width),
    rows: [columns.map(([label]): SheetCell => ({ value: label, style: "header" })), ...(rows.length ? rows.map((row) => columns.map(([, , value]) => textCell(value(row)))) : [[textCell(empty)]])],
    freeze: { rows: 1, columns: 0 },
  };
}

/** What the restore reads to know which person a row is about. */
export const REFERENCE = "Reference";

const listColumns = (layout: DriveLayout): Column<CandidateListRow>[] => [
  ["Name", 28, (row) => row.name],
  ["Email", 32, (row) => row.email],
  ["Phone", 20, (row) => row.phone],
  ["Department", 22, (row) => row.department],
  ["Job", 30, (row) => row.job_title],
  ["Applied", 14, (row) => row.applied_on],
  ["Stage", 26, (row) => [atsStages[row.status].label, row.joined && "second CV", row.archived && "archived"].filter(Boolean).join(", ")],
  ["Score", 10, (row) => row.score],
  ["CV file", 40, (row) => row.file_name ?? (row.cv_path ? "Waiting for backup" : "No CV")],
  ["Folder", 60, (row) => (row.folder_key ? layout.pathOf(row.folder_key).slice(1).join(" / ") : "")],
  ["Google account", 32, (row) => row.account_email],
  [REFERENCE, 40, (row) => row.id],
];

export const candidateSheet = (rows: CandidateListRow[], layout: DriveLayout): Sheet => sheet("Candidates", listColumns(layout), rows, "Nobody has applied yet");

/** What the account keeps in place of the list once another account has it. */
export const movedSheet = (email: string): Sheet => sheet("Moved", [["The candidate list has moved", 90, (row: string) => row]], [`It is now in the Google account ${email}, in the same folder. It covers everyone, including the people whose CVs are in this account. The CVs here stay here.`]);

const when = (value: unknown) => (value ? formatDateTime(value as string) : "");
const day = (value: unknown) => (value ? formatDate(value as string) : "");
const labelled = <T extends string>(labels: Record<T, string | { label: string }>, value: unknown): string => {
  const label = labels[value as T];
  return typeof label === "string" ? label : (label?.label ?? (value ? humanize(String(value)) : ""));
};
const person: Column<ExportRow>[] = [
  ["Name", 28, (row) => row.name as string],
  ["Job", 30, (row) => row.job_title as string],
];
const reference: Column<ExportRow> = [REFERENCE, 40, (row) => row.application_id as string];
const text = (field: string) => (row: ExportRow) => row[field] as string | number | null;

/** Everything about hiring in one workbook. Offers are in it without the pay, as only a few people may see that. */
export function exportSheets(list: CandidateListRow[], layout: DriveLayout, tables: BackupTables): Sheet[] {
  return [
    candidateSheet(list, layout),
    sheet<ExportRow>(
      "Applications",
      [
        ...person,
        ["Location", 24, text("location")],
        ["LinkedIn", 36, text("linkedin_url")],
        ["GitHub", 36, text("github_url")],
        ["Portfolio", 36, text("portfolio_url")],
        ["Stars", 8, text("rating")],
        ["Cover letter", 60, text("cover_letter")],
        ["Questions and answers", 60, text("answers")],
        ["Progress", 20, (row) => labelled(hiringProgressSteps, row.hiring_progress)],
        ["Hired on", 16, (row) => day(row.hired_at)],
        ["Why rejected", 50, text("rejection_reason")],
        ["Archived on", 16, (row) => day(row.archived_at)],
        reference,
      ],
      tables.applications,
    ),
    sheet<ExportRow>("Notes", [...person, ["Written", 20, (row) => when(row.created_at)], ["By", 24, text("author")], ["Note", 80, text("body")], reference], tables.notes),
    sheet<ExportRow>(
      "Interviews",
      [
        ...person,
        ["Interview", 30, text("title")],
        ["Kind", 20, (row) => labelled(interviewTypes, row.interview_type)],
        ["Round", 8, text("round_number")],
        ["Starts", 20, (row) => when(row.starts_at)],
        ["Status", 16, (row) => labelled(interviewStatuses, row.status)],
        ["Interviewers", 36, text("interviewers")],
        ["Internal notes", 60, text("internal_notes")],
        reference,
      ],
      tables.interviews,
    ),
    sheet<ExportRow>(
      "Interview feedback",
      [
        ...person,
        ["Interview", 30, text("title")],
        ["Interviewer", 24, text("interviewer")],
        ["Given", 20, (row) => when(row.submitted_at)],
        ["Technical", 12, text("technical")],
        ["Communication", 16, text("communication")],
        ["Role fit", 12, text("role_fit")],
        ["Overall", 10, text("rating")],
        ["Advice", 18, (row) => labelled(recommendations, row.recommendation)],
        ["Comments", 60, text("comments")],
        ["Strengths", 50, text("strengths")],
        ["Concerns", 50, text("concerns")],
        reference,
      ],
      tables.feedback,
    ),
    sheet<ExportRow>(
      "Scores",
      [...person, ["Checked", 20, (row) => when(row.created_at)], ["Score", 10, text("score")], ["Suggestion", 20, (row) => labelled(suggestions, row.suggestion)], ["Summary", 80, text("summary")], ["Newest", 10, (row) => (row.latest ? "Yes" : "")], reference],
      tables.scores,
    ),
    sheet<ExportRow>(
      "Decisions",
      [
        ...person,
        ["Date", 20, (row) => when(row.created_at)],
        ["By", 24, text("decided_by_name")],
        ["What", 18, (row) => labelled(decisionKinds, row.kind)],
        ["From", 16, (row) => labelled(atsStages, row.from_stage)],
        ["To", 16, (row) => labelled(atsStages, row.to_stage)],
        ["Why", 60, text("reason")],
        reference,
      ],
      tables.decisions,
    ),
    sheet<ExportRow>("History", [...person, ["Date", 20, (row) => when(row.created_at)], ["By", 32, text("actor_email")], ["What happened", 80, text("summary")], reference], tables.history),
    sheet<ExportRow>(
      "Offers",
      [
        ...person,
        ["Status", 20, (row) => labelled(offerStatuses, row.status)],
        ["Made", 20, (row) => when(row.created_at)],
        ["Sent", 20, (row) => when(row.sent_at)],
        ["Answered", 20, (row) => when(row.answered_at)],
        ["Joining date", 16, text("joining_date")],
        ["Why declined", 50, text("decline_reason")],
        reference,
      ],
      tables.offers,
      "No offers yet",
    ),
    sheet<ExportRow>(
      "Jobs",
      [
        ["Job", 32, text("title")],
        ["Department", 24, text("department")],
        ["Status", 14, (row) => capitalize(String(row.status ?? ""))],
        ["Location", 24, text("location")],
        ["Made", 16, (row) => day(row.created_at)],
        ["Closed", 16, (row) => day(row.closed_at)],
        ["Summary", 60, text("summary")],
        ["Requirements", 80, text("requirements")],
      ],
      tables.jobs,
    ),
  ];
}
