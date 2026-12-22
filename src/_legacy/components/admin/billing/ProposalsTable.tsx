import { Copy, FileText, Send } from "lucide-react";
import { duplicateProposalAction, invoiceFromProposalAction, sendProposalAction } from "@/app/admin/(shell)/proposals/actions";
import { DataTable, RecordCell, RunAction, TableActions } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/Badge";
import { proposalStateLabels, proposalStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { DataTableColumn } from "@/types/admin";
import type { ProposalRowAccess, ProposalsTableProps } from "@/types/billing";
import type { Proposal } from "@/types/models/billing";

/**
 * Proposals as a table: number and title, customer, total, state and dates. Rows open the proposal.
 * With `access` each row also gets the next step: send it, copy it, or invoice it once accepted.
 */
export function ProposalsTable({ proposals, title, empty, filters, footer, serverPage, hideCustomer, access }: ProposalsTableProps) {
  const columns: DataTableColumn<Proposal>[] = [
    {
      key: "proposal",
      header: "Proposal",
      sortValue: (proposal) => proposal.number,
      cell: (proposal) => <RecordCell title={proposal.number} subtitle={proposal.title} href={`/admin/proposals/${proposal.id}`} />,
    },
    ...(hideCustomer
      ? []
      : [
          {
            key: "customer",
            header: "For",
            hideBelow: "md" as const,
            sortValue: (proposal: Proposal) => proposal.customer.name,
            cell: (proposal: Proposal) => (
              <span className="grid">
                <span className="text-ink-900">{proposal.customer.name}</span>
                {proposal.customer.company ? <span className="text-xs text-ink-500">{proposal.customer.company}</span> : null}
              </span>
            ),
          },
        ]),
    {
      key: "total",
      header: "Total",
      align: "right",
      cellClassName: "tabular-nums text-ink-900",
      sortValue: (proposal) => proposal.totals.total,
      cell: (proposal) => formatPounds(proposal.totals.total),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (proposal) => proposal.state,
      cell: (proposal) => (
        <Badge tone={proposalStateTones[proposal.state]} dot>
          {proposalStateLabels[proposal.state]}
        </Badge>
      ),
    },
    {
      key: "valid",
      header: "Valid until",
      hideBelow: "lg",
      cellClassName: "whitespace-nowrap text-ink-500",
      sortValue: (proposal) => proposal.validUntil,
      cell: (proposal) => formatDate(proposal.validUntil),
    },
  ];

  return (
    <DataTable
      caption="Proposals"
      title={title}
      rows={proposals}
      rowKey={(proposal) => proposal.id}
      searchText={(proposal) => `${proposal.number} ${proposal.title} ${proposal.customer.name} ${proposal.customer.company ?? ""}`}
      serverPage={serverPage}
      filters={filters}
      empty={empty}
      footer={footer}
      columns={columns}
      actions={access ? (proposal) => <ProposalRowActions proposal={proposal} access={access} /> : undefined}
    />
  );
}

function ProposalRowActions({ proposal, access }: { proposal: Proposal; access: ProposalRowAccess }) {
  const open = proposal.status !== "accepted" && proposal.status !== "rejected" && proposal.state !== "expired";
  const canInvoice = access.invoice && proposal.status === "accepted" && !proposal.invoiceId;
  return (
    <TableActions label={proposal.number}>
      {access.send && open ? (
        <RunAction action={sendProposalAction.bind(null, proposal.id)} label={`Send ${proposal.number}`} tooltip={proposal.status === "draft" ? "Send" : "Send again"}>
          <Send aria-hidden="true" />
        </RunAction>
      ) : null}
      {canInvoice ? (
        <RunAction action={invoiceFromProposalAction.bind(null, proposal.id)} label={`Create an invoice from ${proposal.number}`} tooltip="Create invoice">
          <FileText aria-hidden="true" />
        </RunAction>
      ) : null}
      {access.duplicate ? (
        <RunAction action={duplicateProposalAction.bind(null, proposal.id)} label={`Duplicate ${proposal.number}`} tooltip="Duplicate">
          <Copy aria-hidden="true" />
        </RunAction>
      ) : null}
    </TableActions>
  );
}
