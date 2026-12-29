import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { aiTraineeSetup } from "@/config/scoring";
import { fitting, sentencesOf } from "@/lib/cv-excerpt";
import { readFacts, readProfile } from "@/lib/cv-facts";
import { placeIn } from "@/lib/cv-place";
import { scoreCv } from "@/lib/cv-score";
import { sectionsOf } from "@/lib/cv-sections";
import { readCv } from "@/lib/cv-text";
import { buildReport } from "@/lib/hiring-report";
import { changeSetup } from "@/lib/scoring-setup";
import type { ScoringSetup } from "@/types/models/scoring";
import { docxOf, pdfOf, zipOf } from "./setup/cv-files";

const TODAY = "2026-12-29";
const setup: ScoringSetup = { ...aiTraineeSetup, evidence: { ...aiTraineeSetup.evidence, words: ["shopify"] } };
const cv = `Maya Khan
Full Stack Shopify Developer
maya@example.invalid | +00 222 222 2222 | Lahore, Pakistan (Remote)
github.com/maya-sample | maya.example.invalid
Profile
Shopify developer with 4 years of experience.
Experience
Shopify Developer, Fictional Brands Ltd Aug 2024 – Present
• Maintain 3 in-house Shopify stores with a combined 40,000 monthly orders.
• Built a Laravel app that prints packing slips and updates tracking numbers
automatically.
• Raised the mobile conversion rate from 1.6% to 2.2% through product page A/B tests, over four long months of work with the design team.
Education and certification
BSc Information Technology, Placeholder University 2018 – 2022
Cloud fundamentals certificate 2023`;
const profile = (text: string) => readProfile(text, sectionsOf(text), TODAY);
const study = (line: string) => profile(`Education\n${line}`);

describe("1. the university's name has no years in it", () => {
  test("however the years are written", () => {
    for (const line of [
      "BSc Information Technology, Placeholder University 2018 – 2022",
      "BSc Information Technology, Placeholder University (2018-2022)",
      "BSc Information Technology, Placeholder University, Sep 2018 - June 2022",
      "BSc Information Technology, Placeholder University | Expected June 2027",
      "BSc Information Technology, Placeholder University 09/2018 – 06/2022",
      "2018 – 2022 Placeholder University, BSc Information Technology",
    ]) assert.equal(study(line).university, "Placeholder University", line);
  });
  test("a name with a month's letters in it stays whole", () => assert.equal(study("BS Computer Science, University of Maryland 2020").university, "University of Maryland"));
  test("the degree has none either, and its year isn't a later certificate's", () => {
    assert.equal(study("BSc Information Technology 2018 – 2022, Placeholder University").degree, "BSc Information Technology");
    assert.equal(profile(cv).graduation, "2022");
  });
});

describe("2. the work quoted in the report", () => {
  const work = readFacts(sectionsOf(cv), cv, setup, TODAY).quotes.work ?? "";
  test("doesn't repeat the heading and ends at a full sentence", () => {
    assert.ok(work.startsWith("Shopify Developer, Fictional Brands Ltd"), work);
    assert.ok(work.endsWith("updates tracking numbers automatically."), work);
  });
  test("numbers and small words don't end a sentence", () => {
    assert.deepEqual(sentencesOf("1. Chatbot for\nshops. Uses React e.g. hooks. Raised sales by 2.2% in May."), ["1. Chatbot for shops.", "Uses React e.g. hooks.", "Raised sales by 2.2% in May."]);
  });
  test("one long sentence ends at a word, and says so", () => {
    const cut = fitting(["word ".repeat(100).trim()], 50, " ");
    assert.match(cut, /word…$/);
    assert.ok(cut.length <= 50);
  });
});

