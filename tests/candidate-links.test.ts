import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { aiTraineeSetup } from "@/config/scoring";
import { isPageOn, linksOf, linkToKeep } from "@/lib/candidate-links";
import { scoreCv, storyOf } from "@/lib/cv-score";
import { buildReport } from "@/lib/hiring-report";
import { applicationSchema } from "@/lib/validations/inbox";
import type { CvFacts, CvProfile, ScoringSetup } from "@/types/models/scoring";

const cv: CvProfile = { degree: null, university: null, graduation: null, location: "Lahore", linkedin: "linkedin.com/in/cv", github: "github.com/cv" };
const none = { location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null };

describe("location and links", () => {
  test("what they gave wins, the CV fills in the rest, and an emptied one stays empty", () => {
    assert.deepEqual(linksOf(none, cv), { location: "Lahore", linkedin: "linkedin.com/in/cv", github: "github.com/cv" });
    assert.deepEqual(linksOf({ ...none, location: "Karachi", githubUrl: "" }, cv), { location: "Karachi", linkedin: "linkedin.com/in/cv", github: null });
    assert.deepEqual(linksOf(none, null), { location: null, linkedin: null, github: null });
  });

  test("a LinkedIn address in the old portfolio box counts as their LinkedIn; a website doesn't", () => {
    assert.equal(linksOf({ ...none, portfolioUrl: "https://www.linkedin.com/in/old" }, cv).linkedin, "https://www.linkedin.com/in/old");
    assert.equal(linksOf({ ...none, portfolioUrl: "site.com" }, cv).linkedin, "linkedin.com/in/cv");
  });

  test("saving keeps the ones HR left alone on the CV's", () => {
    assert.equal(linkToKeep(null, "Lahore", "Lahore"), null);
    assert.equal(linkToKeep(null, "Lahore", null), "");
    assert.equal(linkToKeep(null, null, null), null);
    assert.equal(linkToKeep("Lahore", "Lahore", "Multan"), "Multan");
  });

  test("only real LinkedIn and GitHub pages are taken", () => {
    for (const address of ["linkedin.com/in/a", "https://www.linkedin.com/in/a", "Https://pk.LinkedIn.com/in/a"]) assert.ok(isPageOn("linkedin", address), address);
    for (const address of ["linkedin", "linkedin.com/", "notlinkedin.com/in/a", "https://evil.com/linkedin.com/in/a", "javascript:alert(1)//linkedin.com/a"]) assert.ok(!isPageOn("linkedin", address), address);
    assert.ok(isPageOn("github", "github.com/a") && !isPageOn("github", "gitlab.com/a"));
  });

  test("the form takes an application without them, and one from a page opened before they were added", () => {
    const form = { jobId: "", name: "A", email: "a@example.invalid", cvPath: `cv/${"0".repeat(36)}/a.pdf`, cvFilename: "a.pdf" };
    const old = applicationSchema.parse(form);
    assert.deepEqual([old.location, old.linkedinUrl, old.githubUrl], [null, null, null]);
    assert.equal(applicationSchema.parse({ ...form, linkedinUrl: "", githubUrl: " github.com/a " }).githubUrl, "github.com/a");
    assert.equal(applicationSchema.safeParse({ ...form, githubUrl: "my github" }).success, false);
  });
});

const { candidates } = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as { candidates: { sections: [string, string][]; facts: CvFacts }[] };
const [first] = candidates;
const text = first.sections.map(([heading, body]) => `${heading}\n${body}`).join("\n\n");
const concerns = (facts: Partial<CvFacts>, setup: ScoringSetup = aiTraineeSetup) => {
  const { result, suggestion, total } = scoreCv(setup, text, text, "", { ...first.facts, ...facts }, "2026-12-29");
  return storyOf(setup, result, suggestion, total).concerns;
};

describe("concerns", () => {
  test("no GitHub link, only when the job gives points for one", () => {
    assert.ok(concerns({ github: false }).includes("No GitHub link"));
    assert.ok(!concerns({ github: true }).includes("No GitHub link"));
    const unscored = { ...aiTraineeSetup, evidence: { ...aiTraineeSetup.evidence, githubPoints: 0 } };
    assert.ok(!concerns({ github: false }, unscored).includes("No GitHub link"));
    const skillsOnly = { ...aiTraineeSetup, categories: aiTraineeSetup.categories.filter((category) => category.from === "skills") };
    assert.ok(skillsOnly.categories.length > 0);
    assert.deepEqual(concerns({ github: false, degree: "other" }, skillsOnly).filter((line) => /GitHub|Degree/.test(line)), []);
  });

  test("a degree that isn't relevant, or isn't clear", () => {
    assert.ok(concerns({ degree: "other" }).includes("Degree not relevant to this job"));
    assert.ok(concerns({ degree: null }).some((line) => line.startsWith("Degree unclear")));
    assert.ok(!concerns({ degree: "related" }).some((line) => line.startsWith("Degree")));
  });

  test("experience above the job's most", () => {
    assert.ok(concerns({ years: 6, student: false }).some((line) => line.includes("6 years of professional experience")));
  });
});

test("the report shows corrected links, and strengths only in the top ten", () => {
  const { result, suggestion, total } = scoreCv(aiTraineeSetup, text, text, "", first.facts, "2026-12-29");
  const person = { id: "1", name: "A", email: "a@example.invalid", phone: null, ...none, location: "Karachi", githubUrl: "github.com/new", cvFilename: "cv.pdf", status: "new" as const, progress: null, secondCheck: null, createdAt: new Date(0), total, suggestion, result, otherFiles: [] };
  const report = buildReport({ job: { title: "AI Trainee", slug: "ai", positions: 1, setup: aiTraineeSetup }, people: [person] }, "today");
  const cell = (label: string) => report.evaluation.rows[0][report.evaluation.columns.findIndex((column) => column.label === label)];
  assert.deepEqual([cell("Location"), cell("GitHub")], ["Karachi", "github.com/new"]);
  assert.match(String(report.summary.top.rows[0][4]), /^Strong in .*\.$/);
  assert.doesNotMatch(String(report.summary.top.rows[0][4]), /Not found/);
});
