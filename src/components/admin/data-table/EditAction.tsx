"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { ActionTooltip } from "@/components/admin/data-table/ActionTooltip";
import { tableActionClasses } from "@/lib/ui-classes";
import type { EditActionProps } from "@/types/admin";

/** Pencil link to the record's existing editor. */
export function EditAction({ href, label, tooltip = "Edit", scroll }: EditActionProps) {
  return (
    <Link href={href} scroll={scroll} aria-label={`${tooltip} ${label}`} className={tableActionClasses()}>
      <Pencil aria-hidden="true" />
      <ActionTooltip label={tooltip} />
    </Link>
  );
}
