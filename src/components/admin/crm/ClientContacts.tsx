import { Star, Trash2 } from "lucide-react";
import { deleteClientContactAction, makePrimaryContactAction } from "@/app/admin/(shell)/clients/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import type { ClientContactsProps } from "@/types/admin";

/** The people at a client. The main contact gets proposals and invoices when the client has no billing email. */
export function ClientContacts({ contacts, canEdit }: ClientContactsProps) {
  if (!contacts.length) return <p className="text-sm text-ink-500">No contacts yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {contacts.map((contact) => (
        <li key={contact.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-medium text-ink-950">
              {contact.name}
              {contact.isPrimary ? <Badge tone="accent">Main</Badge> : null}
            </p>
            {contact.role ? <p className="text-xs text-ink-500">{contact.role}</p> : null}
            {contact.email ? (
              <a href={`mailto:${contact.email}`} className="block truncate text-accent-700 hover:underline">
                {contact.email}
              </a>
            ) : null}
            {contact.phone ? (
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="block text-ink-600 hover:underline">
                {contact.phone}
              </a>
            ) : null}
          </div>
          {canEdit ? (
            <div className="flex shrink-0 gap-1">
              {contact.isPrimary ? null : (
                <ActionButton action={makePrimaryContactAction.bind(null, contact.id)} variant="ghost" size="sm" ariaLabel={`Make ${contact.name} the main contact`}>
                  <Star aria-hidden="true" />
                </ActionButton>
              )}
              <ActionButton
                action={deleteClientContactAction.bind(null, contact.id)}
                variant="ghost"
                size="sm"
                ariaLabel={`Remove ${contact.name}`}
                confirm={{ title: `Remove ${contact.name}?`, body: "They are taken off this client’s contacts.", confirmLabel: "Remove" }}
              >
                <Trash2 aria-hidden="true" />
              </ActionButton>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
