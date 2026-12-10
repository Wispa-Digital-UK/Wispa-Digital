import "server-only";
import { cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { TEAM_MEMBERS_TABLE, toTeamMember } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { MoveDirection } from "@/types/common";
import type { TeamMember, TeamMemberRow } from "@/types/models/content";
import type { EntityOption } from "@/types/services";
import type { TeamMemberInput } from "@/types/validations";

const ENTITY = "team_member";

export async function listPublishedTeam(): Promise<TeamMember[]> {
  "use cache";
  cacheTag(cacheTags.team);
  const rows = await query<TeamMemberRow>(`select * from ${TEAM_MEMBERS_TABLE} where is_published order by sort_order, name`);
  return rows.map(toTeamMember);
}

export async function listTeam(_actor: AdminActor): Promise<TeamMember[]> {
  const rows = await query<TeamMemberRow>(`select * from ${TEAM_MEMBERS_TABLE} order by sort_order, name`);
  return rows.map(toTeamMember);
}

export async function listAuthorOptions(_actor: AdminActor): Promise<EntityOption[]> {
  const rows = await query<{ id: string; name: string; role: string }>(`select id, name, role from ${TEAM_MEMBERS_TABLE} order by name`);
  return rows.map((row) => ({ id: row.id, label: `${row.name} (${row.role})` }));
}

export async function getTeamMember(_actor: AdminActor, id: string): Promise<TeamMember | null> {
  const row = await queryOne<TeamMemberRow>(`select * from ${TEAM_MEMBERS_TABLE} where id = $1`, [id]);
  return row ? toTeamMember(row) : null;
}

const values = (input: TeamMemberInput) => [
  input.name,
  input.role,
  jsonb(input.photo),
  input.bio,
  input.linkedinUrl,
  input.isPublished,
];

export async function createTeamMember(actor: AdminActor, input: TeamMemberInput): Promise<TeamMember> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const sortOrder = await nextSortOrder(client, TEAM_MEMBERS_TABLE);
    const row = await queryOne<TeamMemberRow>(
      `insert into ${TEAM_MEMBERS_TABLE} (name, role, photo, bio, linkedin_url, is_published, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7) returning *`,
      [...values(input), sortOrder],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added team member “${row.name}”` });
    return toTeamMember(row);
  });
}

export async function updateTeamMember(actor: AdminActor, id: string, input: TeamMemberInput): Promise<TeamMember> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const row = await queryOne<TeamMemberRow>(
      `update ${TEAM_MEMBERS_TABLE} set name = $1, role = $2, photo = $3, bio = $4, linkedin_url = $5, is_published = $6
       where id = $7 returning *`,
      [...values(input), id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated team member “${row.name}”` });
    return toTeamMember(row);
  });
}

const tableOptions = { table: TEAM_MEMBERS_TABLE, entityType: ENTITY, labelColumn: "name" } as const;

export const deleteTeamMember = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: false });
export const moveTeamMember = (actor: AdminActor, id: string, direction: MoveDirection) => moveItem(actor, id, direction, tableOptions);
export const setTeamMemberPublished = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_published" });
