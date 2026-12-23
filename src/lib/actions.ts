import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { ConflictError, NotFoundError, PermissionError, StorageError } from "@/lib/errors";
import type { ActionResult, FieldErrors } from "@/types/actions";

export function zodToFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

/**
 * Wraps a Server Action body: maps validation, permission and conflict errors
 * to an ActionResult, and lets Next's redirect/notFound errors through.
 */
export async function runAction<T = undefined>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ZodError) {
      return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: zodToFieldErrors(error) };
    }
    if (error instanceof ConflictError) {
      return {
        ok: false,
        message: error.message,
        fieldErrors: error.field ? { [error.field]: [error.message] } : undefined,
      };
    }
    // Storage failures were logged in full where they happened; the person gets what to do.
    if (error instanceof PermissionError || error instanceof NotFoundError || error instanceof StorageError) {
      return { ok: false, message: error.message };
    }
    console.error("[action] unexpected error", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/** FormData → plain object for Zod. Repeated keys keep the last value. */
export function formObject(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData.entries());
}
