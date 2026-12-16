import { ArrowRight, Mail, Phone, Trash2, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EnquiryControls } from "@/components/admin/inbox/EnquiryControls";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { ActionButton } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { enquiryStatusLabels } from "@/config/crm";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { listTeamOptions } from "@/services/admin-users";
import { getEnquiryDetail } from "@/services/enquiries";
import { addEnquiryNoteAction, convertEnquiryAction, deleteEnquiryAction, deleteEnquiryNoteAction } from "../actions";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[id]">) {
  const actor = await requirePermission("enquiries:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [detail, team] = await Promise.all([getEnquiryDetail(actor, id), listTeamOptions()]);
  if (!detail) notFound();
  const { enquiry, notes, activity } = detail;
  const canEdit = can(actor, "enquiries:edit");
  const canConvert = canEdit && can(actor, "leads:create");
  const reply = `mailto:${enquiry.email}?subject=${encodeURIComponent("Re: your enquiry to Wispa Digital")}`;

  return (
    <>
      <AdminPageHeader
        title={`Enquiry from ${enquiry.name}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusBadge status={enquiry.status} label={enquiryStatusLabels[enquiry.status]} />
            Received {formatDateTime(enquiry.createdAt)}
          </span>
        }
        back={{ href: "/admin/enquiries", label: "Enquiries" }}
        actions={
          <>
            <a href={reply} className={buttonClasses("secondary")}>
              <Mail aria-hidden="true" /> Reply by email
            </a>
            {enquiry.leadId ? (
              <Link href={`/admin/leads?open=${enquiry.leadId}`} className={buttonClasses("primary")}>
                Open the lead <ArrowRight aria-hidden="true" />
              </Link>
            ) : canConvert ? (
              <ActionButton
                action={convertEnquiryAction.bind(null, enquiry.id)}
                variant="primary"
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
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader title="Message" description={enquiry.serviceLabel ? `Looking for ${enquiry.serviceLabel}` : undefined} />
            <CardBody>
              {enquiry.message ? (
                <p className="text-[15px] leading-7 whitespace-pre-wrap text-ink-800">{enquiry.message}</p>
              ) : (
                <p className="text-sm text-ink-500">No message was written.</p>
              )}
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
