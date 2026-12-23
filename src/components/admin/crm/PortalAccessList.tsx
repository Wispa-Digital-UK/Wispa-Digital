import { Ban, RotateCcw, Trash2 } from "lucide-react";
import { removePortalUserAction, resendPortalInviteAction, setPortalUserStatusAction } from "@/app/admin/(shell)/clients/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { ResendInviteButton } from "@/components/admin/users/ResendInviteButton";
import { Badge } from "@/components/ui/Badge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { portalUserStatusLabels, portalUserStatusTones } from "@/config/portal";
import type { PortalAccessListProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/**
 * The client's portal logins: who, where each stands, and (for editors) resend an invite, send a new-password link,
 * suspend, restore or remove.
 */
export function PortalAccessList({ clientId, logins, canEdit }: PortalAccessListProps) {
  if (logins.length === 0) return <p className="text-sm text-ink-500">Nobody here can sign in to the portal yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {logins.map((login) => (
        <li key={login.userId} className="grid gap-2 py-3 first:pt-0 last:pb-0">
          <div className="flex items-start gap-3">
            <UserAvatar name={login.name} photo={login.photo} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-950">{login.name}</p>
              <p className="truncate text-xs text-ink-500">{login.email}</p>
            </div>
            <Badge tone={login.inviteExpired ? "danger" : portalUserStatusTones[login.status]} dot>
              {login.inviteExpired ? "Invite expired" : portalUserStatusLabels[login.status]}
            </Badge>
          </div>
          <p className="text-xs text-ink-500">
            {login.status === "invited" ? "Hasn’t set a password yet" : login.lastLoginAt ? <>Last signed in <LocalTime value={login.lastLoginAt} format="relative" /></> : "Never signed in"}
          </p>
          {canEdit ? (
            <div className="flex flex-wrap gap-2">
              {login.status !== "suspended" ? (
                <ResendInviteButton
                  userId={login.userId}
                  name={login.name}
                  action={resendPortalInviteAction.bind(null, clientId)}
                  label={login.status === "invited" ? "Resend invite" : "Password link"}
                />
              ) : null}
              {login.status === "active" ? (
                <ActionButton
                  action={setPortalUserStatusAction.bind(null, clientId, login.userId, "suspended")}
                  confirm={{ title: `Suspend ${login.name}?`, body: "They’re signed out at once and can’t sign in until you restore access.", confirmLabel: "Suspend" }}
                >
                  <Ban aria-hidden="true" /> Suspend
                </ActionButton>
              ) : null}
              {login.status === "suspended" ? (
                <ActionButton action={setPortalUserStatusAction.bind(null, clientId, login.userId, "active")}>
                  <RotateCcw aria-hidden="true" /> Restore
                </ActionButton>
              ) : null}
              <ActionButton
                action={removePortalUserAction.bind(null, clientId, login.userId)}
                variant="ghost"
                ariaLabel={`Remove portal access for ${login.name}`}
                confirm={{ title: `Remove ${login.name}’s portal access?`, body: "Their login is deleted. You can invite them again later.", confirmLabel: "Remove" }}
              >
                <Trash2 aria-hidden="true" /> Remove
              </ActionButton>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
