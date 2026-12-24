import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { whatsappCountryFor, whatsappHref, whatsappMessage, whatsappNumber, whatsappValues } from "@/lib/whatsapp";

describe("whatsappNumber", () => {
  test("keeps a number that already has its country code", () => {
    assert.equal(whatsappNumber("+92 300 1234567", "44"), "923001234567");
    assert.equal(whatsappNumber("0092-300-1234567", "44"), "923001234567");
    assert.equal(whatsappNumber("+44 (0)7700 900123", "92"), "447700900123");
  });

  test("reads a local number in the job's country", () => {
    assert.equal(whatsappNumber("0300 1234567", "92"), "923001234567");
    assert.equal(whatsappNumber("07700 900123", "44"), "447700900123");
    assert.equal(whatsappNumber("3001234567", "92"), "923001234567");
  });

  test("takes eleven digits or more without a leading 0 to carry their code", () => {
    assert.equal(whatsappNumber("923001234567", "44"), "923001234567");
  });

  test("refuses what can't be a phone number", () => {
    assert.equal(whatsappNumber("dsgdsgds", "92"), null);
    assert.equal(whatsappNumber("12345", "92"), null);
    assert.equal(whatsappNumber("", "92"), null);
    assert.equal(whatsappNumber(null, "92"), null);
    assert.equal(whatsappNumber("+0123456789", "92"), null);
  });
});

describe("whatsappCountryFor", () => {
  test("follows the job's location, else the UK", () => {
    assert.equal(whatsappCountryFor("Pakistan"), "92");
    assert.equal(whatsappCountryFor("Lahore (hybrid)"), "92");
    assert.equal(whatsappCountryFor("Manchester, UK"), "44");
    assert.equal(whatsappCountryFor("Remote"), "44");
    assert.equal(whatsappCountryFor(null), "44");
  });
});

describe("whatsapp messages", () => {
  const values = whatsappValues({ name: "Sara Khan", jobTitle: "Designer" }, "Wispa Digital", "Ali");

  test("are filled for the candidate", () => {
    assert.equal(whatsappMessage("general", values), "Hi Sara, this is Ali from Wispa Digital about your application for Designer.");
  });

  test("end with the confirm link when there is one", () => {
    const text = whatsappMessage("general", values, "https://example.com/interview/abc");
    assert.ok(text.endsWith("here: https://example.com/interview/abc"));
  });

  test("drop the place line when an interview has none", () => {
    const text = whatsappMessage("interview", { ...values, interview_title: "Screening call", interview_date: "Thursday", interview_time: "10:00 to 10:45", time_zone: "GMT" });
    assert.ok(!text.includes("Where:"));
    assert.ok(text.includes("Your Screening call for Designer is on Thursday, 10:00 to 10:45 (GMT)."));
  });

  test("open in WhatsApp with the text typed in", () => {
    assert.equal(whatsappHref("923001234567", "Hi & bye"), "https://wa.me/923001234567?text=Hi%20%26%20bye");
    assert.equal(whatsappHref("923001234567", "  "), "https://wa.me/923001234567");
  });
});
