import "server-only";
import { projectStatusLabels } from "@/config/portal";
import { RECENT_PROGRESS_DAYS, UPCOMING_MEETINGS_SHOWN } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, progressDigestEmail } from "@/lib/email";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { digestNotice } from "@/lib/progress-digest";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE } from "@/models/crm";
import { DELIVERABLES_TABLE, MILESTONES_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { MEETINGS_TABLE, PROJECT_CONTACTS_TABLE } from "@/models/projects";
import { logActivity } from "@/services/activity-log";
import { emailWanted, sendLoggedEmail } from "@/services/emails";
import { notifyClient } from "@/services/notifications";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor } from "@/types/auth";
import type { ProjectStatus } from "@/types/models/portal";
import type { DigestPreview, ProgressDigest } from "@/types/services";

/**
 * The progress digest: a short, client-safe email about where a project is up to, sent on request from its Audit
 * tab to the main contact (or the client's own email). It reads only what the portal would show the client.
 */

async function readDigest(projectId: string): Promise<{ digest: ProgressDigest; to: DigestPreview["to"]; clientId: string }> {
  const project = await queryOne<{
    name: string;
    status: ProjectStatus;
    progress: number;
    due_date: string | null;
    client_id: string;
    to_name: string | null;
    to_email: string | null;
  }>(
    `select p.name, p.status, p.progress, p.due_date::text as due_date, p.client_id,
       coalesce(main.name, c.name) as to_name, coalesce(main.email, c.email) as to_email
     from ${PROJECTS_TABLE} p
     join ${CLIENTS_TABLE} c on c.id = p.client_id
     left join lateral (
       select cc.name, cc.email from ${PROJECT_CONTACTS_TABLE} pc join ${CLIENT_CONTACTS_TABLE} cc on cc.id = pc.contact_id
       where pc.project_id = p.id and pc.is_main and cc.email is not null
     ) main on true
     where p.id = $1`,
    [projectId],
  );
  if (!project) throw new NotFoundError();
  const [done, next, awaiting, meetings] = await Promise.all([
    query<{ title: string; description: string | null }>(
      `select title, description from ${MILESTONES_TABLE} where project_id = $1 and client_visible and completed_at > now() - make_interval(days => $2) order by completed_at`,
      [projectId, RECENT_PROGRESS_DAYS],
    ),
    queryOne<{ title: string; due_date: string | null }>(
      `select title, due_date::text as due_date from ${MILESTONES_TABLE} where project_id = $1 and client_visible and completed_at is null
       order by position, due_date nulls last limit 1`,
      [projectId],
    ),
    query<{ title: string }>(`select title from ${DELIVERABLES_TABLE} where project_id = $1 and client_visible and status = 'awaiting_approval' order by due_date nulls last`, [projectId]),
    query<{ title: string; starts_at: Date }>(
      `select title, starts_at from ${MEETINGS_TABLE} where project_id = $1 and status = 'scheduled' and starts_at > now() order by starts_at limit $2`,
      [projectId, UPCOMING_MEETINGS_SHOWN],
    ),
  ]);
  return {
    clientId: project.client_id,
    to: project.to_email ? { name: project.to_name ?? project.to_email, email: project.to_email } : null,
    digest: {
      projectId,
      projectName: project.name,
      statusLabel: projectStatusLabels[project.status],
      progress: project.progress,
      dueDate: project.due_date,
      done,
      next: next ? { title: next.title, dueDate: next.due_date } : null,
      awaitingYou: awaiting.map((row) => row.title),
      meetings: meetings.map((row) => ({ title: row.title, startsAt: row.starts_at })),
    },
  };
}

/** What the digest would say and who it would go to, for the Audit tab's preview. */
export async function previewProgressDigest(actor: AdminActor, projectId: string): Promise<DigestPreview> {
  assertCan(actor, "projects:view");
  const [{ digest, to }, sender] = await Promise.all([readDigest(projectId), getBillingSender()]);
  const message = progressDigestEmail(to?.email ?? "", to?.name ?? "there", digest, actor.name, sender);
  return { to, subject: message.subject, text: message.text };
}

/**
 * Emails the digest through Resend, logs it on the project and tells the client's portal logins too, so the update is
 * in their portal as well as their inbox. When the main contact turned progress emails off in their portal, it is only
 * posted there. Returns who the email went to, or null when it wasn't emailed.
 */
export async function sendProgressDigest(actor: AdminActor, projectId: string): Promise<string | null> {
  assertCan(actor, "projects:edit");
  if (!canSendEmail()) throw new ConflictError("Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the environment.");
  const [{ digest, to, clientId }, sender] = await Promise.all([readDigest(projectId), getBillingSender()]);
  if (!to) throw new ConflictError("Nobody on this project has an email address. Add a main contact on the Contacts tab.");
  const wanted = await emailWanted(clientId, to.email, "progress");
  if (wanted) {
    const sent = await sendLoggedEmail(actor, "digest", progressDigestEmail(to.email, to.name, digest, actor.name, sender), { projectId, clientId });
    if (!sent) throw new ConflictError("Resend couldn’t send it. The attempt is on the Emails tab; check the address and try again.");
  }
  await transaction(async (client) => {
    const summary = wanted ? `Sent a progress digest to ${to.email}` : `Posted a progress digest in the portal (${to.email} turned progress emails off)`;
    await logActivity(client, actor, { action: "send", entityType: "project", entityId: projectId, projectId, summary });
    await notifyClient(client, clientId, { type: "system", title: `Progress update: ${digest.projectName}`, message: digestNotice(digest), link: `/portal/projects/${projectId}` }, projectId);
  });
  return wanted ? to.email : null;
}
