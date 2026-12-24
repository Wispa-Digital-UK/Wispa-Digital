"use client";

import { useEffect, useState } from "react";
import { interviewSlotsAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import type { InterviewSlots, UseInterviewSlotsOptions } from "@/types/hiring";

const idle: InterviewSlots = { status: "idle", slots: [] };
const loading: InterviewSlots = { status: "loading", slots: [] };

const nobody: string[] = [];

/**
 * One day's times in a time zone, the booked ones marked, asked for while `enabled`. `attempt` asks again for the same
 * day, e.g. after a time was taken in the meantime.
 */
export function useInterviewSlots({ day, timeZone, cal, participantIds = nobody, duration, enabled, interviewId, attempt = 0 }: UseInterviewSlotsOptions): InterviewSlots {
  // Cal.com's event sets its own length, so changing the length there asks nothing new.
  const length = cal ? undefined : duration;
  const key = [day, timeZone, cal, participantIds.join(), length, attempt].join("|");
  const [answer, setAnswer] = useState<{ key: string; found: InterviewSlots } | null>(null);
  const known = answer?.key === key;

  useEffect(() => {
    if (!enabled || !day || known) return;
    let current = true;
    const settle = (found: InterviewSlots) => current && setAnswer({ key, found });
    interviewSlotsAction({ day, timeZone, cal, participantIds, duration: length, interviewId }).then(
      (result) => settle(result.ok ? { status: "ready", slots: result.data ?? [] } : { status: "failed", slots: [], message: result.message }),
      () => settle({ status: "failed", slots: [], message: "Couldn’t load the times. Try again in a moment." }),
    );
    return () => {
      current = false;
    };
  }, [enabled, day, timeZone, cal, participantIds, length, interviewId, key, known]);

  if (known && answer) return answer.found;
  return enabled && day ? loading : idle;
}
