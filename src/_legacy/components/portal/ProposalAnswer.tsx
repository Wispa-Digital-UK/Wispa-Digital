"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { respondToPortalProposalAction } from "@/app/portal/(app)/proposals/actions";
import { Button } from "@/components/ui/Button";
import type { ProposalAnswerProps } from "@/types/portal";
import { DecisionDialog } from "./DecisionDialog";

/** Accept or decline a proposal, each confirmed in a dialog with an optional note for the team. */
export function ProposalAnswer({ id, total }: ProposalAnswerProps) {
  const [choice, setChoice] = useState<"accept" | "reject" | null>(null);
  const accepting = choice === "accept";
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => setChoice("accept")}>
          <Check aria-hidden="true" /> Accept proposal
        </Button>
        <Button size="lg" variant="secondary" onClick={() => setChoice("reject")}>
          <X aria-hidden="true" /> Decline
        </Button>
      </div>
      {choice ? (
        <DecisionDialog
          title={accepting ? "Accept this proposal?" : "Decline this proposal?"}
          description={accepting ? `${total} in total` : undefined}
          action={respondToPortalProposalAction.bind(null, id)}
          decision={choice}
          submitLabel={accepting ? "Yes, accept" : "Yes, decline"}
          intro={accepting ? "Accepting books the work. The team will be in touch about next steps." : "No problem. A line on why helps us do better next time."}
          note={{ label: accepting ? "Anything we should know? (optional)" : "Could you tell us why? (optional)" }}
          onClose={() => setChoice(null)}
        />
      ) : null}
    </>
  );
}
