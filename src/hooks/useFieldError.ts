"use client";

import { useContext } from "react";
import { AdminFormContext } from "@/components/admin/admin-form-context";

/** First server-side error for a field (dotted path), if any. */
export function useFieldError(name: string): string | undefined {
  return useContext(AdminFormContext).errors[name]?.[0];
}
