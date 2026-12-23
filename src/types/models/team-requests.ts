import type { PortalUserStatus } from "@/types/models/portal";
import type { PortalPermission } from "@/types/models/projects";

/*
 * A client asking for someone to be added to their portal. The team decides; approving creates the login and
 * sends a set-password link. Staff see everything; the portal sees its own requests without who decided.
 */

export const TEAM_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type TeamRequestStatus = (typeof TEAM_REQUEST_STATUSES)[number];

export const TEAM_RELATIONSHIPS = ["team_member", "partner", "stakeholder"] as const;
export type TeamRelationship = (typeof TEAM_RELATIONSHIPS)[number];

export interface TeamRequestRow {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  email: string;
  job_title: string | null;
  relationship: TeamRelationship;
  permissions: PortalPermission[];
  status: TeamRequestStatus;
  reason: string | null;
  requested_by_name: string | null;
  decided_by_name: string | null;
  decided_at: Date | null;
  created_at: Date;
}

export interface TeamRequest {
  id: string;
  clientId: string;
  clientName: string;
  name: string;
  email: string;
  jobTitle: string | null;
  relationship: TeamRelationship;
  /** What the client asked for; the team picks the final permissions when approving. */
  permissions: PortalPermission[];
  status: TeamRequestStatus;
  /** Why it was turned down. */
  reason: string | null;
  requestedByName: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  createdAt: string;
}

/** A request as the portal shows it. */
export interface ClientTeamRequest {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  relationship: TeamRelationship;
  /** What they asked for, so a turned-down request can be sent again as it was. */
  permissions: PortalPermission[];
  status: TeamRequestStatus;
  reason: string | null;
  createdAt: string;
}

export interface PortalTeammateRow {
  user_id: string;
  name: string;
  email: string;
  job_title: string | null;
  image: string | null;
  permissions: PortalPermission[];
  status: PortalUserStatus;
}

/** One of the client's portal logins, as their colleagues see it. */
export interface PortalTeammate {
  name: string;
  email: string;
  jobTitle: string | null;
  photo: string | null;
  /** What they can use besides seeing the projects. */
  permissions: PortalPermission[];
  status: PortalUserStatus;
  isYou: boolean;
}

export interface ClientTeam {
  members: PortalTeammate[];
  requests: ClientTeamRequest[];
  /** Logins plus open requests, against the limit. */
  used: number;
  limit: number;
}
