import { can } from "@/lib/permissions";
import { photoResponse } from "@/lib/profile-photo";
import { getAdminSession } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getClientLoginPhoto } from "@/services/portal-access";

/** A client login's profile photo, for staff who can see clients. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/photos/[userId]">) {
  const actor = await getAdminSession();
  if (!actor) return new Response("Sign in to see this photo.", { status: 401 });
  if (!can(actor, "clients:view")) return new Response("You don’t have access to this photo.", { status: 403 });
  const { userId } = await params;
  if (!idSchema.safeParse(userId).success) return photoResponse(null);
  const photo = await getClientLoginPhoto(actor, userId).catch((error: unknown) => {
    console.error("[clients] photo failed", error);
    return null;
  });
  return photoResponse(photo);
}
