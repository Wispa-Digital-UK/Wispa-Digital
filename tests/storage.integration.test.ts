import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";

/*
 * Uploads to the real private bucket through the same steps the admin and portal take: a one-time URL from the
 * server, the browser's PUT, then a signed download link. Runs only with STORAGE_TESTS=1 and the Supabase keys in
 * .env.local; every file goes under portal/qa-test-…/ and is deleted at the end.
 */
const enabled = process.env.STORAGE_TESTS === "1";

const files = {
  "QA-TEST.pdf": "application/pdf",
  "QA-TEST.docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "QA-TEST.png": "image/png",
  "QA-TEST.zip": "application/zip",
} as const;

describe("private file storage", { skip: !enabled && "set STORAGE_TESTS=1 to run against the real bucket" }, () => {
  const created: string[] = [];
  const client = `qa-test-${randomUUID()}`;
  let storage: typeof import("@/lib/storage");
  let upload: typeof import("@/lib/signed-upload");

  before(async () => {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const match = /^([A-Z_]+)=(.*)$/.exec(line);
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
    storage = await import("@/lib/storage");
    upload = await import("@/lib/signed-upload");
  });

  after(async () => {
    if (created.length) await storage.removeObjects(storage.privateBucket(), created);
  });

  async function send(kind: string, name: string, type: string, bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const ticket = await storage.createSignedUpload(storage.privateBucket(), `portal/${client}/${kind}/${randomUUID()}/${name}`);
    created.push(ticket.path);
    return upload.putSignedUpload(ticket, new File([new Uint8Array(bytes)], name, { type }));
  }

  for (const kind of ["deliverables", "documents", "messages"]) {
    test(`PDF, DOCX, PNG and ZIP upload to ${kind} and download intact`, async () => {
      for (const [name, type] of Object.entries(files)) {
        const bytes = new TextEncoder().encode(`${name} for ${kind} ${randomUUID()}`);
        const path = await send(kind, name, type, bytes);
        const info = await storage.objectInfo(storage.privateBucket(), path);
        assert.equal(info?.mimeType, type);
        assert.equal(info?.size, bytes.length);
        const link = await storage.signedDownloadUrl(storage.privateBucket(), path, name, 60);
        const downloaded = new Uint8Array(await (await fetch(link)).arrayBuffer());
        assert.deepEqual(downloaded, bytes);
      }
    });
  }

  test("MP4, MOV and WebM videos upload to shared and documents and download intact", async () => {
    for (const [name, type] of [["QA-TEST.mp4", "video/mp4"], ["QA-TEST.mov", "video/quicktime"], ["QA-TEST.webm", "video/webm"]] as const) {
      for (const kind of ["shared", "documents"]) {
        const bytes = new TextEncoder().encode(`${name} for ${kind} ${randomUUID()}`);
        const path = await send(kind, name, type, bytes);
        assert.equal((await storage.objectInfo(storage.privateBucket(), path))?.mimeType, type);
        const link = await storage.signedDownloadUrl(storage.privateBucket(), path, name, 60);
        assert.deepEqual(new Uint8Array(await (await fetch(link)).arrayBuffer()), bytes);
      }
    }
  });

  test("a type storage doesn't take is refused with a message that says so", async () => {
    await assert.rejects(send("messages", "QA-TEST.html", "text/html", new TextEncoder().encode("<p>no</p>")), /isn't a type of file we can store/);
  });

  test("a file over the bucket's limit is refused as too large", async () => {
    const bucket = Number(process.env.STORAGE_TEST_LIMIT_MB ?? 50);
    await assert.rejects(send("messages", "QA-TEST-big.pdf", "application/pdf", new Uint8Array(bucket * 1024 * 1024 + 1)), /too large/);
  });

  test("a download link only works for the file it was signed for", async () => {
    const path = await send("documents", "QA-TEST.pdf", "application/pdf", new TextEncoder().encode("one"));
    const link = new URL(await storage.signedDownloadUrl(storage.privateBucket(), path, "QA-TEST.pdf", 60));
    link.pathname = link.pathname.replace(/QA-TEST\.pdf$/, "other.pdf");
    assert.notEqual((await fetch(link)).status, 200);
  });
});
