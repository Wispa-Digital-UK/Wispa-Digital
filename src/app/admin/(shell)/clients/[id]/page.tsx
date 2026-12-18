import { FilePlus2, FileText, Globe, Mail, MapPin, Pencil, Phone, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { InvoicesTable } from "@/components/admin/billing/InvoicesTable";
import { ProposalsTable } from "@/components/admin/billing/ProposalsTable";
import { ClientContacts } from "@/components/admin/crm/ClientContacts";
import { PortalAccessList } from "@/components/admin/crm/PortalAccessList";
import { EmailComposer } from "@/components/admin/email/EmailComposer";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { ActionButton } from "@/components/admin/row-actions";
import { ClientContactForm } from "@/components/forms/ClientContactForm";
import { PortalInviteForm } from "@/components/forms/PortalInviteForm";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { clientHealthLabels, clientHealthTones, clientStatusLabels, leadStages } from "@/config/crm";
import { formatPounds } from "@/lib/billing";
import { canSendEmail } from "@/lib/email";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getClientDetail } from "@/services/clients";
import { listEmails } from "@/services/emails";
import { listPortalLogins } from "@/services/portal-access";
import { addClientNoteAction, deleteClientAction, deleteClientNoteAction, invitePortalUserAction } from "../actions";

export const metadata: Metadata = { title: "Client" };

