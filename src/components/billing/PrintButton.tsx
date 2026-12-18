"use client";

import { Printer } from "lucide-react";
import { buttonClasses } from "@/lib/ui-classes";
import type { PrintButtonProps } from "@/types/billing";

/** Opens the browser's print dialog, where "Save as PDF" makes the PDF. Hidden on the printout. */
export function PrintButton({ label = "Download PDF", className }: PrintButtonProps) {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClasses("secondary", "md", `print:hidden ${className ?? ""}`)}>
      <Printer aria-hidden="true" /> {label}
    </button>
  );
}
