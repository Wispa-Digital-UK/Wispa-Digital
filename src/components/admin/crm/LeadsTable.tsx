import { deleteLeadAction } from "@/app/admin/(shell)/leads/actions";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions } from "@/components/admin/data-table";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { leadPriorityLabels, leadPriorityTones, leadStages } from "@/config/crm";
import { initials } from "@/lib/text";
import { formatShortDate } from "@/lib/dates";
import { formatMoney } from "@/lib/utils";
import type { LeadsTableProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** Leads as table rows, for the list view and a single stage. The name and Manage open the lead's drawer. */
export function LeadsTable({ leads, openHref, serverPage, footer, empty, canDelete }: LeadsTableProps) {
  return (
    <DataTable
      caption="Leads"
      title="Leads"
      rows={leads}
      rowKey={(lead) => lead.id}
      searchText={(lead) => `${lead.name} ${lead.email ?? ""} ${lead.company ?? ""} ${lead.assignedToName ?? ""}`}
      serverPage={serverPage}
      footer={footer}
      empty={empty}
      columns={[
        {
          key: "lead",
          header: "Lead",
          sortValue: (lead) => lead.name,
          cell: (lead) => (
            <RecordCell
              title={lead.name}
              href={openHref[lead.id]}
              scroll={false}
              subtitle={lead.company ?? lead.email ?? lead.phone}
              fallback={initials(lead.name)}
              shape="circle"
              emphasis={lead.stage === "new"}
            />
          ),
        },
        {
          key: "stage",
          header: "Stage",
          sortValue: (lead) => lead.stage,
          cell: (lead) => <StatusBadge status={lead.stage} label={leadStages[lead.stage].label} />,
        },
        {
          key: "value",
          header: "Value",
          align: "right",
          hideBelow: "md",
          cellClassName: "tabular-nums text-ink-900",
          sortValue: (lead) => lead.budget,
          cell: (lead) => formatMoney(lead.budget),
        },
        {
          key: "priority",
          header: "Priority",
          hideBelow: "lg",
          sortValue: (lead) => lead.priority,
          cell: (lead) => <Badge tone={leadPriorityTones[lead.priority]}>{leadPriorityLabels[lead.priority]}</Badge>,
        },
        {
          key: "owner",
          header: "Owner",
          hideBelow: "lg",
          cellClassName: "text-ink-700",
          sortValue: (lead) => lead.assignedToName,
          cell: (lead) => lead.assignedToName ?? <span className="text-ink-400">Nobody</span>,
        },
        {
          key: "followUp",
          header: "Follow-up",
          hideBelow: "xl",
          cellClassName: "whitespace-nowrap text-ink-500",
          sortValue: (lead) => lead.nextFollowUp,
          cell: (lead) => (lead.nextFollowUp ? <LocalTime value={lead.nextFollowUp} /> : "—"),
        },
        {
          key: "added",
          header: "Added",
          cellClassName: "whitespace-nowrap text-ink-500",
          sortValue: (lead) => lead.createdAt,
          cell: (lead) => formatShortDate(lead.createdAt),
        },
      ]}
      actions={(lead) => (
        <TableActions label={lead.name}>
          <EditAction href={openHref[lead.id]} label={lead.name} tooltip="Manage" scroll={false} />
          {canDelete ? (
            <DeleteAction
              action={deleteLeadAction.bind(null, lead.id)}
              label={lead.name}
              title={`Delete ${lead.name}?`}
              body="The lead and its notes will be permanently deleted."
            />
          ) : null}
        </TableActions>
      )}
    />
  );
}
