"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { StageColumn } from "@/components/admin/ats/StageColumn";
import { ReasonDialog } from "@/components/admin/hiring/ReasonDialog";
import { moveOnBoard } from "@/lib/ats";
import { askWhy, needsReason } from "@/lib/decisions";
import type { AskedBoardMove, AtsBoardProps, AtsDrag } from "@/types/admin";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring board: a column per stage. Drag a card to another column to move the applicant;
 * the move shows at once and saves in the background. Keyboard users open the card and pick
 * the stage in its drawer.
 */
export function AtsBoard({ board, counts, openHref, received, stageHref }: AtsBoardProps) {
  const router = useRouter();
  const [state, move] = useOptimistic({ board, counts }, moveOnBoard);
  const [saving, startTransition] = useTransition();
  const [asked, setAsked] = useState<AskedBoardMove | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<AtsDrag | null>(null);

  const endDrag = () => {
    drag.current = null;
    setOver(null);
    setDraggingId(null);
  };

  const drop = (to: ApplicationStatus) => {
    const current = drag.current;
    endDrag();
    if (!current || current.from === to) return;
    const card = state.board[current.from].find((item) => item.id === current.id);
    const suggestion = card?.suggestion ?? null;
    setError(null);
    if (needsReason(suggestion, current.from, to)) setAsked({ ...askWhy([{ name: card?.name ?? "them", status: current.from, suggestion }], to), id: current.id });
    else save(current.id, to);
  };

  const save = (id: string, to: ApplicationStatus, reason?: string) =>
    startTransition(async () => {
      move({ id, to });
      const result = await setApplicationStatusAction(id, to, undefined, reason).catch(() => ({ ok: false as const, message: "That wasn’t saved. Check your connection and try again." }));
      startTransition(() => {
        setError(result.ok ? null : result.message);
        if (result.ok) setAsked(null);
      });
      router.refresh();
    });

  return (
    <div>
      {error ? (
        <p role="alert" className="mb-3 rounded-xl bg-danger-50 px-4 py-2.5 text-sm text-danger-600">
          {error}
        </p>
      ) : null}
      <div className="-mx-1 grid auto-cols-[minmax(224px,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pb-3">
        {APPLICATION_STATUSES.map((status) => (
          <StageColumn
            key={status}
            status={status}
            items={state.board[status]}
            total={state.counts[status]}
            over={over === status}
            draggingId={draggingId}
            openHref={openHref}
            received={received}
            viewAllHref={stageHref[status]}
            onDragOver={() => {
              if (!drag.current) return false;
              if (over !== status) setOver(status);
              return true;
            }}
            onDragLeave={() => setOver(null)}
            onDrop={() => drop(status)}
            onDragStart={(id) => {
              drag.current = { id, from: status };
              setDraggingId(id);
            }}
            onDragEnd={endDrag}
          />
        ))}
      </div>
      <ReasonDialog asked={asked} pending={saving} error={error} onCancel={() => setAsked(null)} onConfirm={(reason) => asked && save(asked.id, asked.to, reason)} />
    </div>
  );
}
