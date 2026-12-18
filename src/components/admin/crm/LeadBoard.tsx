"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { setLeadStageAction } from "@/app/admin/(shell)/leads/actions";
import { LeadColumn } from "@/components/admin/crm/LeadColumn";
import { EmailComposerDialog } from "@/components/admin/email/EmailComposerDialog";
import { leadStages } from "@/config/crm";
import { useToast } from "@/hooks/useToast";
import { moveLeadOnBoard } from "@/lib/crm";
import type { LeadBoardProps, LeadDrag } from "@/types/admin";
import { LEAD_STAGES, type Lead, type LeadStage } from "@/types/models/crm";

/**
 * The sales pipeline: a column per stage. Drag a card to another column to move the lead; the move shows at
 * once and saves in the background. Keyboard users open the card and pick the stage in its drawer.
 */
export function LeadBoard({ board, openHref, meta, stageHref, canEdit, quick }: LeadBoardProps) {
  const router = useRouter();
  const toast = useToast();
  const [state, move] = useOptimistic({ columns: board.columns, counts: board.counts, values: board.values }, moveLeadOnBoard);
  const [, startTransition] = useTransition();
  const [over, setOver] = useState<LeadStage | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const drag = useRef<LeadDrag | null>(null);
  // One composer for the whole board, opened from a card's email shortcut.
  const [emailing, setEmailing] = useState<Lead | null>(null);
  const [composing, setComposing] = useState(false);

  const endDrag = () => {
    drag.current = null;
    setOver(null);
    setDraggingId(null);
  };

  const drop = (to: LeadStage) => {
    const current = drag.current;
    endDrag();
    if (!current || current.from === to) return;
    startTransition(async () => {
      move({ id: current.id, to });
      const result = await setLeadStageAction(current.id, to);
      toast(result.ok ? `Moved to ${leadStages[to].label}.` : result.message, result.ok ? "success" : "error");
      router.refresh();
    });
  };

  return (
    <div className="-mx-1 grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pb-3">
      {LEAD_STAGES.map((stage) => (
        <LeadColumn
          key={stage}
          stage={stage}
          items={state.columns[stage]}
          total={state.counts[stage]}
          value={state.values[stage]}
          over={over === stage}
          draggingId={draggingId}
          draggable={canEdit}
          openHref={openHref}
          meta={meta}
          quick={quick}
          onEmail={(lead) => {
            setEmailing(lead);
            setComposing(true);
          }}
          viewAllHref={stageHref[stage]}
          onDragOver={() => {
            if (!drag.current) return false;
            if (over !== stage) setOver(stage);
            return true;
          }}
          onDragLeave={() => setOver(null)}
          onDrop={() => drop(stage)}
          onDragStart={(id) => {
            drag.current = { id, from: stage };
            setDraggingId(id);
          }}
          onDragEnd={endDrag}
        />
      ))}
      {emailing?.email ? (
        <EmailComposerDialog
          open={composing}
          onClose={() => setComposing(false)}
          recipient={{ owner: { kind: "lead", id: emailing.id }, to: emailing.email, name: emailing.name, subject: "Following up from Wispa Digital" }}
        />
      ) : null}
    </div>
  );
}
