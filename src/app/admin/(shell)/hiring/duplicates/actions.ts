"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { answerDifferentPeople, answerSamePerson, askAgain, separate } from "@/services/duplicates";
import type { ActionResult } from "@/types/actions";

export async function samePersonAction(one: string, two: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, message: await answerSamePerson(actor, parseId(one), parseId(two)) };
  });
}

export async function differentPeopleAction(one: string, two: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await answerDifferentPeople(actor, parseId(one), parseId(two));
    return { ok: true, message: "Saved as two people. You won’t be asked again." };
  });
}

export async function askAgainAction(one: string, two: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await askAgain(actor, parseId(one), parseId(two));
    return { ok: true, message: "The answer is taken back." };
  });
}

export async function separateAction(joinedId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await separate(actor, parseId(joinedId));
    return { ok: true, message: "They are two applications again." };
  });
}
