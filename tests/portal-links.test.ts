import assert from "node:assert/strict";
import { test } from "node:test";
import { isPortalPath } from "@/lib/portal-links";

test("a client's notification only takes them to a plain portal page", () => {
  assert.equal(isPortalPath("/portal"), true);
  assert.equal(isPortalPath("/portal/projects/5929ec9f-e12e-4b52-9d38-fee8243a0b02"), true);
  assert.equal(isPortalPath("/portal/messages"), true);
  assert.equal(isPortalPath("/admin/projects/5929ec9f-e12e-4b52-9d38-fee8243a0b02?tab=files"), false);
  assert.equal(isPortalPath("https://example.com/portal"), false);
  assert.equal(isPortalPath("//example.com/portal"), false);
  assert.equal(isPortalPath("/portal/../admin"), false);
  assert.equal(isPortalPath("/portal/projects?x=1"), false);
});
