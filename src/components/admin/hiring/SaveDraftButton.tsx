"use client";

import { Button } from "@/components/ui/Button";
import { useFormPending } from "@/hooks/useFormPending";

/** "Save draft" beside a form's Publish button: it submits the same form, marked as a draft. */
export function SaveDraftButton() {
  const pending = useFormPending();
  return (
    <Button type="submit" name="intent" value="draft" variant="secondary" disabled={pending}>
      Save draft
    </Button>
  );
}
