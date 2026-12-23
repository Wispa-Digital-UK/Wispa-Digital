import { X } from "lucide-react";
import { approveTeamRequestAction, rejectTeamRequestAction } from "@/app/admin/(shell)/clients/actions";
import { TextareaField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { Badge } from "@/components/ui/Badge";
import { teamRelationshipLabels, teamRequestStatusLabels, teamRequestStatusTones } from "@/config/portal";
import { portalPermissionLabels } from "@/config/projects";
import type { TeamRequestListProps } from "@/types/admin";
import { ApproveTeamRequestDialog } from "./ApproveTeamRequestDialog";
import { LocalTime } from "@/components/ui/LocalTime";

/** People the client asked to add to their portal: waiting ones first, with approve and turn down, then the latest decided. */
export function TeamRequestList({ requests, canEdit, empty = "No requests from this client." }: TeamRequestListProps) {
  if (!requests.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {requests.map((request) => (
        <li key={request.id} className="grid gap-2 py-4 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium text-ink-950">
                {request.name}
                {request.jobTitle ? <span className="font-normal text-ink-500"> · {request.jobTitle}</span> : null}
              </p>
              <p className="truncate text-xs text-ink-500">
                {request.email} · {teamRelationshipLabels[request.relationship]}
              </p>
            </div>
            <Badge tone={teamRequestStatusTones[request.status]} dot>
              {teamRequestStatusLabels[request.status]}
            </Badge>
          </div>
          <p className="text-xs text-ink-500">
            {request.status === "pending" ? (
              <>
                Asked <LocalTime value={request.createdAt} format="relative" />
                {request.requestedByName ? ` by ${request.requestedByName}` : ""}
              </>
            ) : (
              <>
                {request.status === "approved" ? "Approved" : "Turned down"}
                {request.decidedByName ? ` by ${request.decidedByName}` : ""}
                {request.decidedAt ? <> <LocalTime value={request.decidedAt} format="relative" /></> : null}
              </>
            )}
          </p>
          {request.permissions.length ? (
            <ul className="flex flex-wrap gap-1.5" aria-label={request.status === "approved" ? "Can use" : "Asked for"}>
              {request.permissions.map((permission) => (
                <li key={permission}>
                  <Badge>{portalPermissionLabels[permission].label}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
          {request.reason ? <p className="rounded-lg bg-paper px-3 py-2 text-xs text-ink-700 ring-1 ring-line ring-inset">{request.reason}</p> : null}
          {canEdit && request.status === "pending" ? (
            <div className="flex flex-wrap gap-2">
              <ApproveTeamRequestDialog request={request} action={approveTeamRequestAction.bind(null, request.id)} />
              <FormDialog
                action={rejectTeamRequestAction.bind(null, request.id)}
                title={`Turn down ${request.name}?`}
                description="The client sees your reason in their portal."
                submitLabel="Turn down"
                triggerVariant="ghost"
                triggerSize="sm"
                trigger={<><X aria-hidden="true" /> Turn down</>}
              >
                <TextareaField name="reason" label="Reason" required rows={3} maxLength={500} />
              </FormDialog>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
