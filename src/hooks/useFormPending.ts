"use client";

import { useContext } from "react";
import { AdminFormContext } from "@/components/admin/admin-form-context";

/** True while the closest AdminForm is submitting. */
export function useFormPending(): boolean {
  return useContext(AdminFormContext).pending;
}
