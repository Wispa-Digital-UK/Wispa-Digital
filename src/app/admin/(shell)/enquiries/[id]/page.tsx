import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionButton } from "@/components/admin/row-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getEnquiry } from "@/services/enquiries";
import { deleteEnquiryAction, setEnquiryStatusAction } from "../actions";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[id]">) {
  const actor = await requirePermission("inbox:manage");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const enquiry = await getEnquiry(actor, id);
  if (!enquiry) notFound();
  const handled = enquiry.status === "handled";

  return (
    <>
      <AdminPageHeader
        title={`Enquiry from ${enquiry.name}`}
        description={<StatusBadge status={enquiry.status} />}
        back={{ href: "/admin/enquiries", label: "Enquiries" }}
        actions={
          <>
            <a href={`mailto:${enquiry.email}?subject=${encodeURIComponent("Re: your enquiry to Wispa Digital")}`} className={buttonClasses("primary")}>
              <Mail aria-hidden="true" /> Reply by email
            </a>
            <ActionButton action={setEnquiryStatusAction.bind(null, enquiry.id, handled ? "new" : "handled")} size="md">
              {handled ? "Mark as new" : "Mark handled"}
            </ActionButton>
            <ActionButton
              action={deleteEnquiryAction.bind(null, enquiry.id)}
              size="md"
              variant="ghost"
              redirectTo="/admin/enquiries"
              confirm={{ title: "Delete this enquiry?", body: "The message will be permanently deleted." }}
            >
              Delete
            </ActionButton>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader title="Message" />
          <CardBody>
            {enquiry.message ? (
              <p className="text-[15px] leading-7 whitespace-pre-wrap text-ink-800">{enquiry.message}</p>
            ) : (
              <p className="text-sm text-ink-500">No message was written.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-ink-500">Email</dt>
                <dd>
                  <a href={`mailto:${enquiry.email}`} className="text-accent-700 hover:underline">
                    {enquiry.email}
                  </a>
                </dd>
              </div>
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
              <div>
                <dt className="text-xs text-ink-500">Looking for</dt>
                <dd className="text-ink-900">{enquiry.serviceLabel ?? "Not specified"}</dd>
              </div>
              {enquiry.timing ? (
                <div>
                  <dt className="text-xs text-ink-500">Timing</dt>
                  <dd className="text-ink-900">{enquiry.timing}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-ink-500">Received</dt>
                <dd className="text-ink-900">{formatDateTime(enquiry.createdAt)}</dd>
              </div>
              {handled ? (
                <div>
                  <dt className="text-xs text-ink-500">Handled</dt>
                  <dd className="text-ink-900">
                    {formatDateTime(enquiry.handledAt)}
                    {enquiry.handledByName ? ` by ${enquiry.handledByName}` : ""}
                  </dd>
                </div>
              ) : null}
            </dl>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
