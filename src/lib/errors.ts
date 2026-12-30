import type { PgError } from "@/types/db";

/** Thrown by services; `runAction` turns these into friendly ActionResults. */
export class PermissionError extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = "PermissionError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "That item no longer exists.") {
    super(message);
    this.name = "NotFoundError";
  }
}

/** A user-facing rule was broken, e.g. removing the last admin. */
export class ConflictError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "ConflictError";
  }
}

/**
 * File storage couldn't do something (it was down, refused us, or isn't set up). The person sees a plain message
 * with what to do; the real error is logged where it happened, with the bucket and path.
 */
export class StorageError extends Error {
  constructor(message = "File storage isn't answering right now, so nothing was saved. Please try again in a minute.") {
    super(message);
    this.name = "StorageError";
  }
}

/** Postgres unique_violation (23505). */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as PgError).code === "23505";
}

/** Postgres check_violation (23514): a value the table's rules don't allow. */
export function isCheckViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as PgError).code === "23514";
}

/** Postgres undefined_column (42703): the database is waiting for an update. */
export function isUndefinedColumn(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as PgError).code === "42703";
}

/** Postgres undefined_table (42P01): the same, for a whole table. */
export function isUndefinedTable(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as PgError).code === "42P01";
}

/** Rethrows a unique violation as a ConflictError on `field`. */
export function rethrowUnique(error: unknown, field: string, message: string): never {
  if (isUniqueViolation(error)) throw new ConflictError(message, field);
  throw error;
}
