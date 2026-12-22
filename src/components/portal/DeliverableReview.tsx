"use client";

import { Check, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { respondToDeliverableAction } from "@/app/portal/(app)/deliverables/actions";
import { Button } from "@/components/ui/Button";
import type { DeliverableDecision } from "@/types/models/portal";
import type { DeliverableReviewProps } from "@/types/portal";
import { DecisionDialog } from "./DecisionDialog";

/** Approve or ask for changes on work that's ready for review, each confirmed in a dialog. */
export function DeliverableReview({ id, title }: DeliverableReviewProps) {
  const [choice, setChoice] = useState<DeliverableDecision | null>(null);
  const approving = choice === "approve";
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setChoice("approve")}>
          <Check aria-hidden="true" /> Approve
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setChoice("changes")}>
          <MessageSquareText aria-hidden="true" /> Request changes
        </Button>
      </div>
      {choice ? (
        <DecisionDialog
          title={approving ? "Approve this deliverable?" : "Request changes"}
          description={title}
          action={respondToDeliverableAction.bind(null, id)}
          decision={choice}
          submitLabel={approving ? "Yes, approve" : "Send to the team"}
          intro={approving ? "Approving tells the team it's signed off and they can move on." : "Tell us what you'd like changed and we'll get back to you."}
          note={approving ? { label: "Anything to add? (optional)" } : { label: "What would you like changed?", required: true }}
          onClose={() => setChoice(null)}
        />
      ) : null}
    </>
  );
}
