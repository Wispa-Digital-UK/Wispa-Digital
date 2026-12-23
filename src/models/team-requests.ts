import { photoUrl } from "@/lib/profile-photo";
import type { ClientTeamRequest, PortalTeammate, PortalTeammateRow, TeamRequest, TeamRequestRow } from "@/types/models/team-requests";

export const TEAM_REQUESTS_TABLE = "team_member_requests";

export const toTeamRequest = (row: TeamRequestRow): TeamRequest => ({
  id: row.id,
  clientId: row.client_id,
  clientName: row.client_name,
  name: row.name,
  email: row.email,
  jobTitle: row.job_title,
  relationship: row.relationship,
  permissions: row.permissions,
  status: row.status,
  reason: row.reason,
  requestedByName: row.requested_by_name,
  decidedByName: row.decided_by_name,
  decidedAt: row.decided_at?.toISOString() ?? null,
  createdAt: row.created_at.toISOString(),
});

/** Strips what only the team sees: who asked and who decided. */
export const toClientTeamRequest = (request: TeamRequest): ClientTeamRequest => ({
  id: request.id,
  name: request.name,
  email: request.email,
  jobTitle: request.jobTitle,
  relationship: request.relationship,
  permissions: request.permissions,
  status: request.status,
  reason: request.reason,
  createdAt: request.createdAt,
});

export const toPortalTeammate = (row: PortalTeammateRow, userId: string): PortalTeammate => ({
  name: row.name,
  email: row.email,
  jobTitle: row.job_title,
  photo: photoUrl("/portal/photos", row.user_id, row.image),
  permissions: row.permissions,
  status: row.status,
  isYou: row.user_id === userId,
});
