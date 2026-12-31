import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { aiTraineeSetup, blankSetup } from "@/config/scoring";
import { newSkill } from "@/lib/scoring-setup";
import { countSkills, matchOf, skillTerms, skillWeights } from "@/lib/second-check";
import type { ScoringSetup } from "@/types/models/scoring";

interface Skill {
  name: string;
  points: number;
  words: string[];
}
const book = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as {
  candidates: { id: string; readable: boolean; sections: [string, string][]; match: number }[];
  jobs: { "JD-001": { text: string }; "JD-002": { text: string; skills: Skill[] } };
};
const withSkills = (skills: Partial<Skill>[]): ScoringSetup => ({ ...blankSetup, categories: [{ ...blankSetup.categories[0], skills: skills.map(newSkill) }] });

describe("the second check", () => {
  const terms = skillTerms([aiTraineeSetup, withSkills(book.jobs["JD-002"].skills)]);
  const jobs = [book.jobs["JD-001"].text, book.jobs["JD-002"].text].map((text) => countSkills(text, terms));
  const cvs = book.candidates.map((person) => (person.readable ? countSkills(person.sections.map(([, text]) => text).join("\n"), terms) : {}));
  const weights = skillWeights([...jobs, ...cvs]);

  test("has the workbook's 34 skills and gives its match for all twelve people", () => {
    assert.equal(terms.length, 34);
    assert.deepEqual(
      cvs.map((cv) => matchOf(cv, jobs[0], weights)),
      book.candidates.map((person) => person.match),
    );
  });

  test("sends the marketer to the marketing job", () => {
    assert.equal(matchOf(cvs[10], jobs[1], weights), 94.3);
    const others = cvs.filter((_, index) => index !== 10).map((cv) => matchOf(cv, jobs[1], weights));
    assert.ok(others.every((match) => match === 0));
  });

  test("a skill two jobs share is one skill, with the words of both", () => {
    const shared = skillTerms([withSkills([{ name: "Python", words: ["python"] }]), withSkills([{ name: "python ", words: ["py"] }, { name: "Go", words: [] }])]);
    assert.deepEqual(shared, [
      { key: "go", words: ["go"] },
      { key: "python", words: ["py", "python"] },
    ]);
  });

  test("counts whole words, overlapping ones once, and not what someone says they lack", () => {
    const some = skillTerms([withSkills([{ name: "Java" }, { name: "Google Ads", words: ["google ads", "ads"] }, { name: "Docker" }])]);
    assert.deepEqual(countSkills("JavaScript. Google Ads, then more ads. No experience with Docker.", some), { "google ads": 2 });
  });

  test("a text without skills matches nothing", () => {
    assert.equal(matchOf({}, jobs[0], weights), 0);
    assert.equal(matchOf(jobs[0], jobs[0], weights), 100);
  });
});
