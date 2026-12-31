import assert from "node:assert/strict";
import { after, before, describe, mock, test } from "node:test";
import type { AdminActor } from "@/types/auth";
import { docxOf } from "./setup/cv-files";

/* What the portal shows of a CV, with storage mocked: nothing is read from the real bucket. */
describe("reading a CV in the portal", () => {
  const files: Record<string, Buffer> = {};
  let getCvView: typeof import("@/services/cv-view").getCvView;
  const hr = { userId: "1", name: "HR", email: "hr@example.invalid", role: "hr", permissions: ["applicants:view"] } as unknown as AdminActor;

  before(async () => {
    mock.module("@/lib/storage", {
      namedExports: {
        privateBucket: () => "private",
        signedViewUrl: async (_bucket: string, path: string) => `https://files.example/${path}`,
        downloadObject: async (_bucket: string, path: string) => files[path],
      },
    });
    ({ getCvView } = await import("@/services/cv-view"));
  });
  after(() => mock.reset());

  test("a PDF is shown as it is", async () => {
    assert.deepEqual(await getCvView(hr, { cvPath: "cv/a.PDF" }), { kind: "pdf", url: "https://files.example/cv/a.PDF" });
  });

  test("a Word file is shown as its words", async () => {
    files["cv/b.docx"] = docxOf(["Ayesha Malik", "Built online shops with Shopify and React. ".repeat(10)]);
    const view = await getCvView(hr, { cvPath: "cv/b.docx" });
    assert.ok(view?.kind === "text");
    assert.match(view.text, /^Ayesha Malik\n[\s\S]*Shopify and React/);
  });

  test("an old Word file has to be downloaded", async () => {
    files["cv/c.doc"] = Buffer.from("d0cf11e0a1b11ae1", "hex");
    assert.deepEqual(await getCvView(hr, { cvPath: "cv/c.doc" }), { kind: "none" });
  });

  test("no CV gives nothing, and it needs permission to see applicants", async () => {
    assert.equal(await getCvView(hr, { cvPath: null }), null);
    await assert.rejects(getCvView({ ...hr, permissions: [] } as unknown as AdminActor, { cvPath: "cv/a.pdf" }));
  });
});
