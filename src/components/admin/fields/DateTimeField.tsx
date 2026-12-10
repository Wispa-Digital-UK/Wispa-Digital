"use client";

import { DateTimeInput } from "@/components/admin/fields/DateTimeInput";
import { useIsClient } from "@/hooks/useIsClient";
import type { DateTimeFieldProps } from "@/types/admin";

/**
 * datetime-local in the editor's timezone, posted as an ISO string. Remounts
 * after hydration so the server's timezone never leaks into the value.
 */
export function DateTimeField(props: DateTimeFieldProps) {
  const isClient = useIsClient();
  return <DateTimeInput key={isClient ? "client" : "server"} {...props} ready={isClient} />;
}
