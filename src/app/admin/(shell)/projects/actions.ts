"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseFlag, parseId } from "@/lib/validations/actions";
import {
  deliverableSchema,
  documentSchema,
  meetingSchema,
  milestoneSchema,
  portalPermissionsSchema,
  projectContactSchema,
  projectSchema,
  projectUploadSchema,
  quickTaskSchema,
  staffThreadSchema,
  taskSchema,
  taskStatusSchema,
} from "@/lib/validations/projects";
import { calSlotQuerySchema } from "@/lib/validations/calcom";
import { listFreeSlots, syncProjectMeetings } from "@/services/cal-meetings";
import { startStaffThread } from "@/services/client-messages";
import { cancelMeeting, createMeeting, deleteMeeting, updateMeeting } from "@/services/meetings";
import { createMilestone, deleteMilestone, moveMilestone, setMilestoneDone, updateMilestone } from "@/services/milestones";
import { setPortalUserPermissions } from "@/services/portal-access";
import { addProjectContact, giveContactPortalAccess, removeProjectContact, setMainProjectContact } from "@/services/project-contacts";
import { sendProgressDigest } from "@/services/project-digest";
import {
  createDeliverable,
  createDocument,
  createProjectUpload,
  deleteDeliverable,
  deleteDocument,
  setDeliverableVisible,
  setDocumentVisible,
  updateDeliverable,
} from "@/services/project-files";
import { getProjectLink } from "@/services/project-links";
import { createProject, deleteProject, setProjectVisibility, startProject, updateProject } from "@/services/projects";
import { createTask, deleteTask, moveTask, quickAddTask, updateTask } from "@/services/tasks";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

// Projects are private: no public paths to revalidate. Form actions refresh the page they were sent from;
// button actions are refreshed by the button.

// --- Projects -----------------------------------------------------------------

export async function createProjectAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await createProject(actor, projectSchema.parse(formObject(formData)));
    redirect(`/admin/projects/${id}`);
  });
}

export async function updateProjectAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateProject(actor, parseId(id), projectSchema.parse(formObject(formData)));
    redirect(`/admin/projects/${id}`);
  });
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteProject(actor, parseId(id));
    return { ok: true, message: "Project deleted." };
  });
}

export async function setProjectVisibilityAction(id: string, visible: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setProjectVisibility(actor, parseId(id), visible);
    refresh();
    return { ok: true, message: visible ? "Shown in the client’s portal." : "Hidden from the client." };
  });
}

/** Starts a project for a client; it shows in their portal unless `visible` is false. */
export async function startClientProjectAction(clientId: string, visible: unknown = true): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await startProject(actor, { clientId: parseId(clientId) }, visible !== false);
    redirect(`/admin/projects/${id}?started=1`);
  });
}

/** Starts a project for a lead, making it a client first; it shows in their portal unless `visible` is false. */
export async function startLeadProjectAction(leadId: string, visible: unknown = true): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await startProject(actor, { leadId: parseId(leadId) }, visible !== false);
    redirect(`/admin/projects/${id}?started=1`);
  });
}

// --- Tasks --------------------------------------------------------------------

export async function createTaskAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createTask(actor, parseId(projectId), taskSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Task added." };
  });
}

export async function quickAddTaskAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { title, status } = quickTaskSchema.parse(formObject(formData));
    await quickAddTask(actor, parseId(projectId), title, status);
    refresh();
    return { ok: true, message: "Task added." };
  });
}

export async function updateTaskAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateTask(actor, parseId(id), taskSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Task saved." };
  });
}

export async function moveTaskAction(id: string, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveTask(actor, parseId(id), taskStatusSchema.parse(status));
    return { ok: true };
  });
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteTask(actor, parseId(id));
    return { ok: true, message: "Task deleted." };
  });
}

// --- Milestones ---------------------------------------------------------------

export async function createMilestoneAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createMilestone(actor, parseId(projectId), milestoneSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Milestone added." };
  });
}

export async function updateMilestoneAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateMilestone(actor, parseId(id), milestoneSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Milestone saved." };
  });
}

export async function setMilestoneDoneAction(id: string, done: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setMilestoneDone(actor, parseId(id), parseFlag(done));
    return { ok: true, message: done ? "Milestone done." : "Milestone reopened." };
  });
}

export async function moveMilestoneAction(id: string, direction: "up" | "down"): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveMilestone(actor, parseId(id), direction === "up" ? "up" : "down");
    return { ok: true };
  });
}

export async function deleteMilestoneAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteMilestone(actor, parseId(id));
    return { ok: true, message: "Milestone deleted." };
  });
}

