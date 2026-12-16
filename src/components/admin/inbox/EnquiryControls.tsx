"use client";

import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { assignEnquiryAction, setEnquiryStatusAction } from "@/app/admin/(shell)/enquiries/actions";
import { Select } from "@/components/ui/Select";
import { enquiryStatusLabels } from "@/config/crm";
import { useToast } from "@/hooks/useToast";
import type { EnquiryControlsProps } from "@/types/admin";
import type { ActionResult } from "@/types/actions";
import { ENQUIRY_STATUSES } from "@/types/models/inbox";

const labelClass = "mb-1.5 block text-xs font-medium text-ink-500";

/** The enquiry's status and owner; each saves the moment it changes. */
export function EnquiryControls({ enquiryId, status, assignedTo, team, disabled }: EnquiryControlsProps) {
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const [pending, startTransition] = useTransition();

  const save = (run: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await run();
      toast(result.ok ? (result.message ?? "Saved.") : result.message, result.ok ? "success" : "error");
      router.refresh();
    });

  return (
    <fieldset disabled={disabled || pending} className="grid gap-4">
      <legend className="sr-only">Status and owner</legend>
      <div>
        <label htmlFor={`${id}-status`} className={labelClass}>
          Status
        </label>
        <Select
          id={`${id}-status`}
          defaultValue={status}
          onChange={(event) => {
            const value = event.target.value;
            save(() => setEnquiryStatusAction(enquiryId, value));
          }}
        >
          {ENQUIRY_STATUSES.map((value) => (
            <option key={value} value={value}>
              {enquiryStatusLabels[value]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor={`${id}-owner`} className={labelClass}>
          Assigned to
        </label>
        <Select
          id={`${id}-owner`}
          defaultValue={assignedTo ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            save(() => assignEnquiryAction(enquiryId, value));
          }}
        >
          <option value="">Nobody</option>
          {team.map((member) => (
            <option key={member.value} value={member.value}>
              {member.label}
            </option>
          ))}
        </Select>
      </div>
    </fieldset>
  );
}
