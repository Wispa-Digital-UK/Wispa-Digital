"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import { cleanName } from "@/lib/drive-names";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { FolderNameFieldProps } from "@/types/drive";

/** The folder's name, with the whole path under it as it will be in Google Drive. */
export function FolderNameField({ fallback, defaultValue, above, below }: FolderNameFieldProps) {
  const [typed, setTyped] = useState(defaultValue);
  const error = useFieldError("folder");
  const id = fieldId("folder");
  const hint = "Leave it empty to use its own name.";
  return (
    <>
      <FormField label="Folder name" htmlFor={id} hint={hint} error={error}>
        <Input {...fieldA11y(id, error, hint)} name="folder" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={fallback} maxLength={100} autoComplete="off" />
      </FormField>
      <div className="rounded-xl bg-ink-950/[0.03] px-4 py-3 text-sm">
        <p className="text-[13px] text-ink-500">CVs will be saved in</p>
        <p className="mt-1 break-words text-ink-900" aria-live="polite">
          {above.join(" / ")} / <strong>{cleanName(typed, cleanName(fallback))}</strong> / {below.join(" / ")}
        </p>
      </div>
    </>
  );
}
