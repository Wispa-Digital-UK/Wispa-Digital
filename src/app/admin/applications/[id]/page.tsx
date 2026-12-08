import { Download, Mail } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActionButton } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { formatDateTime } from "@/lib/utils";
import { getApplication, getApplicationCvUrl } from "@/services/careers";
import { deleteApplicationAction, setApplicationStatusAction } from "../actions";

export const metadata: Metadata = { title: "Application" };

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  const actor = await requirePermission("inbox:manage");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const application = await getApplication(actor, id);
  if (!application) notFound();
  const cvUrl = await getApplicationCvUrl(actor, application).catch(() => null);
  const reviewed = application.status === "reviewed";

  return (
    <>
      <AdminPageHeader
        title={application.name}
        description={
          <>
            Applied for <strong>{application.jobTitle}</strong> · <StatusBadge status={application.status} />
          </>
        }
        back={{ href: "/admin/applications", label: "Applications" }}
        actions={
          <>
            {cvUrl ? (
              <a href={cvUrl} className={buttonClasses("primary")} rel="noreferrer">
                <Download aria-hidden="true" /> Download CV
              </a>
            ) : null}
            <a href={`mailto:${application.email}`} className={buttonClasses("secondary")}>
              <Mail aria-hidden="true" /> Email
            </a>
            <ActionButton action={setApplicationStatusAction.bind(null, application.id, reviewed ? "new" : "reviewed")} size="md">
              {reviewed ? "Mark as new" : "Mark reviewed"}
            </ActionButton>
            <ActionButton
              action={deleteApplicationAction.bind(null, application.id)}
              size="md"
              variant="ghost"
              redirectTo="/admin/applications"
              confirm={{ title: "Delete this application?", body: "The application and its CV will be permanently deleted." }}
            >
              Delete
            </ActionButton>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader title="Cover letter" />
          <CardBody>
            {application.coverLetter ? (
              <p className="text-[15px] leading-7 whitespace-pre-wrap text-ink-800">{application.coverLetter}</p>
            ) : (
              <p className="text-sm text-ink-500">No cover letter provided.</p>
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
                  <a href={`mailto:${application.email}`} className="text-accent-700 hover:underline">
                    {application.email}
                  </a>
                </dd>
              </div>
              {application.phone ? (
                <div>
                  <dt className="text-xs text-ink-500">Phone</dt>
                  <dd className="text-ink-900">{application.phone}</dd>
                </div>
              ) : null}
              {application.portfolioUrl ? (
                <div>
                  <dt className="text-xs text-ink-500">Portfolio</dt>
                  <dd>
                    <a href={application.portfolioUrl} target="_blank" rel="noreferrer noopener" className="break-all text-accent-700 hover:underline">
                      {application.portfolioUrl}
                    </a>
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-ink-500">CV</dt>
                <dd className="text-ink-900">{application.cvFilename ?? "Not attached"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Received</dt>
                <dd className="text-ink-900">{formatDateTime(application.createdAt)}</dd>
              </div>
              {reviewed ? (
                <div>
                  <dt className="text-xs text-ink-500">Reviewed</dt>
                  <dd className="text-ink-900">
                    {formatDateTime(application.reviewedAt)}
                    {application.reviewedByName ? ` by ${application.reviewedByName}` : ""}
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
