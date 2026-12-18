"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { TableActionButton } from "@/components/admin/data-table/TableActionButton";
import type { EmailActionProps } from "@/types/admin";
import { EmailComposerDialog } from "./EmailComposerDialog";

/** The email composer from a table row: an envelope button that opens it. */
export function EmailAction({ recipient }: EmailActionProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  return (
    <>
      <TableActionButton
        label={`Email ${recipient.name}`}
        tooltip="Email"
        opensDialog
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <Mail aria-hidden="true" />
      </TableActionButton>
      {mounted ? <EmailComposerDialog open={open} onClose={() => setOpen(false)} recipient={recipient} /> : null}
    </>
  );
}
