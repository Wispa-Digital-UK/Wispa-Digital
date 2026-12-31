import { CalendarPlus, Eye, FilePlus2, ListPlus, MessageSquarePlus, Pencil, Plus, Rocket, Trash2, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { TeamRequestList } from "@/components/admin/crm/TeamRequestList";
import { ViewSwitch } from "@/components/admin/crm/ViewSwitch";
import { EmailComposer } from "@/components/admin/email/EmailComposer";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { StaffMessageThread } from "@/components/admin/messages/StaffMessageThread";
import { StaffReplyForm } from "@/components/admin/messages/StaffReplyForm";
import { StaffThreadList } from "@/components/admin/messages/StaffThreadList";
import { ThreadDrawer } from "@/components/admin/messages/ThreadDrawer";
import { DeliverableFields } from "@/components/admin/projects/DeliverableFields";
import { DeliverableTable } from "@/components/admin/projects/DeliverableTable";
import { DigestCard } from "@/components/admin/projects/DigestCard";
import { DocumentFields } from "@/components/admin/projects/DocumentFields";
import { DocumentTable } from "@/components/admin/projects/DocumentTable";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { MeetingBookingCard } from "@/components/admin/projects/MeetingBookingCard";
import { MeetingFields } from "@/components/admin/projects/MeetingFields";
import { MeetingList } from "@/components/admin/projects/MeetingList";
import { MilestoneFields } from "@/components/admin/projects/MilestoneFields";
import { MilestoneList } from "@/components/admin/projects/MilestoneList";
import { ProjectContactsList } from "@/components/admin/projects/ProjectContactsList";
import { ProjectOverview } from "@/components/admin/projects/ProjectOverview";
import { ProjectTabs } from "@/components/admin/projects/ProjectTabs";
import { TaskBoard } from "@/components/admin/projects/TaskBoard";
import { TaskList } from "@/components/admin/projects/TaskList";
import { ThreadReadBeacon } from "@/components/portal/ThreadReadBeacon";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { AUDIT_PAGE_SIZE, projectHealthHints, projectHealthLabels, projectHealthTones } from "@/config/projects";
import { canSendEmail } from "@/lib/email";
import { NotFoundError } from "@/lib/errors";
import { toSelectOptions } from "@/lib/form-fields";
import { can } from "@/lib/permissions";
import { projectTabHref } from "@/lib/projects";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { projectTabSchema, taskFiltersSchema } from "@/lib/validations/projects";
import { listProjectActivity } from "@/services/activity-log";
import { listTeamOptions } from "@/services/admin-users";
import { canBookOnCal, getProjectBooking } from "@/services/cal-meetings";
import { getStaffThread, listStaffThreads } from "@/services/client-messages";
import { listEmails } from "@/services/emails";
import { listProjectMeetings } from "@/services/meetings";
import { listMilestones } from "@/services/milestones";
import { listAddableContacts, listProjectContacts } from "@/services/project-contacts";
import { previewProgressDigest } from "@/services/project-digest";
import { listProjectDeliverables, listProjectDocuments } from "@/services/project-files";
import { getProject, getProjectSummary } from "@/services/projects";
import { listProjectTasks } from "@/services/tasks";
import { listTeamRequests } from "@/services/team-requests";
import { TASK_STATUSES, type ProjectTab } from "@/types/models/projects";
import type { ReactNode } from "react";
import {
  addProjectContactAction,
  createDeliverableAction,
  createDocumentAction,
  createMeetingAction,
  createMilestoneAction,
  deleteProjectAction,
  quickAddTaskAction,
  setProjectVisibilityAction,
  startProjectThreadAction,
} from "../actions";
import { markStaffThreadReadAction, replyToThreadAction } from "../../messages/actions";

export const metadata: Metadata = { title: "Project" };

/** Conversations shown on one page of a project's Inbox. */
const INBOX_PAGE_SIZE = 20;

/**
 * A project's workspace: the header with its health and quick actions, then one of six tabs. Only the open tab's
 * data is read, so a busy project's page stays quick. Older tab names in links land on the tab that took them over.
 */
export default async function ProjectPage({ params, searchParams }: PageProps<"/admin/projects/[id]">) {
  const actor = await requirePermission("projects:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const query = singleParams(await searchParams);
  const [project, summary] = await Promise.all([
    getProject(actor, id),
    // A missing project is a 404; anything else is a real error.
    getProjectSummary(actor, id).catch((error: unknown) => {
      if (error instanceof NotFoundError) return null;
      throw error;
    }),
  ]);
  if (!project || !summary) notFound();

  const access = {
    edit: can(actor, "projects:edit"),
    tasks: can(actor, "tasks:view"),
    messages: can(actor, "messages:view"),
    files: can(actor, "deliverables:view"),
    email: can(actor, "projects:edit") && canSendEmail(),
  };
  const calBooks = access.edit && canBookOnCal();
  const tab: ProjectTab = projectTabSchema.parse(query.tab);
  const tabHref = (to: ProjectTab, extra?: Record<string, string | undefined>) => projectTabHref(id, to, extra);

  let content: ReactNode = null;

  if (tab === "overview") {
    const [milestones, meetings, activity] = await Promise.all([listMilestones(actor, id), listProjectMeetings(actor, id), listProjectActivity(id, 1, 5)]);
    content = <ProjectOverview project={project} summary={summary} milestones={milestones} meetings={meetings} activity={activity.items} />;
  }

  if (tab === "board") {
    const filters = taskFiltersSchema.parse(query);
    const view = query.view === "list" ? "list" : "board";
    const [board, team, milestones] = await Promise.all([
      access.tasks ? listProjectTasks(actor, id, filters) : null,
      access.tasks ? listTeamOptions() : [],
      listMilestones(actor, id),
    ]);
    const filterHref = (next: Partial<Record<"assignee" | "priority" | "overdue", string>>) => tabHref("board", { view: view === "list" ? "list" : undefined, ...next });
    const filtered = Boolean(filters.assignee || filters.priority || filters.overdue);
    content = (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        {board ? (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <FilterTabs
                className="border-0 p-0 sm:p-0"
                label="Filter tasks"
                tabs={[
                  { label: "All", href: filterHref({}), active: !filtered },
                  { label: "Mine", href: filterHref({ assignee: "me" }), active: filters.assignee === "me" },
                  { label: "Overdue", href: filterHref({ overdue: "1" }), active: Boolean(filters.overdue) },
                  { label: "Urgent", href: filterHref({ priority: "urgent" }), active: filters.priority === "urgent" },
                  { label: "High", href: filterHref({ priority: "high" }), active: filters.priority === "high" },
                ]}
              />
              <ViewSwitch
                view={view}
                hrefs={{
                  board: tabHref("board", { assignee: filters.assignee, priority: filters.priority, overdue: filters.overdue }),
                  list: tabHref("board", { view: "list", assignee: filters.assignee, priority: filters.priority, overdue: filters.overdue }),
                }}
              />
            </div>
            {view === "board" ? (
              <TaskBoard
                projectId={id}
                board={board}
                canEdit={can(actor, "tasks:edit")}
                canCreate={can(actor, "tasks:create")}
                canDelete={can(actor, "tasks:delete")}
                options={{ team, milestones: milestones.map((milestone) => ({ value: milestone.id, label: milestone.title })) }}
                openTaskId={idSchema.safeParse(query.task).success ? query.task : undefined}
              />
            ) : (
              <Card className="overflow-hidden">
                <TaskList
                  title="Tasks"
                  tasks={TASK_STATUSES.flatMap((status) => board[status])}
                  empty={<EmptyState title={filtered ? "No tasks match" : "No tasks yet"} description="Add tasks from the board view." />}
                />
              </Card>
            )}
          </div>
        ) : null}
        <Card>
          <CardHeader
            title="Milestones"
            description="The big steps of the project. Progress and status follow them: the first one done starts the project, the last one completes it."
            actions={
              access.edit ? (
                <FormDialog action={createMilestoneAction.bind(null, id)} title="New milestone" submitLabel="Add milestone" trigger={<><Plus aria-hidden="true" /> Add milestone</>}>
                  <MilestoneFields />
                </FormDialog>
              ) : null
            }
          />
          <CardBody>
            <MilestoneList milestones={milestones} canEdit={access.edit} />
          </CardBody>
        </Card>
      </div>
    );
  }

  if (tab === "files") {
    const [deliverables, documents] = await Promise.all([access.files ? listProjectDeliverables(actor, id) : null, listProjectDocuments(actor, id)]);
    const canPublish = can(actor, "deliverables:publish");
    content = (
      <div className="grid gap-6">
        {deliverables ? (
          <Card className="overflow-hidden">
            {can(actor, "deliverables:create") ? (
              <CardHeader
                title="Deliverables"
                description="What the client signs off. Set one to Submitted and show it in the portal to ask for their approval."
                actions={
                  <FormDialog action={createDeliverableAction.bind(null, id)} title="New deliverable" submitLabel="Add deliverable" size="lg" trigger={<><FilePlus2 aria-hidden="true" /> Add deliverable</>}>
                    <DeliverableFields projectId={id} canPublish={canPublish} />
                  </FormDialog>
                }
              />
            ) : null}
            <DeliverableTable
              title="Deliverables"
              deliverables={deliverables}
              access={{ edit: can(actor, "deliverables:edit"), publish: canPublish, delete: can(actor, "deliverables:delete") }}
              empty={<EmptyState title="No deliverables yet" description="Add designs, builds and reports the client needs to approve." />}
            />
          </Card>
        ) : null}
        <Card className="overflow-hidden">
          <CardHeader
            title="Documents"
            description={
              project.clientVisible
                ? "Contracts, briefs and reports. Shown ones appear on the client’s Documents page, and files the client shares from there are marked From client."
                : "Contracts, briefs and reports. The project is hidden from the client, so none of these reach their Documents page yet."
            }
            actions={
              access.edit ? (
                <FormDialog action={createDocumentAction.bind(null, id)} title="Upload a document" submitLabel="Upload" trigger={<><Plus aria-hidden="true" /> Upload document</>}>
                  <DocumentFields projectId={id} />
                </FormDialog>
              ) : null
            }
          />
          <DocumentTable documents={documents} canEdit={access.edit} />
        </Card>
      </div>
    );
  }

  if (tab === "meetings") {
    const [meetings, booking] = await Promise.all([listProjectMeetings(actor, id), getProjectBooking(actor, id)]);
    content = (
      <div className="grid gap-6">
        <MeetingBookingCard projectId={id} booking={booking} canEdit={access.edit} />
        <Card>
          <CardHeader
            title="Meetings"
            description="Calls with the client: Cal.com bookings arrive here by themselves, and the team can add others by hand."
            actions={
              access.edit ? (
                <FormDialog action={createMeetingAction.bind(null, id)} title="Schedule a meeting" submitLabel="Add meeting" trigger={<><CalendarPlus aria-hidden="true" /> Schedule meeting</>}>
                  <MeetingFields calBooks={calBooks} />
                </FormDialog>
              ) : null
            }
          />
          <CardBody>
            <MeetingList meetings={meetings} canEdit={access.edit} />
          </CardBody>
        </Card>
      </div>
    );
  }

  if (tab === "inbox") {
    const page = parsePage(query.page);
    const openId = access.messages && idSchema.safeParse(query.thread).success ? query.thread : undefined;
    const [threads, open, emails] = await Promise.all([
      access.messages ? listStaffThreads(actor, { project: id }, page, INBOX_PAGE_SIZE) : null,
      openId ? getStaffThread(actor, openId) : null,
      listEmails(actor, { kind: "project", id }, 20),
    ]);
    const thread = open?.projectId === id ? open : null;
    content = (
      <div className="grid gap-6">
        {threads ? (
          <Card className="overflow-hidden">
            <CardHeader
              title="Conversations"
              description={
                project.clientVisible
                  ? "Everything said with the client about this project, from their portal or started here."
                  : "The project is hidden from the client, so they don’t see these conversations or get told about them until you show it."
              }
              actions={
                can(actor, "messages:create") ? (
                  <FormDialog
                    action={startProjectThreadAction.bind(null, id)}
                    title="New message to the client"
                    description="It shows in their portal and they’re told by email."
                    submitLabel="Send message"
                    size="lg"
                    triggerVariant="primary"
                    trigger={<><MessageSquarePlus aria-hidden="true" /> New message</>}
                  >
                    <TextField name="subject" label="Subject" required maxLength={160} autoComplete="off" />
                    <TextareaField name="body" label="Message" required rows={6} maxLength={5000} />
                  </FormDialog>
                ) : null
              }
            />
            <StaffThreadList threads={threads.items} hideClient hideProject empty="No conversations on this project yet." />
            <Pagination page={threads.page} pageSize={threads.pageSize} total={threads.total} hrefFor={(p) => tabHref("inbox", { page: p > 1 ? String(p) : undefined })} />
          </Card>
        ) : null}
        <Card>
          <CardHeader title="Email log" description="What was emailed about this project: messages, deliverables and progress digests." />
          <CardBody>
            <EmailHistory emails={emails} empty="No emails about this project yet." />
          </CardBody>
        </Card>
        {thread ? (
          <ThreadDrawer key={thread.id} title={thread.subject} closeHref={tabHref("inbox", { page: page > 1 ? String(page) : undefined })}>
            <ThreadReadBeacon threadId={thread.id} action={markStaffThreadReadAction} />
            <StaffMessageThread threadId={thread.id} messages={thread.messages} />
            {can(actor, "messages:create") ? (
              <div className="border-t border-line px-5 py-5">
                <StaffReplyForm action={replyToThreadAction.bind(null, thread.id)} />
              </div>
            ) : (
              <p className="border-t border-line px-5 py-4 text-sm text-ink-500">Your role can read client messages but not reply.</p>
            )}
          </ThreadDrawer>
        ) : null}
      </div>
    );
  }

  if (tab === "people") {
    const page = parsePage(query.page);
    const canClients = can(actor, "clients:view");
    const [contacts, addable, requests, activity, preview] = await Promise.all([
      listProjectContacts(actor, id),
      access.edit ? listAddableContacts(actor, id) : [],
      canClients ? listTeamRequests(actor, project.clientId) : null,
      listProjectActivity(id, page, AUDIT_PAGE_SIZE),
      previewProgressDigest(actor, id),
    ]);
    content = (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-6">
          <Card>
            <CardHeader
              title="Client contacts"
              description="The client’s people on this project and what each can do in the portal. The main contact gets project emails and the progress digest."
              actions={
                access.edit && addable.length ? (
                  <FormDialog action={addProjectContactAction.bind(null, id)} title="Add a contact" submitLabel="Add to project" trigger={<><UserPlus aria-hidden="true" /> Add contact</>}>
                    <SelectField name="contactId" label="Person" options={toSelectOptions(addable)} emptyLabel="Choose someone" required />
                    <SwitchField name="isMain" label="Main contact" description="Project emails and the progress digest go to them." />
                  </FormDialog>
                ) : access.edit && canClients ? (
                  <Link href={`/admin/clients/${project.clientId}`} className="text-[13px] font-medium text-accent-700 hover:underline">
                    Add people on the client’s page
                  </Link>
                ) : null
              }
            />
            <CardBody>
              <ProjectContactsList projectId={id} contacts={contacts} canEdit={access.edit} canManageLogins={can(actor, "clients:edit")} />
            </CardBody>
          </Card>
          {requests ? (
            <Card id="team-requests">
              <CardHeader title="Team member requests" description={`People ${project.clientName} asked to add to their portal. Approving sends them a set-password link.`} />
              <CardBody>
                <TeamRequestList requests={requests} canEdit={can(actor, "clients:edit")} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="History" description="Everything done on this project, by the team and by the client." />
            <CardBody>
              <ActivityTimeline entries={activity.items} empty="Nothing has happened on this project yet." />
            </CardBody>
            <Pagination page={activity.page} pageSize={activity.pageSize} total={activity.total} hrefFor={(p) => tabHref("people", { page: p > 1 ? String(p) : undefined })} />
          </Card>
        </div>
        <DigestCard projectId={id} preview={preview} canSend={access.email} />
      </div>
    );
  }

  const tabs = [
    { tab: "overview" as const },
    { tab: "board" as const, count: access.tasks ? summary.openTasks : summary.milestones - summary.milestonesDone, alert: access.tasks && summary.overdueTasks > 0 },
    { tab: "files" as const, count: summary.files, alert: summary.changesRequested > 0 },
    { tab: "meetings" as const, count: summary.upcomingMeetings },
    { tab: "inbox" as const, count: access.messages ? summary.unreadThreads : 0, alert: access.messages && summary.awaitingReply > 0 },
    { tab: "people" as const, count: summary.teamRequests || summary.contacts, alert: summary.teamRequests > 0 },
  ];

  return (
    <>
      <AdminPageHeader
        title={project.name}
        back={{ href: "/admin/projects", label: "Projects" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/clients/${project.clientId}`} className="font-medium text-ink-700 hover:text-accent-700 hover:underline">
              {project.clientName}
            </Link>
            <Badge tone={projectStatusTones[project.status]} dot>
              {projectStatusLabels[project.status]}
            </Badge>
            {project.health ? (
              <span title={projectHealthHints[project.health]}>
                <Badge tone={projectHealthTones[project.health]}>{projectHealthLabels[project.health]}</Badge>
              </span>
            ) : null}
            {project.clientVisible ? null : (
              <>
                <Badge>Hidden from the client</Badge>
                {access.edit ? (
                  <ActionButton action={setProjectVisibilityAction.bind(null, id, true)} variant="ghost" size="sm">
                    <Eye aria-hidden="true" /> Show to client
                  </ActionButton>
                ) : null}
              </>
            )}
          </span>
        }
        actions={
          <>
            {access.email && summary.recipient ? (
              <EmailComposer
                recipient={{
                  owner: { kind: "project", id, contactId: summary.recipient.contactId ?? undefined },
                  to: summary.recipient.email,
                  name: summary.recipient.name,
                  subject: `${project.name}: an update`,
                }}
                label="Email client"
              />
            ) : null}
            {access.edit ? (
              <Link href={`/admin/projects/${id}/edit`} className={buttonClasses("secondary")}>
                <Pencil aria-hidden="true" /> Edit
              </Link>
            ) : null}
            {access.edit ? (
              <FormDialog action={createMeetingAction.bind(null, id)} title="Schedule a meeting" submitLabel="Add meeting" trigger={<><CalendarPlus aria-hidden="true" /> Meeting</>}>
                <MeetingFields calBooks={calBooks} />
              </FormDialog>
            ) : null}
            {can(actor, "tasks:create") ? (
              <FormDialog
                action={quickAddTaskAction.bind(null, id)}
                title="Quick add a task"
                description="It lands in To do. Open it on the board for the details."
                submitLabel="Add task"
                triggerVariant="primary"
                trigger={<><ListPlus aria-hidden="true" /> Quick add</>}
              >
                <input type="hidden" name="status" value="todo" />
                <TextField name="title" label="Task" required maxLength={200} autoComplete="off" />
              </FormDialog>
            ) : null}
            {can(actor, "projects:delete") ? (
              <ActionButton
                action={deleteProjectAction.bind(null, id)}
                variant="ghost"
                size="md"
                ariaLabel={`Delete ${project.name}`}
                redirectTo="/admin/projects"
                confirm={{
                  title: `Delete ${project.name}?`,
                  body: "Its tasks, milestones, meetings and deliverables (with their files) go with it. Documents and conversations stay with the client.",
                  confirmLabel: "Delete project",
                }}
              >
                <Trash2 aria-hidden="true" />
              </ActionButton>
            ) : null}
          </>
        }
      />
      {query.started === "1" ? (
        <p className="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-accent-50/70 px-4 py-3 text-[13px] text-ink-700 ring-1 ring-accent-200 ring-inset">
          <Rocket className="size-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="flex-1">
            {project.clientVisible
              ? "Project started and shown in the client’s portal: meetings, messages and shared files reach them from now on."
              : "Project started. It’s hidden from the client until you show it."}
          </span>
          {access.edit ? (
            <Link href={`/admin/projects/${id}/edit`} className="font-medium text-accent-700 hover:underline">
              Name it and add the details
            </Link>
          ) : null}
        </p>
      ) : null}
      <ProjectTabs projectId={id} current={tab} tabs={tabs} />
      {content}
    </>
  );
}
