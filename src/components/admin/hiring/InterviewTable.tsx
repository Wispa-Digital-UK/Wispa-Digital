import { ArrowUpRight } from "lucide-react";
import { DataTable, LinkAction, RecordCell, TableActions } from "@/components/admin/data-table";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { InterviewStatusBadges } from "@/components/admin/hiring/InterviewStatusBadges";
import { LocalTime } from "@/components/ui/LocalTime";
import { interviewTypes } from "@/config/hiring";
import { interviewHref } from "@/lib/hiring-links";
import { namesList } from "@/lib/interviews";
import { initials } from "@/lib/text";
import type { InterviewTableProps } from "@/types/hiring";

/** One tab of interviews as table rows: when, who, which round, with whom, and how far it has got. */
export function InterviewTable({ interviews, title, empty, filters }: InterviewTableProps) {
  return (
    <DataTable
      caption="Interviews"
      title={title}
      rows={interviews}
      rowKey={(interview) => interview.id}
      searchText={(interview) => `${interview.candidateName} ${interview.jobTitle} ${interview.title} ${interview.participants.map((person) => person.name).join(" ")}`}
      filters={filters}
      empty={empty}
      columns={[
        {
          key: "when",
          header: "When",
          cellClassName: "whitespace-nowrap text-ink-700",
          sortValue: (interview) => interview.startsAt,
          cell: (interview) => <LocalTime value={interview.startsAt} format="weekdayDateTime" withZone />,
        },
        {
          key: "candidate",
          header: "Candidate",
          sortValue: (interview) => interview.candidateName,
          cell: (interview) => (
            <RecordCell title={interview.candidateName} href={interviewHref(interview.id)} subtitle={interview.jobTitle} fallback={initials(interview.candidateName)} shape="circle" />
          ),
        },
        {
          key: "round",
          header: "Interview",
          hideBelow: "md",
          sortValue: (interview) => interview.round,
          cell: (interview) => (
            <span className="grid gap-1 text-sm">
              <span className="text-ink-900">
                {interview.title} · R{interview.round}
              </span>
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                {interviewTypes[interview.type]}
                {interview.departmentName ? <DepartmentChip name={interview.departmentName} color={interview.departmentColor ?? "slate"} /> : null}
              </span>
            </span>
          ),
        },
        {
          key: "people",
          header: "Interviewers",
          hideBelow: "lg",
          cellClassName: "max-w-56 text-sm text-ink-600",
          cell: (interview) => (
            <span className="grid gap-0.5">
              <span className="truncate">{namesList(interview.participants.map((person) => person.name)) || "—"}</span>
              {interview.status !== "cancelled" && interview.participants.length ? (
                <span className="text-xs text-ink-500">
                  Feedback {interview.participants.filter((person) => person.submitted).length}/{interview.participants.length}
                </span>
              ) : null}
            </span>
          ),
        },
        {
          key: "status",
          header: "Status",
          sortValue: (interview) => interview.status,
          cell: (interview) => <InterviewStatusBadges status={interview.status} confirmation={interview.confirmation} />,
        },
      ]}
      actions={(interview) => (
        <TableActions label={`${interview.candidateName}, ${interview.title}`}>
          <LinkAction href={interviewHref(interview.id)} label={`Open ${interview.title} with ${interview.candidateName}`} tooltip="Open">
            <ArrowUpRight aria-hidden="true" />
          </LinkAction>
        </TableActions>
      )}
    />
  );
}
