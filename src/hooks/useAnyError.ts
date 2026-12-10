"use client";

import { useFieldError } from "@/hooks/useFieldError";
import { useFieldErrors } from "@/hooks/useFieldErrors";

/** First error at `name` or any nested path below it. */
export function useAnyError(name: string): string | undefined {
  const direct = useFieldError(name);
  const nested = useFieldErrors(name);
  return direct ?? Object.values(nested).find(Boolean)?.[0];
}
