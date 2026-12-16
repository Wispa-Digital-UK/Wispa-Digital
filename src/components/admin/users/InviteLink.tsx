"use client";

import { Check, Copy, MailCheck } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/useToast";
import { buttonClasses, controlClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { InviteLinkProps } from "@/types/admin";

/** The invite link to pass on by hand when email isn't set up, with a copy button. */
export function InviteLink({ invite }: InviteLinkProps) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (invite.emailed) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-400/25 ring-inset dark:text-emerald-300">
        <MailCheck className="size-4 shrink-0" aria-hidden="true" />
        Invite emailed to {invite.email}. The link works for 7 days.
      </p>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.link);
      setCopied(true);
      toast("Invite link copied.", "success");
    } catch {
      toast("Couldn’t copy. Select the link and copy it by hand.", "error");
    }
  };

  return (
    <div className="grid gap-2 rounded-xl bg-teal-400/[0.06] p-4 ring-1 ring-teal-400/25 ring-inset">
      <p className="text-sm text-ink-800">
        Send this link to <strong className="text-ink-950">{invite.email}</strong>. It works once, for 7 days.
      </p>
      <div className="flex gap-2">
        <input
          readOnly
          value={invite.link}
          aria-label="Invite link"
          onFocus={(event) => event.currentTarget.select()}
          className={cn(controlClasses, "h-10 flex-1 font-mono text-xs")}
        />
        <button type="button" onClick={copy} className={buttonClasses("secondary", "md")}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
