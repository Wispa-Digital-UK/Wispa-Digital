"use client";

import { Eye } from "lucide-react";
import { useState } from "react";
import { TableActionButton } from "@/components/admin/data-table/TableActionButton";
import { ViewDetailsModal } from "@/components/admin/data-table/ViewDetailsModal";
import { LinkButton } from "@/components/ui/LinkButton";
import type { ViewActionProps } from "@/types/admin";

/** Eye button that opens the record's details, rendered on the server and passed in as children, read-only. */
export function ViewAction({ label, title, description, editHref, editLabel = "Edit", editScroll, icon, eyebrow, children }: ViewActionProps) {
  const [open, setOpen] = useState(false);
  // The dialog is created the first time it opens (then kept), not up front for every row of the table.
  const [mounted, setMounted] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <TableActionButton
        label={`View ${label}`}
        tooltip="View"
        opensDialog
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <Eye aria-hidden="true" />
      </TableActionButton>
      {mounted ? (
        <ViewDetailsModal
          open={open}
          onClose={close}
          title={title}
          description={description}
          icon={icon}
          eyebrow={eyebrow}
          actions={
            editHref ? (
              <LinkButton href={editHref} scroll={editScroll} onClick={close}>
                {editLabel}
              </LinkButton>
            ) : null
          }
        >
          {children}
        </ViewDetailsModal>
      ) : null}
    </>
  );
}
