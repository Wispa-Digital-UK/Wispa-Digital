import { getPortalSession } from "@/lib/portal-auth";
import { photoResponse } from "@/lib/profile-photo";
import { idSchema } from "@/lib/validations/common";
import { getPortalPhoto } from "@/services/portal-account";

/** A profile photo for a signed-in client: their own or a colleague's. Anyone else's is 404, the same as no photo. */
export async function GET(_request: Request, { params }: RouteContext<"/portal/photos/[userId]">) {
  const actor = await getPortalSession();
  if (!actor) return new Response("Sign in to see this photo.", { status: 401 });
  const { userId } = await params;
  if (!idSchema.safeParse(userId).success) return photoResponse(null);
  const photo = await getPortalPhoto(actor, userId).catch((error: unknown) => {
    console.error("[portal] photo failed", error);
    return null;
  });
  return photoResponse(photo);
}
