"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction, undoStageAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { StageContext } from "@/components/admin/ats/stage-context";
import { ReasonDialog } from "@/components/admin/hiring/ReasonDialog";
import { atsStages, stageEmails } from "@/config/ats";
import { useToast } from "@/hooks/useToast";
import { placeOf } from "@/lib/ats";
import { askWhy, backStages, needsReason, nextStages } from "@/lib/decisions";
import { emailCandidateHref, scheduleInterviewHref } from "@/lib/hiring-links";
import type { AskedMove, ApplicantStageProviderProps } from "@/types/admin";
import type { ActionResult } from "@/types/actions";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { ToastAction } from "@/types/ui";

const NOT_SAVED: ActionResult<never> = { ok: false, message: "That wasn’t saved. Check your connection and try again." };

/**
 * Keeps an applicant's stage in one place, so the label, the stage buttons and the actions around it change together
 * the moment one is pressed, and all go back if it isn't saved. A move that needs a reason asks for it first. `stay`
 * leaves the page as it is after a move, for lists: nobody moves under the mouse until the list is next loaded.
 */
export function ApplicantStageProvider({ application, canSchedule = false, stay = false, children }: ApplicantStageProviderProps) {
  const { id: applicationId, name, status, suggestion, statusChangedAt: changedAt } = application;
  const router = useRouter();
  const toast = useToast();
  // The stage as last saved: from the server, or from a move made here since.
  const version = `${status} ${changedAt?.getTime() ?? ""}`;
  const [saved, setSaved] = useState({ version, place: placeOf(application) });
  if (saved.version !== version) setSaved({ version, place: placeOf(application) });
  const [shown, setShown] = useOptimistic(saved.place.status);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<AskedMove | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** Shows `to` at once and keeps it if `work` saves. */
  const save = (to: ApplicationStatus, work: () => Promise<ActionResult<unknown>>, done: () => void, refused?: (result: ActionResult<unknown> & { ok: false }) => boolean) => {
    if (busy.current) return;
    busy.current = true;
    startTransition(async () => {
      setShown(to);
      const result = await work().catch(() => NOT_SAVED);
      busy.current = false;
      startTransition(() => {
        setError(result.ok ? null : result.message);
        if (result.ok) {
          setSaved((current) => ({ ...current, place: { status: to, cameFrom: current.place.status, hired: false } }));
          setAsked(null);
        }
      });
      if (!result.ok) {
        if (!refused?.(result)) toast(result.message, "error");
        return;
      }
      done();
      // Undone from another page: that page may list them.
      if (!stay || !mounted.current) router.refresh();
    });
  };

  const ask = (to: ApplicationStatus) => askWhy([{ name, status: saved.place.status, suggestion }], to);

  const undo = (to: ApplicationStatus) =>
    save(
      to,
      () => undoStageAction(applicationId, to),
      () => toast(`${name} is back in ${atsStages[to].label}`),
    );

  const decide = (to: ApplicationStatus, from?: ApplicationStatus, reason?: string) => {
    const before = saved.place.status;
    save(
      to,
      () => setApplicationStatusAction(applicationId, to, from, reason),
      () => {
        if (before === to) return;
        const actions: ToastAction[] = before === "rejected" ? [] : [{ label: "Undo", onSelect: () => undo(before) }];
        if (to === "shortlisted" && canSchedule) actions.push({ label: "Schedule interview", href: scheduleInterviewHref(applicationId) });
        const email = stageEmails[to];
        if (email) actions.push({ label: email.offer, href: emailCandidateHref(applicationId, email.template) });
        toast(to === "rejected" ? `${name} rejected. No email was sent.` : `${name} moved to ${atsStages[to].label}`, "success", { actions });
      },
      (result) => {
        // The suggestion changed since the page was opened, so the reason wasn't asked for here.
        if (!result.fieldErrors?.reason || reason) return false;
        setAsked({ ...ask(to), from, against: 1 });
        return true;
      },
    );
  };

  const move = (to: ApplicationStatus, from?: ApplicationStatus) => {
    if (busy.current || saved.place.status === to) return;
    setError(null);
    if (needsReason(suggestion, saved.place.status, to)) setAsked({ ...ask(to), from });
    else decide(to, from);
  };

  const place = shown === saved.place.status ? saved.place : { status: shown, cameFrom: saved.place.status, hired: false };
  return (
    <StageContext value={{ status: shown, suggestion, pending, error, next: nextStages(place), back: backStages(place), move }}>
      {children}
      <ReasonDialog asked={asked} pending={pending} error={error} onCancel={() => setAsked(null)} onConfirm={(reason) => asked && decide(asked.to, asked.from, reason)} />
    </StageContext>
  );
}
