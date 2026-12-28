"use client";

import { setAllowedAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { ApplicationIdProps } from "@/types/screening";

/** Lets a CV be checked, once HR confirms the candidate has been told. */
export function AllowCheckButton({ applicationId }: ApplicationIdProps) {
  return (
    <ActionButton
      action={setAllowedAction.bind(null, applicationId, true)}
      confirm={{
        title: "Have you told them?",
        body: "Only allow this once the candidate knows software may compare their CV with the job, and that a person makes the decision.",
        confirmLabel: "They know, allow it",
        tone: "primary",
      }}
    >
      Allow the CV check
    </ActionButton>
  );
}
