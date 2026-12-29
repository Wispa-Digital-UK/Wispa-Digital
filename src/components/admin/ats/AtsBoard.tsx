"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { StageColumn } from "@/components/admin/ats/StageColumn";
import { ReasonDialog } from "@/components/admin/hiring/ReasonDialog";
import { moveOnBoard, placeOf } from "@/lib/ats";
import { askWhy, CLOSED_STAGES, moveProblem, needsReason } from "@/lib/decisions";
import type { AskedBoardMove, AtsBoardProps, AtsDrag } from "@/types/admin";
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring board: a column per stage. While a card is dragged, the columns it can go to light up and the rest fade;
 * the move shows at once and saves in the background. Rejected, Talent Pool and Withdrawn start folded. Keyboard users
 * open the card and pick the stage in its drawer.
 */
export function AtsBoard({ board, counts, openHref, received, stageHref }: AtsBoardProps) {
  const router = useRouter();
  const [state, move] = useOptimistic({ board, counts }, moveOnBoard);
  const [saving, startTransition] = useTransition();
  const [asked, setAsked] = useState<AskedBoardMove | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const [dragged, setDragged] = useState<Application | null>(null);
  const [opened, setOpened] = useState<readonly ApplicationStatus[]>([]);
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<AtsDrag | null>(null);

  const endDrag = () => {
    drag.current = null;
    setOver(null);
    setDragged(null);
  };

  const drop = (to: ApplicationStatus) => {
    const current = drag.current;
    endDrag();
    if (!current || current.from === to) return;
    const card = state.board[current.from].find((item) => item.id === current.id);
    const suggestion = card?.suggestion ?? null;
    setError(null);
    const problem = card && moveProblem(card.name, placeOf(card), to);
    if (problem) setError(problem);
    else if (needsReason(suggestion, current.from, to)) setAsked({ ...askWhy([{ name: card?.name ?? "them", status: current.from, suggestion }], to), id: current.id });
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
      <div className="-mx-1 flex items-stretch gap-3 overflow-x-auto px-1 pb-3">
        {APPLICATION_STATUSES.map((status) => (
          <StageColumn
            key={status}
            status={status}
            items={state.board[status]}
            total={state.counts[status]}
            over={over === status}
            draggingId={dragged?.id ?? null}
            allowed={dragged && dragged.status !== status ? moveProblem(dragged.name, placeOf(dragged), status) === null : null}
            folded={CLOSED_STAGES.includes(status) && !opened.includes(status)}
            onFold={CLOSED_STAGES.includes(status) ? () => setOpened((list) => (list.includes(status) ? list.filter((item) => item !== status) : [...list, status])) : undefined}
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
              setDragged(state.board[status].find((item) => item.id === id) ?? null);
            }}
            onDragEnd={endDrag}
          />
        ))}
      </div>
      <ReasonDialog asked={asked} pending={saving} error={error} onCancel={() => setAsked(null)} onConfirm={(reason) => asked && save(asked.id, asked.to, reason)} />
    </div>
  );
}
