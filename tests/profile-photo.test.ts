import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import sharp from "sharp";
import { squarePhoto } from "@/lib/image-processing";
import { isStoredPhoto, photoPath, photoResponse, photoUrl } from "@/lib/profile-photo";

const client = randomUUID();
const user = randomUUID();
const file = randomUUID();

test("a stored photo's address carries its file id, so a new photo is a new address", () => {
  const path = photoPath(client, user, file);
  assert.equal(path, `portal/${client}/photos/${user}/${file}.webp`);
  assert.equal(photoUrl("/portal/photos", user, path), `/portal/photos/${user}?v=${file}`);
  assert.equal(photoUrl("/admin/photos", user, path), `/admin/photos/${user}?v=${file}`);
  assert.notEqual(photoUrl("/portal/photos", user, photoPath(client, user, randomUUID())), photoUrl("/portal/photos", user, path));
});

test("no photo, or something that isn't one we stored, shows initials instead", () => {
  assert.equal(photoUrl("/portal/photos", user, null), null);
  assert.equal(photoUrl("/portal/photos", user, "https://example.com/me.png"), null);
  assert.equal(isStoredPhoto("https://example.com/me.png"), false);
  assert.equal(isStoredPhoto(`portal/${client}/shared/${user}/${file}.webp`), false);
  assert.equal(isStoredPhoto(photoPath(client, user, file)), true);
});

test("the routes answer with the WebP, kept privately, or 404", async () => {
  assert.equal(photoResponse(null).status, 404);
  const response = photoResponse(Buffer.from([1, 2, 3]));
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.match(response.headers.get("cache-control") ?? "", /^private/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array([1, 2, 3]));
});

test("a photo is cropped to the middle square, turned upright and stored as WebP without its EXIF", async () => {
  const wide = await sharp({ create: { width: 900, height: 400, channels: 3, background: "#3366aa" } })
    .jpeg()
    .withMetadata({ orientation: 6, exif: { IFD0: { Copyright: "QA-TEST camera" } } })
    .toBuffer();
  const square = await squarePhoto(wide, 256);
  const meta = await sharp(square).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 256);
  assert.equal(meta.height, 256);
  assert.equal(meta.exif, undefined);
  assert.equal(meta.orientation, undefined);
});

test("a file that isn't an image is refused", async () => {
  await assert.rejects(squarePhoto(Buffer.from("QA-TEST not an image"), 256));
});