// --- Meetings -----------------------------------------------------------------

export async function createMeetingAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const added = await createMeeting(actor, parseId(projectId), meetingSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: added === "cal" ? "Booked on Cal.com. The client gets the invite with the Google Meet link." : "Meeting added." };
  });
}

/** The free times on one day, for the slot picker in "Schedule meeting". */
export async function calSlotsAction(day: string, timeZone: string): Promise<ActionResult<string[]>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const query = calSlotQuerySchema.parse({ day, timeZone });
    return { ok: true, data: await listFreeSlots(actor, query.day, query.timeZone) };
  });
}

export async function updateMeetingAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateMeeting(actor, parseId(id), meetingSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Meeting saved." };
  });
}

export async function deleteMeetingAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteMeeting(actor, parseId(id));
    return { ok: true, message: "Meeting deleted." };
  });
}

export async function cancelMeetingAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await cancelMeeting(actor, parseId(id));
    return { ok: true, message: "Meeting cancelled." };
  });
}

/** Pulls the project's bookings from the Cal.com API, for any a webhook missed. */
export async function syncCalMeetingsAction(projectId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const changed = await syncProjectMeetings(actor, parseId(projectId));
    return { ok: true, message: changed ? `Synced: ${changed} new or changed ${changed === 1 ? "meeting" : "meetings"}.` : "Already up to date." };
  });
}

// --- Files --------------------------------------------------------------------

/** Where the browser uploads a deliverable or document: a one-time URL in the client's folder. */
export async function requestProjectUploadAction(projectId: string, input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { kind, filename } = projectUploadSchema.parse(input);
    return { ok: true, data: await createProjectUpload(actor, parseId(projectId), kind, filename) };
  });
}

export async function createDeliverableAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createDeliverable(actor, parseId(projectId), deliverableSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Deliverable added." };
  });
}

export async function updateDeliverableAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateDeliverable(actor, parseId(id), deliverableSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Deliverable saved." };
  });
}

export async function setDeliverableVisibleAction(id: string, visible: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setDeliverableVisible(actor, parseId(id), parseFlag(visible));
    return { ok: true };
  });
}

export async function deleteDeliverableAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteDeliverable(actor, parseId(id));
    return { ok: true, message: "Deliverable deleted." };
  });
}

export async function createDocumentAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createDocument(actor, parseId(projectId), documentSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Document uploaded." };
  });
}

export async function setDocumentVisibleAction(id: string, visible: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setDocumentVisible(actor, parseId(id), parseFlag(visible));
    return { ok: true };
  });
}

export async function deleteDocumentAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteDocument(actor, parseId(id));
    return { ok: true, message: "Document deleted." };
  });
}

// --- Contacts -----------------------------------------------------------------

export async function addProjectContactAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await addProjectContact(actor, parseId(projectId), projectContactSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Added to the project." };
  });
}

export async function setMainContactAction(projectId: string, contactId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setMainProjectContact(actor, parseId(projectId), parseId(contactId));
    return { ok: true, message: "Main contact changed." };
  });
}

export async function removeProjectContactAction(projectId: string, contactId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await removeProjectContact(actor, parseId(projectId), parseId(contactId));
    return { ok: true, message: "Taken off the project." };
  });
}

export async function giveContactPortalAccessAction(projectId: string, contactId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invite = await giveContactPortalAccess(actor, parseId(projectId), parseId(contactId));
    return {
      ok: true,
      message: invite.emailed
        ? `Invite emailed to ${invite.email}.`
        : `Login made for ${invite.email}. Email isn’t set up, so copy their link from the client’s Portal access card.`,
    };
  });
}

/** What a contact's portal login may do. Their client is read from the project, never from the browser. */
export async function setPortalPermissionsAction(projectId: string, userId: string, permissions: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const project = await getProjectLink(actor, parseId(projectId));
    if (!project) return { ok: false, message: "That project no longer exists." };
    await setPortalUserPermissions(actor, project.clientId, parseId(userId), portalPermissionsSchema.parse(permissions));
    return { ok: true, message: "Portal permissions saved." };
  });
}

// --- Messages and email -----------------------------------------------------------

export async function startProjectThreadAction(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await startStaffThread(actor, parseId(projectId), staffThreadSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Message sent to the client." };
  });
}

export async function sendDigestAction(projectId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const to = await sendProgressDigest(actor, parseId(projectId));
    return {
      ok: true,
      message: to
        ? `Progress digest emailed to ${to} and posted in the client's portal.`
        : "Progress digest posted in the client's portal. Their main contact turned progress emails off, so no email went.",
    };
  });
}
