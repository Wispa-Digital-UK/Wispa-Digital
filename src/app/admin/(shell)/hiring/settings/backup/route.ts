import { todayIn } from "@/lib/dates";
import { cleanName } from "@/lib/drive-names";
import { getAdminSession } from "@/lib/session";
import { backupFilterSchema } from "@/lib/validations/drive";
import { listBackupParts, streamBackup } from "@/services/backup-download";

export const maxDuration = 300;

const plain = (message: string, status: number) => new Response(message, { status, headers: { "Cache-Control": "no-store" } });

/** The CVs and the candidate list as a ZIP: everyone's, or one department's or year's. Admins only. */
export async function GET(request: Request) {
  const actor = await getAdminSession();
  if (!actor) return plain("Sign in to download the backup.", 401);
  if (actor.role !== "admin") return plain("Only an admin can download the backup.", 403);
  const filter = backupFilterSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!filter.success) return plain("That part of the backup doesn’t exist.", 400);
  const part = filter.data.department ? (await listBackupParts(actor)).find((item) => item.department === filter.data.department && (item.year ?? undefined) === filter.data.year) : null;
  // Only plain letters in the header; the folders inside have the full names.
  const label = part ? ` - ${cleanName(part.label).replace(/[^\w ,.-]/g, "_")}` : "";
  return new Response(await streamBackup(actor, filter.data), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Wispa hiring backup ${todayIn()}${label}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
