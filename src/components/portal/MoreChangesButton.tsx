"use client";

import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { requestMoreChangesAction } from "@/app/portal/(app)/deliverables/actions";
import { Button } from "@/components/ui/Button";
import type { MoreChangesButtonProps } from "@/types/portal";
import { ChangeFileField } from "./ChangeFileField";
import { DecisionDialog } from "./DecisionDialog";

/**
 * For changes remembered later: on work in hand it adds to the client's list; on approved work it asks for more,
 * which moves it back into the works. A note and, if they like, a file, in the same dialog as Request changes.
 */
export function MoreChangesButton({ id, title, reopen }: MoreChangesButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant="secondary" className="w-full border-dashed hover:border-accent-400/50" onClick={() => setOpen(true)}>
        <MessageSquarePlus aria-hidden="true" /> {reopen ? "Ask for more changes" : "Add more changes"}
      </Button>
      {open ? (
        <DecisionDialog
          title={reopen ? "Ask for more changes" : "Add more changes"}
          description={title}
          action={requestMoreChangesAction.bind(null, id)}
          submitLabel="Send to the team"
          intro={
            reopen
              ? "Remembered something after signing it off? Tell us what else you'd like. It moves back into the works, and comes back to you to review."
              : "Thought of something else? Add it here and it joins your list for this piece of work. We'll send it back for your review once it's all done."
          }
          note={{ label: "What else would you like changed?", required: true, placeholder: "Could we also add our new phone number to the footer…" }}
          onClose={() => setOpen(false)}
        >
          <ChangeFileField />
        </DecisionDialog>
      ) : null}
    </>
  );
}
