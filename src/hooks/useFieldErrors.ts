"use client";

import { useContext } from "react";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import type { FieldErrors } from "@/types/actions";

/** All errors whose path starts with `prefix.`, for nested editors. */
export function useFieldErrors(prefix: string): FieldErrors {
  const { errors } = useContext(AdminFormContext);
  return Object.fromEntries(Object.entries(errors).filter(([key]) => key === prefix || key.startsWith(`${prefix}.`)));
}
