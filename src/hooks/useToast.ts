"use client";

import { useContext } from "react";
import { ToastContext } from "@/components/admin/toast/toast-context";
import type { ShowToast } from "@/types/ui";

/** `toast("Saved.")`, `toast(message, "error")` or `toast(body, "message", { title, href })` from any admin or portal client component. */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}