describe("3. location and LinkedIn from the CV", () => {
  test("a place without a label, in the contact line", () => {
    assert.equal(profile(cv).location, "Lahore, Pakistan");
    assert.equal(placeIn("Maya Khan\nmaya@example.invalid | City, Country (Remote)"), "City, Country");
    assert.equal(placeIn("Maya Khan\n12 Mall Road, Lahore, Pakistan"), "Lahore, Pakistan");
    assert.equal(placeIn("Maya Khan\nLocation: Karachi | maya@example.invalid"), "Karachi");
  });
  test("names, titles and employers aren't places", () => {
    for (const text of ["Khan, Maya | maya@example.invalid", "Maya Khan\nShopify Developer, Team Lead | maya@example.invalid", "Maya Khan\nmaya@example.invalid\nExperience\nFictional Brands, Pakistan"]) assert.equal(placeIn(text), null, text);
  });
  test("a LinkedIn page in the text, not a company's", () => {
    assert.equal(profile("Maya Khan\nwww.linkedin.com/in/maya | x").linkedin, "www.linkedin.com/in/maya");
    assert.equal(profile("Maya Khan\nlinkedin.com/company/brands").linkedin, null);
  });
  test("one behind the word LinkedIn, in a PDF and in a Word file", async () => {
    const lines = [...cv.split("\n").map((line) => line.replace(/[^\x20-\x7e]/g, "-")), "LinkedIn"];
    const address = "https://www.linkedin.com/in/maya";
    const pdf = await readCv(pdfOf(lines, address));
    assert.deepEqual(pdf.ok && pdf.links, [address]);
    assert.ok(pdf.ok && !pdf.text.includes(address));
    // docxOf's own parts, with the link beside them.
    const { unzipSync, strFromU8 } = await import("fflate");
    const parts = Object.fromEntries(Object.entries(unzipSync(docxOf(lines))).map(([name, part]) => [name, strFromU8(part)]));
    const rels = `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${address}" TargetMode="External"/><Relationship Id="r8" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.invalid/x" TargetMode="External"/></Relationships>`;
    const word = await readCv(zipOf({ ...parts, "word/_rels/document.xml.rels": rels }));
    assert.deepEqual(word.ok && word.links, [address]);
  });
});

describe("4. the order of the categories", () => {
  const keys = (value: ScoringSetup) => value.categories.map((category) => category.key);
  test("moves one place, and not past an end", () => {
    const [first, second, ...rest] = keys(aiTraineeSetup);
    assert.deepEqual(keys(changeSetup(aiTraineeSetup, { type: "move-category", key: second, by: -1 })), [second, first, ...rest]);
    assert.deepEqual(keys(changeSetup(aiTraineeSetup, { type: "move-category", key: first, by: 1 })), [second, first, ...rest]);
    assert.equal(changeSetup(aiTraineeSetup, { type: "move-category", key: first, by: -1 }), aiTraineeSetup);
    assert.equal(changeSetup(aiTraineeSetup, { type: "move-category", key: keys(aiTraineeSetup).at(-1)!, by: 1 }), aiTraineeSetup);
  });
  test("the report follows it, with each column's own points, and no score changes", () => {
    const last = aiTraineeSetup.categories.at(-1)!;
    const moved = changeSetup(aiTraineeSetup, { type: "move-category", key: last.key, by: -1 });
    const { total, suggestion, result } = scoreCv(aiTraineeSetup, cv, cv, "", {}, TODAY);
    assert.equal(scoreCv(moved, cv, cv, "", {}, TODAY).total, total);
    const person = { id: "1", name: "Maya Khan", email: "maya@example.invalid", phone: null, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, cvFilename: "cv.pdf", status: "new" as const, progress: null, secondCheck: null, createdAt: new Date(0), total, suggestion, result, otherFiles: [] };
    const { evaluation, rubric } = buildReport({ job: { title: "T", slug: "t", positions: 1, setup: moved }, people: [person] }, "today");
    const columns = moved.categories.map((category) => `${category.reportName || category.name} (/${category.points})`);
    assert.deepEqual(evaluation.columns.slice(4, 4 + columns.length).map((column) => column.label), columns);
    assert.deepEqual(evaluation.rows[0].slice(4, 4 + columns.length), moved.categories.map((category) => result.categories.find((item) => item.key === category.key)!.points));
    assert.deepEqual(rubric.categories.rows.slice(0, -1).map((row) => row[0]), moved.categories.map((category) => category.name));
    assert.deepEqual(evaluation.links, ["/admin/hiring/applicants/1"]);
  });
});
