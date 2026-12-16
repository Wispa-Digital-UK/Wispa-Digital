"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { assignLeadAction, setLeadFollowUpAction, setLeadPriorityAction } from "@/app/admin/(shell)/leads/actions";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { leadPriorityLabels } from "@/config/crm";
import { useToast } from "@/hooks/useToast";
import { toDateTimeLocal } from "@/lib/form-fields";
import { buttonClasses } from "@/lib/ui-classes";
import type { LeadControlsProps } from "@/types/admin";
import type { ActionResult } from "@/types/actions";
import { LEAD_PRIORITIES } from "@/types/models/crm";

const labelClass = "mb-1.5 block text-xs font-medium text-ink-500";

/** Priority, owner and the next follow-up: each saves the moment it changes. */
export function LeadControls({ lead, team, disabled }: LeadControlsProps) {
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [followUp, setFollowUp] = useState(() => toDateTimeLocal(lead.nextFollowUp));

  const save = (run: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await run();
      if (result.ok) {
        if (result.message) toast(result.message, "success");
      } else {
        toast(result.message, "error");
      }
      router.refresh();
    });

  const saved = toDateTimeLocal(lead.nextFollowUp);

  return (
    <fieldset disabled={disabled || pending} className="grid gap-4">
      <legend className="sr-only">Owner, priority and follow-up</legend>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-owner`} className={labelClass}>
            Assigned to
          </label>
          <Select
            id={`${id}-owner`}
            defaultValue={lead.assignedTo ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              save(() => assignLeadAction(lead.id, value));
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
        <div>
          <label htmlFor={`${id}-priority`} className={labelClass}>
            Priority
          </label>
          <Select
            id={`${id}-priority`}
            defaultValue={lead.priority}
            onChange={(event) => {
              const value = event.target.value;
              save(() => setLeadPriorityAction(lead.id, value));
            }}
          >
            {LEAD_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {leadPriorityLabels[priority]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <form
        className="grid gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          save(() => setLeadFollowUpAction(lead.id, followUp ? new Date(followUp).toISOString() : ""));
        }}
      >
        <label htmlFor={`${id}-follow-up`} className={labelClass}>
          Next follow-up
        </label>
        <div className="flex gap-2">
          <Input id={`${id}-follow-up`} type="datetime-local" value={followUp} onChange={(event) => setFollowUp(event.target.value)} className="flex-1" />
          <button type="submit" disabled={followUp === saved} className={buttonClasses("secondary", "md")}>
            {followUp ? "Schedule" : "Clear"}
          </button>
        </div>
      </form>
    </fieldset>
  );
}
