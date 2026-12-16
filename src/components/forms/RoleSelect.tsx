"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Select } from "@/components/ui/Select";
import { roleLabels } from "@/config/permissions";
import { ADMIN_ROLES, type AdminRole } from "@/types/auth";
import type { RoleSelectProps } from "@/types/forms";

/** Inline role picker for the Users table; saves on change. */
export function RoleSelect({ role, label, action }: RoleSelectProps) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Select
        aria-label={label}
        value={value}
        disabled={pending}
        className="w-32"
        onChange={(event) => {
          const next = event.target.value as AdminRole;
          setValue(next);
          startTransition(async () => {
            const result = await action(next);
            if (!result.ok) {
              setValue(role);
              setError(result.message);
            } else {
              setError(null);
              router.refresh();
            }
          });
        }}
      >
        {ADMIN_ROLES.map((r) => (
          <option key={r} value={r}>
            {roleLabels[r]}
          </option>
        ))}
      </Select>
      {error ? (
        <p className="mt-1 text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
