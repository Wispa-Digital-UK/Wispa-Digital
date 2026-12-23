import { RotateCcw } from "lucide-react";
import { retryEmailAction } from "@/app/admin/(shell)/integrations/actions";
import { DataTable, RecordCell, TableActions } from "@/components/admin/data-table";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { emailKindLabels, emailKindTones } from "@/config/emails";
import type { EmailLogTableProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** Every email the site sent or tried to: to whom, what kind, and Resend's answer, with Send again on failed ones. */
export function EmailLogTable({ emails, canRetry, filters, empty, footer, serverPage }: EmailLogTableProps) {
  return (
    <DataTable
      caption="Email log"
      title="Email log"
      rows={emails}
      rowKey={(email) => email.id}
      searchText={(email) => `${email.to} ${email.subject}`}
      serverPage={serverPage}
      filters={filters}
      empty={empty}
      footer={footer}
      columns={[
        {
          key: "email",
          header: "Email",
          sortValue: (email) => email.subject,
          cell: (email) => (
            <div className="min-w-0">
              <RecordCell title={email.subject} subtitle={`To ${email.to}${email.sentByName ? ` · by ${email.sentByName}` : ""}`} />
              {email.status === "failed" && email.error ? <p className="mt-1.5 max-w-md rounded-lg bg-danger-50 px-2.5 py-1.5 text-xs leading-5 text-danger-700">{email.error}</p> : null}
            </div>
          ),
        },
        {
          key: "kind",
          header: "Type",
          hideBelow: "md",
          sortValue: (email) => email.kind,
          cell: (email) => <Badge tone={emailKindTones[email.kind]}>{emailKindLabels[email.kind]}</Badge>,
        },
        {
          key: "status",
          header: "Status",
          sortValue: (email) => email.status,
          cell: (email) => (
            <Badge tone={email.status === "sent" ? "success" : "danger"} dot>
              {email.status === "sent" ? "Sent" : "Failed"}
              {email.attempts > 1 ? ` · ${email.attempts} tries` : ""}
            </Badge>
          ),
        },
        {
          key: "when",
          header: "When",
          hideBelow: "sm",
          cellClassName: "whitespace-nowrap text-ink-600",
          sortValue: (email) => email.lastAttemptAt ?? email.createdAt,
          cell: (email) => <LocalTime value={email.lastAttemptAt ?? email.createdAt} />,
        },
      ]}
      actions={(email) =>
        canRetry && email.status === "failed" ? (
          <TableActions label={email.subject}>
            <ActionButton action={retryEmailAction.bind(null, email.id)} variant="secondary" size="sm">
              <RotateCcw aria-hidden="true" /> Send again
            </ActionButton>
          </TableActions>
        ) : null
      }
    />
  );
}
