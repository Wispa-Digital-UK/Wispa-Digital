"use client";

import { useContext } from "react";
import { ToastContext } from "@/components/admin/toast/toast-context";
import type { ShowToast } from "@/types/ui";

/** `toast("Saved.")` or `toast(message, "error")` from any admin client component. */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}
