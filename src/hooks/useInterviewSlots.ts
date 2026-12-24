"use client";

import { useEffect, useState } from "react";
import { interviewSlotsAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import type { InterviewSlots, UseInterviewSlotsOptions } from "@/types/hiring";

const idle: InterviewSlots = { status: "idle", slots: [] };
const loading: InterviewSlots = { status: "loading", slots: [] };

/**
 * Cal.com's free times for one day of a time zone, asked for while `enabled`. `attempt` asks again for the same day,
 * e.g. after a time was taken in the meantime.
 */
export function useInterviewSlots({ day, timeZone, enabled, interviewId, attempt = 0 }: UseInterviewSlotsOptions): InterviewSlots {
  const key = `${day}|${timeZone}|${attempt}`;
  const [answer, setAnswer] = useState<{ key: string; found: InterviewSlots } | null>(null);
  const known = answer?.key === key;

  useEffect(() => {
    if (!enabled || !day || known) return;
    let current = true;
    const settle = (found: InterviewSlots) => current && setAnswer({ key, found });
    interviewSlotsAction({ day, timeZone, interviewId }).then(
      (result) => settle(result.ok ? { status: "ready", slots: result.data ?? [] } : { status: "failed", slots: [], message: result.message }),
      () => settle({ status: "failed", slots: [], message: "Couldn’t reach Cal.com. Try again in a moment." }),
    );
    return () => {
      current = false;
    };
  }, [enabled, day, timeZone, interviewId, key, known]);

  if (known && answer) return answer.found;
  return enabled && day ? loading : idle;
}
