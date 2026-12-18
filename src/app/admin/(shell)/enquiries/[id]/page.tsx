import { ArrowRight, FilePlus2, Mail, Phone, Trash2, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmailComposer } from "@/components/admin/email/EmailComposer";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { AttachmentList } from "@/components/admin/inbox/AttachmentList";
import { EnquiryControls } from "@/components/admin/inbox/EnquiryControls";
import { QuoteBriefCard } from "@/components/admin/inbox/QuoteBriefCard";
import { ScreenNotice } from "@/components/admin/inbox/ScreenNotice";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { ActionButton } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { enquiryStatusLabels } from "@/config/crm";
import { canSendEmail } from "@/lib/email";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { listTeamOptions } from "@/services/admin-users";
import { listEmails } from "@/services/emails";
import { getEnquiryDetail } from "@/services/enquiries";
import { addEnquiryNoteAction, convertEnquiryAction, deleteEnquiryAction, deleteEnquiryNoteAction, proposeFromEnquiryAction } from "../actions";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[id]">) {
  const actor = await requirePermission("enquiries:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [detail, team, emails] = await Promise.all([getEnquiryDetail(actor, id), listTeamOptions(), listEmails(actor, { kind: "enquiry", id })]);
  if (!detail) notFound();
  const { enquiry, notes, activity, attachments } = detail;
  const canEdit = can(actor, "enquiries:edit");
  const canConvert = canEdit && can(actor, "leads:create");
  const canPropose = can(actor, "proposals:create") && (enquiry.leadId !== null || canConvert);
  const quote = enquiry.source === "quote";
  const proposalHref = `/admin/proposals/new?enquiry=${enquiry.id}`;
  const replySubject = `Re: your ${quote ? "quote request" : "enquiry"} to Wispa Digital`;
  const reply = `mailto:${enquiry.email}?subject=${encodeURIComponent(replySubject)}`;

  return (
    <>
      <AdminPageHeader
        title={quote ? `Quote request from ${enquiry.name}` : `Enquiry from ${enquiry.name}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusBadge status={enquiry.status} label={enquiryStatusLabels[enquiry.status]} />
            {enquiry.reference} · Received {formatDateTime(enquiry.createdAt)}
          </span>
        }
        back={{ href: "/admin/enquiries", label: "Enquiries" }}
        actions={
          <>
            {canEdit && canSendEmail() ? (
              <EmailComposer
                recipient={{ owner: { kind: "enquiry", id: enquiry.id }, to: enquiry.email, name: enquiry.name, subject: replySubject }}
                label="Reply by email"
              />
            ) : (
              <a href={reply} className={buttonClasses("secondary")}>
                <Mail aria-hidden="true" /> Reply by email
              </a>
            )}
            {enquiry.leadId ? (
              <Link href={`/admin/leads?open=${enquiry.leadId}`} className={buttonClasses(canPropose ? "secondary" : "primary")}>
                Open the lead <ArrowRight aria-hidden="true" />
              </Link>
            ) : canConvert ? (
              <ActionButton
                action={convertEnquiryAction.bind(null, enquiry.id)}
                variant={canPropose ? "secondary" : "primary"}
                size="md"
                confirm={{
                  title: `Make ${enquiry.name} a lead?`,
                  body: "A lead is added to the pipeline with their details and message, and this enquiry moves to in progress.",
                  confirmLabel: "Convert to lead",
                }}
              >
                <UserPlus aria-hidden="true" /> Convert to lead
              </ActionButton>
            ) : null}
            {canPropose ? (
              enquiry.leadId ? (
                <Link href={proposalHref} className={buttonClasses("primary")}>
                  <FilePlus2 aria-hidden="true" /> Create proposal
                </Link>
              ) : (
                <ActionButton
                  action={proposeFromEnquiryAction.bind(null, enquiry.id)}
                  variant="primary"
                  size="md"
                  confirm={{
                    title: `Write a proposal for ${enquiry.name}?`,
                    body: "They’re added to the pipeline as a lead first. Then a draft opens with their request filled in, ready to price.",
                    confirmLabel: "Create proposal",
                  }}
                >
                  <FilePlus2 aria-hidden="true" /> Create proposal
                </ActionButton>
              )
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-6">
          {enquiry.status === "spam" && enquiry.screenNote ? <ScreenNotice enquiryId={enquiry.id} note={enquiry.screenNote} canEdit={canEdit} /> : null}
          {quote ? <QuoteBriefCard enquiry={enquiry} context="enquiry" /> : null}
          <Card>
            <CardHeader title="Message" description={enquiry.serviceLabel && !quote ? `Looking for ${enquiry.serviceLabel}` : undefined} />
            <CardBody>
              {enquiry.message ? (
                <p className="text-[15px] leading-7 whitespace-pre-wrap text-ink-800">{enquiry.message}</p>
              ) : (
                <p className="text-sm text-ink-500">No message was written.</p>
              )}
            </CardBody>
          </Card>
          {attachments.length ? (
            <Card>
              <CardHeader title="Attachments" description={`${attachments.length} ${attachments.length === 1 ? "file" : "files"} sent with the ${quote ? "request" : "enquiry"}`} />
              <CardBody>
                <AttachmentList enquiryId={enquiry.id} attachments={attachments} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Emails" description={emails.length ? "Sent from the admin, newest first" : undefined} />
            <CardBody>
              <EmailHistory emails={emails} empty={canSendEmail() ? "Nothing sent yet. Reply by email sends from here and logs it." : "Email isn’t set up yet, so replies go from your own mail app."} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Team notes" description={notes.length ? `${notes.length} so far` : "Only the team sees these."} />
            <CardBody>
              <NoteList notes={notes} actorId={actor.userId} canDeleteAny={actor.role === "admin"} deleteAction={deleteEnquiryNoteAction} />
              {canEdit ? <NoteForm action={addEnquiryNoteAction.bind(null, enquiry.id)} placeholder="Log a reply, a call or what happens next…" /> : null}
              {!canEdit && notes.length === 0 ? <p className="text-sm text-ink-500">No notes yet.</p> : null}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <ActivityTimeline entries={activity} empty="Nothing has happened to this enquiry yet." />
            </CardBody>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader title="Handling" />
            <CardBody className="grid gap-4">
              <EnquiryControls key={`${enquiry.status}-${enquiry.assignedTo}`} enquiryId={enquiry.id} status={enquiry.status} assignedTo={enquiry.assignedTo} team={team} disabled={!canEdit} />
              {enquiry.statusChangedAt ? (
                <p className="text-xs text-ink-500">
                  Status changed {formatDateTime(enquiry.statusChangedAt)}
                  {enquiry.statusChangedByName ? ` by ${enquiry.statusChangedByName}` : ""}
                </p>
              ) : null}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Sender" />
            <CardBody>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-ink-500">Email</dt>
                  <dd>
                    <a href={reply} className="text-accent-700 hover:underline">
                      {enquiry.email}
                    </a>
                  </dd>
                </div>
                {enquiry.phone ? (
                  <div>
                    <dt className="text-xs text-ink-500">Phone</dt>
                    <dd>
                      <a href={`tel:${enquiry.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-accent-700 hover:underline">
                        <Phone className="size-3.5" aria-hidden="true" /> {enquiry.phone}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {enquiry.company ? (
                  <div>
                    <dt className="text-xs text-ink-500">Company</dt>
                    <dd className="text-ink-900">{enquiry.company}</dd>
                  </div>
                ) : null}
                {enquiry.website ? (
                  <div>
                    <dt className="text-xs text-ink-500">Website</dt>
                    <dd className="break-all">
                      <a href={externalHref(enquiry.website)} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-700 hover:underline">
                        {enquiry.website}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {enquiry.timing ? (
                  <div>
                    <dt className="text-xs text-ink-500">Timing</dt>
                    <dd className="text-ink-900">{enquiry.timing}</dd>
                  </div>
                ) : null}
              </dl>
            </CardBody>
          </Card>
          {can(actor, "enquiries:delete") ? (
            <ActionButton
              action={deleteEnquiryAction.bind(null, enquiry.id)}
              variant="ghost"
              size="sm"
              redirectTo="/admin/enquiries"
              className="justify-self-start text-danger-600/80 hover:bg-danger-50 hover:text-danger-600"
              confirm={{ title: "Delete this enquiry?", body: "The message and its notes will be permanently deleted." }}
            >
              <Trash2 aria-hidden="true" /> Delete enquiry
            </ActionButton>
          ) : null}
        </div>
      </div>
    </>
  );
}
