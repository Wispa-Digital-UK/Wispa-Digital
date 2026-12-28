"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cvCheckedAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { MatchNotice } from "@/components/admin/screening/MatchNotice";
import { Button } from "@/components/ui/Button";
import type { ApplicationIdProps } from "@/types/screening";

const EVERY_MS = 5_000;
const GIVE_UP_MS = 120_000;

/** Shown while a CV is being checked: looks for the result every few seconds and brings it in, for about two minutes. */
export function ScoreWatch({ applicationId }: ApplicationIdProps) {
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [late, setLate] = useState(false);

  useEffect(() => {
    const started = Date.now();
    let live = true;
    let timer: number;
    const look = async (restart: boolean) => {
      const checked = await cvCheckedAction(applicationId, restart).catch(() => false);
      if (!live) return;
      // The new result takes this notice's place, which ends the looking.
      if (checked) router.refresh();
      if (Date.now() - started >= GIVE_UP_MS) setLate(true);
      else timer = window.setTimeout(() => look(false), EVERY_MS);
    };
    timer = window.setTimeout(() => look(round > 0), round > 0 ? 0 : EVERY_MS);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [applicationId, round, router]);

  if (late) {
    return (
      <div className="flex flex-wrap items-center gap-3" role="status">
        <MatchNotice tone="warning">This is taking longer than usual.</MatchNotice>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setLate(false);
            setRound((value) => value + 1);
          }}
        >
          Check again
        </Button>
      </div>
    );
  }
  return (
    <p className="flex items-center gap-2 text-[13px] text-ink-600" role="status">
      <Loader2 className="size-3.5 shrink-0 motion-safe:animate-spin" aria-hidden="true" /> Checking the CV. The score will appear here by itself.
    </p>
  );
}
