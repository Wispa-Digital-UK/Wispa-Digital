"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { StageContext } from "@/components/admin/ats/stage-context";
import { atsStages } from "@/config/ats";
import { useToast } from "@/hooks/useToast";
import { scheduleInterviewHref } from "@/lib/hiring-links";
import type { ApplicantStageProviderProps } from "@/types/admin";
import type { ActionResult } from "@/types/actions";
import type { ApplicationStatus } from "@/types/models/inbox";

const NOT_SAVED: ActionResult = { ok: false, message: "That wasn’t saved. Check your connection and try again." };

/**
 * Keeps an applicant's stage in one place, so the label, the stage buttons and the actions around it change together
 * the moment one is pressed, and all go back if it isn't saved. `stay` leaves the page as it is after a move, for
 * lists: nobody moves under the mouse until the list is next loaded.
 */
export function ApplicantStageProvider({ applicationId, name, status, changedAt, canSchedule = false, stay = false, children }: ApplicantStageProviderProps) {
  const router = useRouter();
  const toast = useToast();
  // The stage as last saved: from the server, or from a move made here since.
  const version = `${status} ${changedAt?.getTime() ?? ""}`;
  const [saved, setSaved] = useState({ version, status });
  if (saved.version !== version) setSaved({ version, status });
  const [shown, setShown] = useOptimistic(saved.status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const move = (to: ApplicationStatus, from?: ApplicationStatus) => {
    if (busy.current) return;
    busy.current = true;
    const before = saved.status;
    startTransition(async () => {
      setShown(to);
      const result = await setApplicationStatusAction(applicationId, to, from).catch(() => NOT_SAVED);
      busy.current = false;
      startTransition(() => {
        setError(result.ok ? null : result.message);
        if (result.ok) setSaved((current) => ({ ...current, status: to }));
      });
      if (!result.ok) {
        toast(result.message, "error");
        return;
      }
      if (to === "shortlisted" && before !== to) {
        // Taking back a decision needs its reason and its own permission, so only the open stages can be undone here.
        const undo = before === "new" || before === "interviewing" ? [{ label: "Undo", onSelect: () => move(before, "shortlisted") }] : [];
        const schedule = canSchedule ? [{ label: "Schedule interview", href: scheduleInterviewHref(applicationId) }] : [];
        toast(`${name} shortlisted`, "success", { actions: [...undo, ...schedule] });
      } else if (from === "shortlisted") {
        toast(`${name} is back in ${atsStages[to].label}`);
      }
      // Undone from another page: that page may list them.
      if (!stay || !mounted.current) router.refresh();
    });
  };

  return <StageContext value={{ status: shown, pending, error, move }}>{children}</StageContext>;
}
