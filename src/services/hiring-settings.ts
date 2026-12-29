import "server-only";
import { defaultLimits } from "@/config/hiring";
import { query, queryOne, transaction } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { HIRING_SETTINGS_TABLE } from "@/models/hiring";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import { STAGE_LIMITS, type HiringSettings } from "@/types/models/hiring";

/** The time limits and the job approval switch: as saved, or as they start. */
export async function getHiringSettings(client?: Queryable): Promise<HiringSettings> {
  const row = await queryOne<Record<string, number> & { job_approval: boolean }>(`select * from ${HIRING_SETTINGS_TABLE}`, [], client);
  if (!row) return { limits: defaultLimits, jobApproval: false };
  return {
    limits: Object.fromEntries(STAGE_LIMITS.map((limit) => [limit, row[`${limit}_days`]])) as HiringSettings["limits"],
    jobApproval: row.job_approval,
  };
}

export async function saveHiringSettings(actor: AdminActor, { limits, jobApproval }: HiringSettings): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const columns = STAGE_LIMITS.map((limit) => `${limit}_days`);
    await query(
      `insert into ${HIRING_SETTINGS_TABLE} (id, ${columns.join(", ")}, job_approval, updated_by)
       values (true, ${columns.map((_, index) => `$${index + 1}`).join(", ")}, $${columns.length + 1}, $${columns.length + 2})
       on conflict (id) do update set ${[...columns, "job_approval", "updated_by"].map((column) => `${column} = excluded.${column}`).join(", ")}, updated_at = now()`,
      [...STAGE_LIMITS.map((limit) => limits[limit]), jobApproval, actor.userId],
      client,
    );
    await logActivity(client, actor, { action: "update", entityType: "hiring_settings", entityId: "limits", summary: "Saved the hiring time limits and approvals" });
  });
}
