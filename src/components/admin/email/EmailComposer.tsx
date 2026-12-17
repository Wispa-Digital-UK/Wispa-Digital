"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { EmailComposerProps } from "@/types/admin";
import { EmailComposerDialog } from "./EmailComposerDialog";

/** A button that opens the email composer for one enquiry, lead or client. */
export function EmailComposer({ recipient, label, className, onSent }: EmailComposerProps) {
  const [open, setOpen] = useState(false);
  // The dialog is created the first time it opens, then kept.
  const [mounted, setMounted] = useState(false);

  return (
    <>
      <button
        type="button"
        className={cn(buttonClasses("secondary"), className)}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <Mail aria-hidden="true" />
        {label}
      </button>
      {mounted ? <EmailComposerDialog open={open} onClose={() => setOpen(false)} recipient={recipient} onSent={onSent} /> : null}
    </>
  );
}
