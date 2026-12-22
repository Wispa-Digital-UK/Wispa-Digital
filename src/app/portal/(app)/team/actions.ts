"use server";

import { refresh } from "next/cache";
import { PORTAL_TEAM_REQUEST_LIMIT } from "@/config/portal";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { takeToken } from "@/lib/rate-limit";
import { teamRequestSchema } from "@/lib/validations/portal";
import { portalPermissionsSchema } from "@/lib/validations/projects";
import { requestTeamMember } from "@/services/team-requests";
import type { ActionResult, ActionState } from "@/types/actions";

/** Asks the team to add someone to the portal. Nothing is created until the team approves it. */
export async function requestTeamMemberAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    if (!takeToken(`portal-team:${actor.userId}`, PORTAL_TEAM_REQUEST_LIMIT, 60 * 60_000)) {
      return { ok: false, message: "You’ve sent a few requests already. Please try again in an hour." };
    }
    const input = teamRequestSchema.parse(formObject(formData));
    await requestTeamMember(actor, input, portalPermissionsSchema.parse(formData.getAll("permissions")));
    refresh();
    return { ok: true, message: "Request submitted. Admin approval pending." };
  });
}
