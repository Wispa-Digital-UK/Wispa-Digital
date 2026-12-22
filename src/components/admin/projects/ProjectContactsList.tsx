import { KeyRound, Star, Trash2 } from "lucide-react";
import { giveContactPortalAccessAction, removeProjectContactAction, setMainContactAction } from "@/app/admin/(shell)/projects/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { portalUserStatusLabels, portalUserStatusTones } from "@/config/portal";
import type { ProjectContactsListProps } from "@/types/admin";
import { PortalPermissionToggles } from "./PortalPermissionToggles";

/**
 * The client's people on this project. The main contact gets the progress digest and project emails. Anyone with an
 * email can be given a portal login, and what each login may do is set right here.
 */
export function ProjectContactsList({ projectId, contacts, canEdit, canManageLogins }: ProjectContactsListProps) {
  if (!contacts.length) return <p className="text-sm text-ink-500">Nobody from the client is on this project yet. Add their contacts on the client’s page first, then add them here.</p>;
  return (
    <ul className="divide-y divide-line">
      {contacts.map((contact) => (
        <li key={contact.contactId} className="grid gap-3 py-4 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-medium text-ink-950">
                {contact.name}
                {contact.isMain ? <Badge tone="accent">Main contact</Badge> : null}
                {contact.login ? (
                  <Badge tone={contact.login.inviteExpired ? "danger" : portalUserStatusTones[contact.login.status]} dot>
                    {contact.login.inviteExpired ? "Invite expired" : `Portal: ${portalUserStatusLabels[contact.login.status]}`}
                  </Badge>
                ) : null}
              </p>
              {contact.role ? <p className="text-xs text-ink-500">{contact.role}</p> : null}
              {contact.email ? (
                <a href={`mailto:${contact.email}`} className="block truncate text-accent-700 hover:underline">
                  {contact.email}
                </a>
              ) : (
                <p className="text-xs text-ink-500">No email, so no portal login.</p>
              )}
              {contact.phone ? (
                <a href={`tel:${contact.phone}`} className="block text-xs text-ink-600 hover:text-accent-700">
                  {contact.phone}
                </a>
              ) : null}
            </div>
            {canEdit ? (
              <div className="flex shrink-0 flex-wrap gap-1">
                {canManageLogins && contact.email && !contact.login ? (
                  <ActionButton action={giveContactPortalAccessAction.bind(null, projectId, contact.contactId)}>
                    <KeyRound aria-hidden="true" /> Give portal access
                  </ActionButton>
                ) : null}
                {contact.isMain ? null : (
                  <ActionButton action={setMainContactAction.bind(null, projectId, contact.contactId)} variant="ghost" ariaLabel={`Make ${contact.name} the main contact`}>
                    <Star aria-hidden="true" />
                  </ActionButton>
                )}
                <ActionButton
                  action={removeProjectContactAction.bind(null, projectId, contact.contactId)}
                  variant="ghost"
                  ariaLabel={`Take ${contact.name} off this project`}
                  confirm={{ title: `Take ${contact.name} off this project?`, body: "They stay one of the client’s contacts, and keep any portal login.", confirmLabel: "Take off" }}
                >
                  <Trash2 aria-hidden="true" />
                </ActionButton>
              </div>
            ) : null}
          </div>
          {contact.login ? (
            <div className="rounded-xl bg-ink-50/70 px-3.5 py-3 ring-1 ring-line ring-inset">
              <PortalPermissionToggles
                projectId={projectId}
                userId={contact.login.userId}
                name={contact.name}
                permissions={contact.login.permissions}
                disabled={!canManageLogins || contact.login.status === "suspended"}
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
