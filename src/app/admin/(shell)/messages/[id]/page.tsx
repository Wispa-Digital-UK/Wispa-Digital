import { FolderInput, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SelectField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { StaffMessageThread } from "@/components/admin/messages/StaffMessageThread";
import { StaffReplyForm } from "@/components/admin/messages/StaffReplyForm";
import { ThreadReadBeacon } from "@/components/portal/ThreadReadBeacon";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { toSelectOptions } from "@/lib/form-fields";
import { staffThreadHref } from "@/lib/projects";
import { idSchema } from "@/lib/validations/common";
import { getStaffThread } from "@/services/client-messages";
import { listProjectOptions } from "@/services/projects";
import { assignThreadAction, markStaffThreadReadAction, replyToThreadAction } from "../actions";

export const metadata: Metadata = { title: "Conversation" };

export default async function MessageThreadPage({ params }: PageProps<"/admin/messages/[id]">) {
  const actor = await requirePermission("messages:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const thread = await getStaffThread(actor, id);
  if (!thread) notFound();
  // A conversation in a project is read in that project's Inbox; this page is for the older ones without one.
  if (thread.projectId) redirect(staffThreadHref(thread.id, thread.projectId));
  const projects = can(actor, "messages:create") && can(actor, "projects:view") ? await listProjectOptions(actor, thread.clientId) : [];

  return (
    <>
      <ThreadReadBeacon threadId={thread.id} action={markStaffThreadReadAction} />
      <AdminPageHeader
        title={thread.subject}
        description={
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-4 text-ink-400" aria-hidden="true" />
            {can(actor, "clients:view") ? (
              <Link href={`/admin/clients/${thread.clientId}`} className="font-medium text-accent-700 hover:underline">
                {thread.clientName}
              </Link>
            ) : (
              thread.clientName
            )}
            <span className="text-ink-400">· not about one project yet</span>
          </span>
        }
        back={{ href: "/admin/messages?show=unassigned", label: "Unassigned conversations" }}
        actions={
          projects.length ? (
            <FormDialog
              action={assignThreadAction.bind(null, thread.id)}
              title="File under a project"
              description="It moves to that project’s Inbox, for the team and in the client’s portal."
              submitLabel="Move to project"
              triggerVariant="primary"
              trigger={<><FolderInput aria-hidden="true" /> File under a project</>}
            >
              <SelectField name="projectId" label="Project" options={toSelectOptions(projects)} emptyLabel="Choose a project" required />
            </FormDialog>
          ) : null
        }
      />
      <Card>
        <StaffMessageThread threadId={thread.id} messages={thread.messages} />
        {can(actor, "messages:create") ? (
          <CardBody className="border-t border-line">
            <StaffReplyForm action={replyToThreadAction.bind(null, thread.id)} />
          </CardBody>
        ) : (
          <CardHeader title="Read only" description="Your role can read client messages but not reply." />
        )}
      </Card>
    </>
  );
}
