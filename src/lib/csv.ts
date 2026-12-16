import "server-only";
import { can } from "@/lib/permissions";
import { getAdminSession } from "@/lib/session";
import type { AdminActor, Permission } from "@/types/auth";
import type { CsvColumn } from "@/types/services";

/** Quotes a cell when it needs it, and stops spreadsheet apps reading it as a formula. */
function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows as CSV, with a header row from the columns' labels. */
export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const lines = [columns.map((column) => cell(column.label)), ...rows.map((row) => columns.map((column) => cell(column.value(row))))];
  return lines.map((line) => line.join(",")).join("\r\n");
}

/** A CSV download named `<name>-<yyyy-mm-dd>.csv`. The BOM makes Excel read it as UTF-8. */
export function csvResponse(name: string, csv: string): Response {
  const date = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/** A CSV download route: checks the session and the export permission, then sends whatever `load` returns. */
export async function exportCsv<T>(
  permission: Permission,
  name: string,
  columns: CsvColumn<T>[],
  load: (actor: AdminActor) => Promise<T[]>,
): Promise<Response> {
  const actor = await getAdminSession();
  if (!actor) return new Response("Sign in to download this export.", { status: 401 });
  if (!can(actor, permission)) return new Response("You don’t have access to this export.", { status: 403 });
  return csvResponse(name, toCsv(await load(actor), columns));
}
