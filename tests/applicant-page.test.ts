import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";

/*
 * Addresses that lead to no applicant or interview, with the session and every read mocked: nothing reaches a database.
 */
const MISSING = "11111111-1111-4111-8111-111111111111";
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

describe("an address with no applicant or interview behind it", () => {
  const read = mock.fn(async (): Promise<null> => null);
  let applicantPage: (id: string) => Promise<unknown>;
  let interviewPage: (id: string) => Promise<unknown>;

  before(async () => {
    const actor = { userId: MISSING, name: "QA", email: "qa@example.com", role: "admin", permissions: ["applicants:view", "interviews:view"] };
    mock.module("next/cache", { namedExports: { cacheTag: () => undefined, cacheLife: () => undefined, refresh: () => undefined, revalidateTag: () => undefined, updateTag: () => undefined, revalidatePath: () => undefined } });
    mock.module("@/lib/session", { namedExports: { requireAdmin: async () => actor, requirePermission: async () => actor, getAdminSession: async () => actor } });
    mock.module("@/lib/db", { namedExports: { query: async () => [], queryOne: read, getPool: () => assert.fail("no pool here"), transaction: () => assert.fail("nothing is written") } });
    mock.module("@/services/site-settings", { namedExports: { getBillingSender: async () => ({ name: "Wispa" }) } });
    const params = (id: string) => ({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });
    const applicant = await import("@/app/admin/(shell)/hiring/applicants/[id]/page");
    const interview = await import("@/app/admin/(shell)/hiring/interviews/[id]/page");
    applicantPage = (id) => applicant.default(params(id));
    interviewPage = (id) => interview.default(params(id));
  });

  beforeEach(() => read.mock.resetCalls());
  after(() => mock.reset());

  for (const id of ["shortlisted", "123", `${MISSING}x`]) {
    test(`"${id}" is not found, without asking the database`, async () => {
      await assert.rejects(applicantPage(id), NOT_FOUND);
      await assert.rejects(interviewPage(id), NOT_FOUND);
      assert.equal(read.mock.callCount(), 0);
    });
  }

  test("a proper id that belongs to nobody is not found", async () => {
    await assert.rejects(applicantPage(MISSING), NOT_FOUND);
    await assert.rejects(interviewPage(MISSING), NOT_FOUND);
    assert.ok(read.mock.callCount() > 0);
  });

  test("the page says so and leads back to the applicants", async () => {
    const { default: NotFound } = await import("@/app/admin/(shell)/hiring/applicants/[id]/not-found");
    const html = renderToStaticMarkup(NotFound() as ReactElement);
    assert.match(html, /Applicant not found/);
    assert.match(html, /href="\/admin\/hiring\/applicants"[^>]*>Back to applicants</);
  });
});
