"use client";

import { RotateCw, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { loadApplicantAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { ApplicantPanel } from "@/components/admin/ats/ApplicantPanel";
import { useDrawerFocus } from "@/hooks/useDrawerFocus";
import { useIsClient } from "@/hooks/useIsClient";
import { cn } from "@/lib/utils";
import type { ApplicantDrawerProps, ApplicantLoad } from "@/types/admin";

/**
 * The applicant drawer. It is always mounted and slides on a CSS transform, so opening and closing cost
 * nothing but the slide. `?open=<id>` in the address says who is open; links set it with the History API,
 * which doesn't re-render the page on the server. The applicant shows at once from the board's data while
 * their notes and a CV link load.
 */
export function ApplicantDrawer({ applications, actorId, canDeleteAnyNote }: ApplicantDrawerProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const client = useIsClient();
  const openId = searchParams.get("open");
  const open = client && Boolean(openId);

  // Keep showing the last applicant while the drawer slides shut.
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);
  const id = openId ?? shownId;

  const [loaded, setLoaded] = useState<ApplicantLoad | null>(null);
  const [attempt, setAttempt] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const rest = new URLSearchParams(searchParams);
  rest.delete("open");
  const closeHref = rest.size ? `${pathname}?${rest}` : pathname;

  const close = useCallback(() => window.history.pushState(null, "", closeHref), [closeHref]);
  useDrawerFocus(panel, open, close);

  const retry = useCallback(() => {
    setLoaded(null);
    setAttempt((count) => count + 1);
  }, []);

  // `applications` is new after every server refresh (a stage, rating or note saved), so the notes reload with it.
  useEffect(() => {
    if (!open || !id) return;
    let live = true;
    loadApplicantAction(id).then(
      (record) => {
        if (live) setLoaded({ id, applications, record, failed: false });
      },
      () => {
        if (live) setLoaded({ id, applications, record: null, failed: true });
      },
    );
    return () => {
      live = false;
    };
  }, [open, id, applications, attempt]);

  const current = loaded?.id === id ? loaded : null;
  // Read after the list was, the record is the newer of the two: someone shortlisted on their card is, here, too.
  const newer = current?.applications === applications ? current.record?.application : undefined;
  const application = newer ?? applications.find((item) => item.id === id) ?? current?.record?.application ?? null;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={close}
        className={cn("fixed inset-0 z-60 bg-night/60 transition-opacity duration-200", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        inert={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-70 flex w-full max-w-[420px] flex-col border-l border-ink-950/10 bg-card text-ink-900 shadow-lift outline-none transition-transform duration-200 ease-out will-change-transform",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-ink-950/[0.06] px-6 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            Applicant
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="-mr-2 grid size-9 place-items-center rounded-full text-ink-500 transition-colors duration-150 hover:bg-ink-950/[0.06] hover:text-ink-950"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {application ? (
            <ApplicantPanel
              key={application.id}
              application={application}
              notes={current?.record?.notes ?? null}
              cvUrl={current?.record?.cvUrl ?? null}
              cvPreviewUrl={current?.record?.cvPreviewUrl ?? null}
              match={current?.record?.match ?? null}
              canEdit={current?.record?.canEdit ?? false}
              canDecide={current?.record?.canDecide ?? false}
              canSchedule={current?.record?.canSchedule ?? false}
              canArchive={current?.record?.canArchive ?? false}
              failed={current?.failed ?? false}
              onRetry={retry}
              actorId={actorId}
              canDeleteAnyNote={canDeleteAnyNote}
              closeHref={closeHref}
            />
          ) : current?.failed ? (
            <div className="grid justify-items-start gap-4 px-6 py-10">
              <p className="text-sm text-ink-500">This applicant couldn’t be loaded.</p>
              <button
                type="button"
                onClick={retry}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink-950/[0.04] px-3 text-[13px] font-medium text-ink-800 ring-1 ring-ink-950/10 transition-colors duration-150 ring-inset hover:bg-ink-950/[0.08] hover:text-ink-950"
              >
                <RotateCw className="size-3.5" aria-hidden="true" /> Try again
              </button>
            </div>
          ) : current ? (
            <p className="px-6 py-10 text-sm text-ink-500">This application no longer exists.</p>
          ) : id ? (
            <div className="grid gap-3 px-6 py-6" aria-busy="true" aria-label="Loading applicant">
              <div className="h-14 w-2/3 animate-pulse rounded-2xl bg-ink-950/[0.06]" />
              <div className="h-9 w-full animate-pulse rounded-lg bg-ink-950/[0.05]" />
              <div className="h-40 w-full animate-pulse rounded-xl bg-ink-950/[0.04]" />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
