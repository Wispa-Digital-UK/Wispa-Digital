"use client";

import { Check, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { respondToDeliverableAction } from "@/app/portal/(app)/deliverables/actions";
import { FileUploadField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { PROJECT_FILE_ACCEPT, PROJECT_FILE_RULES } from "@/config/projects";
import { uploadChangeFile } from "@/lib/change-upload";
import type { DeliverableDecision } from "@/types/models/portal";
import type { DeliverableReviewProps } from "@/types/portal";
import { DecisionDialog } from "./DecisionDialog";

/** Big Approve and Request changes buttons, each confirmed in a dialog; asking for changes takes a note and, if they like, a file. */
export function DeliverableReview({ id, title }: DeliverableReviewProps) {
  const [choice, setChoice] = useState<DeliverableDecision | null>(null);
  const approving = choice === "approve";
  return (
    <>
      <Button size="lg" className="max-sm:flex-1" onClick={() => setChoice("approve")}>
        <Check aria-hidden="true" /> Approve
      </Button>
      <Button size="lg" variant="secondary" className="max-sm:flex-1" onClick={() => setChoice("changes")}>
        <MessageSquareText aria-hidden="true" /> Request changes
      </Button>
      {choice ? (
        <DecisionDialog
          title={approving ? "Approve this?" : "Request changes"}
          description={title}
          action={respondToDeliverableAction.bind(null, id)}
          decision={choice}
          submitLabel={approving ? "Yes, approve" : "Send to the team"}
          intro={approving ? "Approving tells the team it's signed off, so they can move on to the next step." : "Tell us what you'd like changed. We'll get back to you, usually within one working day."}
          note={approving ? { label: "Anything to add? (optional)" } : { label: "What would you like changed?", required: true, placeholder: "The logo feels a little small on the homepage…" }}
          onClose={() => setChoice(null)}
        >
          {approving ? null : (
            <FileUploadField
              label="Attach a file (optional)"
              hint="A marked-up screenshot or a document helps. Up to 50 MB."
              rules={PROJECT_FILE_RULES}
              accept={PROJECT_FILE_ACCEPT}
              upload={uploadChangeFile}
            />
          )}
        </DecisionDialog>
      ) : null}
    </>
  );
}
