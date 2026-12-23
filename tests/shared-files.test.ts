import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { safeFileName } from "@/lib/stored-upload";
import { portalShareSchema, shareUploadSchema } from "@/lib/validations/portal";
import { sharedByClient, sharedFolder } from "@/models/portal";

const client = randomUUID();
const project = randomUUID();

test("a shared file's path, as the upload ticket makes it, is one the share form accepts", () => {
  const path = `${sharedFolder(client)}${randomUUID()}/${safeFileName("QA-TEST brand guide (final).pdf", "file")}`;
  assert.match(path, /\/shared\/[0-9a-f-]{36}\/QA-TEST-brand-guide-final-.pdf$/);
  const parsed = portalShareSchema.parse({ projectId: project, title: "", file: JSON.stringify({ path, filename: "QA-TEST brand guide (final).pdf" }) });
  assert.equal(parsed.title, null);
  assert.equal(parsed.file?.path, path);
});

test("a path outside the client's shared folder, or no file at all, is refused", () => {
  const elsewhere = `portal/${client}/documents/${randomUUID()}/QA-TEST.pdf`;
  assert.equal(portalShareSchema.safeParse({ projectId: project, file: JSON.stringify({ path: elsewhere, filename: "QA-TEST.pdf" }) }).success, false);
  assert.equal(portalShareSchema.safeParse({ projectId: project, file: JSON.stringify({ path: `portal/${client}/shared/../x/QA-TEST.pdf`, filename: "x" }) }).success, false);
  assert.equal(portalShareSchema.safeParse({ projectId: project, file: "" }).success, false);
  assert.equal(portalShareSchema.safeParse({ projectId: "not-a-project", file: "" }).success, false);
});

test("asking to upload checks the type and the 50 MB limit first", () => {
  assert.equal(shareUploadSchema.safeParse({ filename: "QA-TEST.pdf", mimeType: "application/pdf", sizeBytes: 49 * 1024 * 1024 }).success, true);
  assert.equal(shareUploadSchema.safeParse({ filename: "QA-TEST.pdf", mimeType: "application/pdf", sizeBytes: 51 * 1024 * 1024 }).success, false);
  assert.equal(shareUploadSchema.safeParse({ filename: "QA-TEST.html", mimeType: "text/html", sizeBytes: 100 }).success, false);
  assert.equal(shareUploadSchema.safeParse({ filename: "QA-TEST.mp4", mimeType: "video/mp4", sizeBytes: 45 * 1024 * 1024 }).success, true);
  assert.equal(shareUploadSchema.safeParse({ filename: "QA-TEST.mov", mimeType: "video/quicktime", sizeBytes: 1024 }).success, true);
});

test("file names are made safe for storage paths", () => {
  assert.equal(safeFileName("../../etc/passwd", "file"), "..-..-etc-passwd");
  assert.equal(safeFileName("///", "file"), "file");
  assert.equal(safeFileName(`${"a".repeat(200)}.pdf`, "file").length, 120);
});

test("the client's files are told apart from the team's by their folder", () => {
  assert.equal(sharedByClient("d"), "(d.path like 'portal/%/shared/%')");
  assert.ok(sharedFolder(client).startsWith(`portal/${client}/`));
});
