import type { PhotoRoute } from "@/types/common";

/*
 * Profile photos sit in the private bucket at portal/<client id>/photos/<user id>/<uuid>.webp, and users.image holds
 * that path. Pages show them through routes that check who is asking. The file's uuid is part of the address, so a
 * new photo gets a new address and the browser may keep each one for good.
 */

const STORED = /^portal\/[0-9a-f-]{36}\/photos\/[0-9a-f-]{36}\/([0-9a-f-]{36})\.webp$/;

/** True for a photo this site stored. users.image could one day hold something else, such as a sign-in provider's picture. */
export const isStoredPhoto = (image: string | null): image is string => Boolean(image && STORED.test(image));

export const photoPath = (clientId: string, userId: string, fileId: string) => `portal/${clientId}/photos/${userId}/${fileId}.webp`;

/** Where a page shows someone's photo, or null when they haven't added one. */
export function photoUrl(route: PhotoRoute, userId: string, image: string | null): string | null {
  const version = image?.match(STORED)?.[1];
  return version ? `${route}/${userId}?v=${version}` : null;
}

/** A stored photo as the routes answer with it, or 404 when there is none to show. */
export function photoResponse(photo: Buffer | null): Response {
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
