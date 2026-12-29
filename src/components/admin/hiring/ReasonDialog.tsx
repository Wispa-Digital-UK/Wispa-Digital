"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { atsStages } from "@/config/ats";
import { quickReasons } from "@/config/scoring";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { ReasonDialogProps } from "@/types/scoring";

/**
 * Asks before a decision that needs a reason: a rejection, a move against the suggestion, or one back to an earlier stage. For several people it
 * names them first, and asks for a reason only when one is needed. Nothing is sent to anyone.
 */
export function ReasonDialog({ asked, pending, error, onCancel, onConfirm }: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  const [empty, setEmpty] = useState(false);
  const [shown, setShown] = useState(asked);
  if (asked !== shown) {
    setShown(asked);
    setReason("");
    setEmpty(false);
  }
  if (!asked) return null;

  const { to, names, against, back } = asked;
  const rejecting = to === "rejected";
  const several = names.length > 1;
  const needed = rejecting || against > 0 || back > 0;
  const who = several ? plural(names.length, "candidate") : names[0];
  const choices = rejecting ? quickReasons.rejected : to === "waitlist" ? quickReasons.waitlist : back > against ? quickReasons.back : quickReasons.forward;
  const problem = empty ? "Choose or write a reason." : error;

  const confirm = () => {
    if (needed && !reason.trim()) setEmpty(true);
    else onConfirm(reason.trim());
  };

  return createPortal(
    <Modal
      open
      onClose={onCancel}
      title={rejecting ? `Reject ${who}?` : `Move ${who} to ${atsStages[to].label}?`}
      description={
        against > 0
          ? several
            ? `This goes against the suggestion for ${against} of them. Say why.`
            : "This goes against the suggestion. Say why."
          : rejecting
            ? "They move to Rejected. No email is sent."
            : back > 0
              ? several
                ? `This takes ${back} of them back to an earlier stage. Say why.`
                : "This takes them back to an earlier stage. Say why."
              : "No email is sent."
      }
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
          <Button size="sm" variant={rejecting ? "danger" : "primary"} onClick={confirm} disabled={pending}>
            {pending ? "Saving…" : rejecting ? "Reject" : `Move to ${atsStages[to].label}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {several ? (
          <ul className="grid max-h-40 gap-1 overflow-y-auto rounded-xl bg-ink-950/[0.03] px-4 py-3 text-sm text-ink-800">
            {names.map((name, index) => (
              <li key={`${name}-${index}`}>{name}</li>
            ))}
          </ul>
        ) : null}
        {needed ? (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick reasons">
              {choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={reason === choice}
                  onClick={() => {
                    setReason(choice);
                    setEmpty(false);
                  }}
                  className={cn(
                    "min-h-8 rounded-full px-3 py-1 text-left text-xs font-medium ring-1 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                    reason === choice ? "pill-active" : "pill-idle",
                  )}
                >
                  {choice}
                </button>
              ))}
            </div>
            <FormField label="Reason" htmlFor="decision-reason" required hint="Only the team sees this." error={problem ?? undefined}>
              <Textarea
                id="decision-reason"
                rows={3}
                maxLength={1000}
                value={reason}
                aria-invalid={problem ? true : undefined}
                onChange={(event) => {
                  setReason(event.target.value);
                  setEmpty(false);
                }}
              />
            </FormField>
          </>
        ) : error ? (
          <p role="alert" className="text-sm text-danger-600">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>,
    document.body,
  );
}
