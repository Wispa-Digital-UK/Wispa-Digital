"use client";

import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { loadLeadAction } from "@/app/admin/(shell)/leads/actions";
import { LeadPanel } from "@/components/admin/crm/LeadPanel";
import { SideDrawer } from "@/components/admin/drawer/SideDrawer";
import { useOpenParam } from "@/hooks/useOpenParam";
import type { LeadDrawerProps, LeadLoad } from "@/types/admin";

/**
 * The lead drawer, opened by `?open=<id>`. The lead shows at once from the board's data while its notes and
 * history load; they reload whenever the page refreshes after a change.
 */
export function LeadDrawer({ leads, team, ...access }: LeadDrawerProps) {
  const { id, open, close, closeHref } = useOpenParam();
  const [loaded, setLoaded] = useState<LeadLoad | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setLoaded(null);
    setAttempt((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!open || !id) return;
    let live = true;
    loadLeadAction(id).then(
      (detail) => {
        if (live) setLoaded({ id, detail, failed: false });
      },
      () => {
        if (live) setLoaded({ id, detail: null, failed: true });
      },
    );
    return () => {
      live = false;
    };
  }, [open, id, leads, attempt]);

  const current = loaded?.id === id ? loaded : null;
  const lead = leads.find((item) => item.id === id) ?? current?.detail?.lead ?? null;

  return (
    <SideDrawer open={open} onClose={close} title="Lead" width="lg">
      {lead ? (
        <LeadPanel
          key={lead.id}
          lead={lead}
          team={team}
          detail={current?.detail ?? null}
          failed={current?.failed ?? false}
          onRetry={retry}
          closeHref={closeHref}
          {...access}
        />
      ) : current?.failed ? (
        <div className="grid justify-items-start gap-4 px-6 py-10">
          <p className="text-sm text-ink-500">This lead couldn’t be loaded.</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink-950/[0.04] px-3 text-[13px] font-medium text-ink-800 ring-1 ring-ink-950/10 transition-colors duration-150 ring-inset hover:bg-ink-950/[0.08] hover:text-ink-950"
          >
            <RotateCw className="size-3.5" aria-hidden="true" /> Try again
          </button>
        </div>
      ) : current ? (
        <p className="px-6 py-10 text-sm text-ink-500">This lead no longer exists.</p>
      ) : id ? (
        <div className="grid gap-3 px-6 py-6" aria-busy="true" aria-label="Loading lead">
          <div className="h-14 w-2/3 animate-pulse rounded-2xl bg-ink-950/[0.06]" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-ink-950/[0.05]" />
          <div className="h-40 w-full animate-pulse rounded-xl bg-ink-950/[0.04]" />
        </div>
      ) : null}
    </SideDrawer>
  );
}
