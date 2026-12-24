"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { StageColumn } from "@/components/admin/ats/StageColumn";
import { moveOnBoard } from "@/lib/ats";
import type { AtsBoardProps, AtsDrag } from "@/types/admin";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring board: a column per stage. Drag a card to another column to move the applicant;
 * the move shows at once and saves in the background. Keyboard users open the card and pick
 * the stage in its drawer.
 */
export function AtsBoard({ board, counts, openHref, received, stageHref }: AtsBoardProps) {
  const router = useRouter();
  const [state, move] = useOptimistic({ board, counts }, moveOnBoard);
  const [, startTransition] = useTransition();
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
    startTransition(async () => {
      move({ id: current.id, to });
      const result = await setApplicationStatusAction(current.id, to);
      setError(result.ok ? null : result.message);
      router.refresh();
    });
  };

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
    </div>
  );
}