export default async function ClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  const actor = await requirePermission("clients:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [detail, emails, logins] = await Promise.all([getClientDetail(actor, id), listEmails(actor, { kind: "client", id }), listPortalLogins(actor, id)]);
  if (!detail) notFound();
  const { client, contacts, notes, leads, proposals, invoices, activity } = detail;
  const canEdit = can(actor, "clients:edit");

  const figures = [
    { label: "Paid to date", value: formatPounds(client.revenue) },
    { label: "Owed now", value: formatPounds(client.outstanding) },
    { label: "Won leads", value: formatMoney(client.wonValue || null) },
  ];

  return (
    <>
      <AdminPageHeader
        title={client.name}
        description={client.company ?? undefined}
        back={{ href: "/admin/clients", label: "Clients" }}
        actions={
          <>
            {canEdit && client.email && canSendEmail() ? (
              <EmailComposer
                recipient={{ owner: { kind: "client", id }, to: client.email, name: client.name, subject: "A note from Wispa Digital" }}
                label="Email"
              />
            ) : null}
            {canEdit ? (
              <Link href={`/admin/clients/${id}/edit`} className={buttonClasses("secondary")}>
                <Pencil aria-hidden="true" /> Edit
              </Link>
            ) : null}
            {can(actor, "proposals:create") ? (
              <Link href={`/admin/proposals/new?client=${id}`} className={buttonClasses("secondary")}>
                <FilePlus2 aria-hidden="true" /> New proposal
              </Link>
            ) : null}
            {can(actor, "invoices:create") ? (
              <Link href={`/admin/invoices/new?client=${id}`} className={buttonClasses("primary")}>
                <FileText aria-hidden="true" /> New invoice
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="px-5 py-4">
          <p className="text-[13px] text-ink-500">Status and health</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={client.status === "active" ? "success" : "neutral"} dot>
              {clientStatusLabels[client.status]}
            </Badge>
            <Badge tone={clientHealthTones[client.health]}>{clientHealthLabels[client.health]}</Badge>
          </div>
        </Card>
        {figures.map((figure) => (
          <Card key={figure.label} className="px-5 py-4">
            <p className="text-[13px] text-ink-500">{figure.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink-950 tabular-nums">{figure.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-6">
          {can(actor, "invoices:view") ? (
            <Card className="overflow-hidden">
              <InvoicesTable
                title="Invoices"
                invoices={invoices}
                hideCustomer
                access={{ send: can(actor, "invoices:edit"), markPaid: can(actor, "invoices:edit") }}
                empty={<EmptyState title="No invoices yet" description="Create one, or turn an accepted proposal into an invoice." />}
              />
            </Card>
          ) : null}
          {can(actor, "proposals:view") ? (
            <Card className="overflow-hidden">
              <ProposalsTable
                title="Proposals"
                proposals={proposals}
                hideCustomer
                access={{ send: can(actor, "proposals:edit"), duplicate: can(actor, "proposals:create"), invoice: can(actor, "invoices:create") }}
                empty={<EmptyState title="No proposals yet" description="Write one to price new work for this client." />}
              />
            </Card>
          ) : null}
          {can(actor, "leads:view") && leads.length ? (
            <Card>
              <CardHeader title="Leads" description="The opportunities that became this client." />
              <CardBody>
                <ul className="divide-y divide-line">
                  {leads.map((lead) => (
                    <li key={lead.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <Link href={`/admin/leads?open=${lead.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-ink-950 hover:text-accent-700">
                        {lead.name}
                      </Link>
                      <span className="text-sm text-ink-600 tabular-nums">{formatMoney(lead.budget)}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", leadStages[lead.stage].chip)}>
                        {leadStages[lead.stage].label}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Emails" description={emails.length ? "Replies, proposals and invoices sent from the admin" : undefined} />
            <CardBody>
              <EmailHistory emails={emails} empty={canSendEmail() ? "Nothing sent yet. Email, proposals and invoices sent from here are logged." : "Email isn’t set up yet, so nothing is sent from the admin."} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Notes" description="Private to your team." />
            <CardBody>
              <NoteList notes={notes} actorId={actor.userId} canDeleteAny={actor.role === "admin"} deleteAction={deleteClientNoteAction} />
              {canEdit ? <NoteForm action={addClientNoteAction.bind(null, id)} /> : notes.length ? null : <p className="text-sm text-ink-500">No notes yet.</p>}
            </CardBody>
          </Card>
        </div>

        <aside className="grid gap-4" aria-label="About this client">
          <Card>
            <CardHeader title="Details" />
            <CardBody className="space-y-2.5 text-sm">
              {client.email ? (
                <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-accent-700 hover:underline">
                  <Mail className="size-4 shrink-0 text-ink-400" aria-hidden="true" /> {client.email}
                </a>
              ) : null}
              {client.phone ? (
                <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 text-ink-800 hover:underline">
                  <Phone className="size-4 shrink-0 text-ink-400" aria-hidden="true" /> {client.phone}
                </a>
              ) : null}
              {client.website ? (
                <a href={externalHref(client.website)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-ink-800 hover:underline">
                  <Globe className="size-4 shrink-0 text-ink-400" aria-hidden="true" /> {client.website.replace(/^https?:\/\//, "")}
                </a>
              ) : null}
              {client.address ? (
                <p className="flex items-start gap-2 whitespace-pre-line text-ink-800">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" /> {client.address}
                </p>
              ) : null}
              {!client.email && !client.phone && !client.website && !client.address ? <p className="text-ink-500">No contact details yet.</p> : null}
              <p className="border-t border-line pt-2.5 text-xs text-ink-500">Client since {formatDate(client.createdAt)}</p>
              {client.notes ? <p className="whitespace-pre-line text-ink-700">{client.notes}</p> : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Contacts" description="The people you deal with there." />
            <CardBody className="space-y-5">
              <ClientContacts contacts={contacts} canEdit={canEdit} />
              {canEdit ? (
                <div className="border-t border-line pt-5">
                  <ClientContactForm clientId={id} />
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Portal access" description="Who at this client can sign in to their portal." />
            <CardBody className="space-y-5">
              <PortalAccessList clientId={id} logins={logins} canEdit={canEdit} />
              {canEdit ? (
                <div className="border-t border-line pt-5">
                  <PortalInviteForm
                    action={invitePortalUserAction.bind(null, id)}
                    defaultName={logins.length ? undefined : client.name}
                    defaultEmail={logins.length ? undefined : (client.email ?? undefined)}
                  />
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="History" />
            <CardBody>
              <ActivityTimeline entries={activity} empty="Nothing has happened yet." />
            </CardBody>
          </Card>

          {can(actor, "clients:delete") ? (
            <Card>
              <CardBody>
                <ActionButton
                  action={deleteClientAction.bind(null, id)}
                  variant="ghost"
                  size="sm"
                  redirectTo="/admin/clients"
                  confirm={{
                    title: `Delete ${client.name}?`,
                    body: "Their contacts and notes go too. Clients with invoices can’t be deleted: mark them inactive instead.",
                    confirmLabel: "Delete",
                  }}
                >
                  <Trash2 aria-hidden="true" /> Delete client
                </ActionButton>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
