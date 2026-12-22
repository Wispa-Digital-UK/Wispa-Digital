import type { ProjectAlert, TaskMove } from "@/types/admin";
import { TASK_STATUSES, type Project, type ProjectSummary, type ProjectTab, type TaskBoard } from "@/types/models/projects";

/** A tab of a project's workspace, with any extra query (e.g. a task to open). */
export function projectTabHref(projectId: string, tab: ProjectTab, extra: Record<string, string | undefined> = {}): string {
  const query = new URLSearchParams();
  if (tab !== "overview") query.set("tab", tab);
  for (const [key, value] of Object.entries(extra)) if (value) query.set(key, value);
  return `/admin/projects/${projectId}${query.size ? `?${query}` : ""}`;
}

/** Where staff open a conversation: in its project's Inbox, or on its own page when it has no project (older ones). */
export function staffThreadHref(threadId: string, projectId: string | null): string {
  return projectId ? projectTabHref(projectId, "inbox", { thread: threadId }) : `/admin/messages/${threadId}`;
}

/** The board as it looks once a card has moved: it lands at the bottom of its new column, as it will on the server. */
export function moveTaskOnBoard(board: TaskBoard, { id, to }: TaskMove): TaskBoard {
  const from = TASK_STATUSES.find((status) => board[status].some((task) => task.id === id));
  if (!from || from === to) return board;
  const task = board[from].find((item) => item.id === id);
  if (!task) return board;
  const moved = { ...task, status: to, overdue: to === "done" ? false : task.overdue };
  return { ...board, [from]: board[from].filter((item) => item.id !== id), [to]: [...board[to], moved] };
}

/** "3 of 5 done" for a checklist, or null when it has none. */
export function checklistCount(items: { done: boolean }[]): string | null {
  if (!items.length) return null;
  return `${items.filter((item) => item.done).length}/${items.length}`;
}

/** Whole minutes between two times, for a meeting's length. */
export function minutesBetween(start: Date, end: Date): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000);
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** What needs the team on a project, most urgent first: each links to the tab where it's fixed. */
export function projectAlerts(project: Project, summary: ProjectSummary, today = new Date().toISOString().slice(0, 10)): ProjectAlert[] {
  const id = project.id;
  const alerts: ProjectAlert[] = [];
  const running = project.status === "planning" || project.status === "active";
  if (running && project.dueDate && project.dueDate < today) alerts.push({ label: "The project is past its due date", href: projectTabHref(id, "overview"), tone: "danger" });
  if (summary.overdueTasks) alerts.push({ label: `${plural(summary.overdueTasks, "task is", "tasks are")} overdue`, href: projectTabHref(id, "board", { overdue: "1" }), tone: "danger" });
  if (summary.changesRequested) alerts.push({ label: `The client asked for changes on ${plural(summary.changesRequested, "deliverable", "deliverables")}`, href: projectTabHref(id, "files"), tone: "warning" });
  if (summary.awaitingReply) alerts.push({ label: `The client is waiting for a reply in ${plural(summary.awaitingReply, "conversation", "conversations")}`, href: projectTabHref(id, "inbox"), tone: "warning" });
  else if (summary.unreadThreads) alerts.push({ label: `${plural(summary.unreadThreads, "unread message", "unread messages")} from the client`, href: projectTabHref(id, "inbox"), tone: "accent" });
  if (summary.teamRequests) alerts.push({ label: `The client asked to add ${plural(summary.teamRequests, "person", "people")} to their portal`, href: projectTabHref(id, "people"), tone: "accent" });
  if (running && !summary.contacts) alerts.push({ label: "Nobody from the client is on this project", href: projectTabHref(id, "people"), tone: "warning" });
  return alerts;
}
