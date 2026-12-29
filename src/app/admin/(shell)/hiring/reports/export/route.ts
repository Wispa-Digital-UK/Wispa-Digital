import { ConflictError, NotFoundError } from "@/lib/errors";
import { can } from "@/lib/permissions";
import { getAdminSession } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { exportHiringReport } from "@/services/hiring-reports";

const plain = (message: string, status: number) => new Response(message, { status, headers: { "Cache-Control": "no-store" } });

/** A job's CV screening report as an Excel file. */
export async function GET(request: Request) {
  const actor = await getAdminSession();
  if (!actor) return plain("Sign in to download this report.", 401);
  if (!can(actor, "applicants:export")) return plain("You don’t have access to this report.", 403);
  const job = idSchema.safeParse(new URL(request.url).searchParams.get("job"));
  if (!job.success) return plain("Pick a job first.", 400);
  try {
    const { filename, file } = await exportHiringReport(actor, job.data);
    return new Response(file, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError) return plain("This job no longer exists.", 404);
    if (error instanceof ConflictError) return plain(error.message, 409);
    throw error;
  }
}
