import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { ATTACHMENT_RULES } from "@/config/options";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { fileProblem, uploadType } from "@/lib/file-check";
import { putSignedUpload, sendToStorage } from "@/lib/signed-upload";

const MB = 1024 * 1024;
const file = (name: string, type: string, size = 9 * 1024) => ({ name, type, size });

describe("fileProblem", () => {
  test("PDF, DOCX, PNG and ZIP pass in the admin (50 MB) and the portal (10 MB)", () => {
    for (const rules of [PROJECT_FILE_RULES, ATTACHMENT_RULES]) {
      assert.equal(fileProblem(file("brief.pdf", "application/pdf"), rules), null);
      assert.equal(fileProblem(file("brief.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), rules), null);
      assert.equal(fileProblem(file("logo.png", "image/png"), rules), null);
      assert.equal(fileProblem(file("assets.zip", "application/x-zip-compressed"), rules), null);
    }
  });

  test("the size limit is the one shown on screen", () => {
    assert.equal(fileProblem(file("big.pdf", "application/pdf", 40 * MB), PROJECT_FILE_RULES), null);
    assert.match(fileProblem(file("big.pdf", "application/pdf", 51 * MB), PROJECT_FILE_RULES) ?? "", /big\.pdf is 51\.0 MB\. Files can be up to 50\.0 MB\./);
    assert.match(fileProblem(file("big.pdf", "application/pdf", 11 * MB), ATTACHMENT_RULES) ?? "", /up to 10\.0 MB/);
  });

  test("a type storage won't take is refused before uploading, naming what is allowed", () => {
    assert.match(fileProblem(file("setup.exe", "application/x-msdownload"), ATTACHMENT_RULES) ?? "", /setup\.exe isn't a type we can take\. Use PDFs, Office files/);
    assert.match(fileProblem(file("page.html", "text/html"), PROJECT_FILE_RULES) ?? "", /isn't a type we can take/);
  });

  test("MP4, MOV and WebM videos go on a project (up to 50 MB) but not in a message", () => {
    for (const video of [file("demo.mp4", "video/mp4", 40 * MB), file("walkthrough.mov", "video/quicktime", 30 * MB), file("clip.webm", "video/webm")]) {
      assert.equal(fileProblem(video, PROJECT_FILE_RULES), null);
      assert.match(fileProblem(video, ATTACHMENT_RULES) ?? "", /isn't a type we can take/);
    }
    assert.match(fileProblem(file("long.mp4", "video/mp4", 60 * MB), PROJECT_FILE_RULES) ?? "", /Files can be up to 50\.0 MB/);
    assert.match(fileProblem(file("clip.avi", "video/x-msvideo"), PROJECT_FILE_RULES) ?? "", /Use PDFs, Office files, images, videos, text or a zip/);
  });

  test("an empty file is refused", () => {
    assert.match(fileProblem(file("empty.pdf", "application/pdf", 0), ATTACHMENT_RULES) ?? "", /empty/);
  });
});

describe("uploadType", () => {
  test("names files the browser couldn't, from their extension", () => {
    assert.equal(uploadType(file("notes.docx", ""), ATTACHMENT_RULES), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    assert.equal(uploadType(file("assets.ZIP", "application/octet-stream"), ATTACHMENT_RULES), "application/zip");
    assert.equal(uploadType(file("walkthrough.MOV", ""), PROJECT_FILE_RULES), "video/quicktime");
    assert.equal(uploadType(file("brief.pdf", "application/pdf"), ATTACHMENT_RULES), "application/pdf");
    assert.equal(uploadType(file("mystery", ""), ATTACHMENT_RULES), "application/octet-stream");
  });
});

describe("putSignedUpload and sendToStorage", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });
  const ticket = { signedUrl: "https://storage.example/upload", path: "portal/client/messages/id/brief.pdf" };
  const pdf = () => new File([new Uint8Array(10)], "brief.pdf", { type: "application/pdf" });

  test("a dropped connection says so", async () => {
    globalThis.fetch = async () => {
      throw new TypeError("Failed to fetch");
    };
    await assert.rejects(putSignedUpload(ticket, pdf()), /connection dropped while sending brief\.pdf/);
  });

  test("storage's refusals become what to do about them", async () => {
    const refuse = (body: object) => async () => new Response(JSON.stringify(body), { status: 400 });
    globalThis.fetch = refuse({ statusCode: "413", error: "Payload too large", message: "The object exceeded the maximum allowed size" });
    await assert.rejects(putSignedUpload(ticket, pdf()), /too large/);
    globalThis.fetch = refuse({ statusCode: "415", error: "invalid_mime_type", message: "mime type text/html is not supported" });
    await assert.rejects(putSignedUpload(ticket, pdf()), /isn't a type of file we can store/);
    globalThis.fetch = async () => new Response("bad gateway", { status: 502 });
    await assert.rejects(putSignedUpload(ticket, pdf()), /File storage didn't take brief\.pdf just now/);
  });

  test("the server's refusal is passed on as it is, and nothing is sent", async () => {
    let sent = false;
    globalThis.fetch = async () => {
      sent = true;
      return new Response(null, { status: 200 });
    };
    const storageDown = async () => ({ ok: false as const, message: "File storage isn't answering right now, so nothing was saved. Please try again in a minute." });
    await assert.rejects(sendToStorage(pdf(), ATTACHMENT_RULES, storageDown), /File storage isn't answering right now/);
    const badType = async () => ({ ok: false as const, message: "Please fix the highlighted fields.", fieldErrors: { mimeType: ["Attach PDFs, Office files, images, text or a zip."] } });
    await assert.rejects(sendToStorage(pdf(), ATTACHMENT_RULES, badType), /Attach PDFs, Office files/);
    assert.equal(sent, false);
  });

  test("a good upload returns where the file landed", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({ Key: "x" }), { status: 200 });
    assert.equal(await sendToStorage(pdf(), ATTACHMENT_RULES, async () => ({ ok: true as const, data: ticket })), ticket.path);
  });
});
