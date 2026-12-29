import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { aiTraineeSetup, blankSetup } from "@/config/scoring";
import { readFacts } from "@/lib/cv-facts";
import { findSkills, scoreCv, scoreUnreadable, storyOf, suggestionFor, unclearFacts } from "@/lib/cv-score";
import { sectionsOf } from "@/lib/cv-sections";
import { cleanWords, findPhrase } from "@/lib/cv-words";
import { changeSetup, newSkill, mustHaves, pointsNote, pointsUsed, previewText, sameSetup, setupFromCriteria, setupProblems } from "@/lib/scoring-setup";
import { scoringSetupSchema } from "@/lib/validations/scoring";
import type { CvFacts, ScoringSetup } from "@/types/models/scoring";

const TODAY = "2026-12-29";

interface Person {
  id: string;
  readable: boolean;
  sections: [string, string][];
  facts: CvFacts;
  categories: Record<string, number>;
  total: number;
  suggestion: string;
}

const { candidates } = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as { candidates: Person[] };

const cvOf = (person: Pick<Person, "sections">) => person.sections.map(([heading, text]) => `${heading}\n${text}`).join("\n\n");
const score = (cv: string, facts: Partial<CvFacts> = {}, setup: ScoringSetup = aiTraineeSetup, answers = "") => scoreCv(setup, cv, cv, answers, facts, TODAY);

describe("the AI trainee workbook", () => {
  for (const person of candidates) {
    test(`${person.id}: ${person.total}, ${person.suggestion}`, () => {
      const scored = person.readable ? score(cvOf(person), person.facts) : scoreUnreadable(aiTraineeSetup, "It is a scan.");
      assert.ok(Math.abs(scored.total - person.total) <= 0.1, `${scored.total}`);
      assert.equal(scored.suggestion, person.suggestion);
      for (const category of scored.result.categories) {
        assert.ok(Math.abs(category.points - person.categories[category.key]) <= 0.1, `${category.name}: ${category.points}, not ${person.categories[category.key]}`);
      }
      assert.equal(scored.high, scored.total);
      assert.deepEqual(scored.result.unclear, []);
    });
  }

  test("the ones without Python are turned away for that, by name", () => {
    const missing = candidates.filter((person) => person.readable && score(cvOf(person), person.facts).result.missing.length);
    assert.deepEqual(missing.map((person) => person.id), ["APP-010", "APP-011"]);
    const { result, suggestion, total } = score(cvOf(missing[0]), missing[0].facts);
    assert.ok(storyOf(aiTraineeSetup, result, suggestion, total).concerns.includes("Must-have not found in CV: Python"));
  });
});

describe("the limits", () => {
  const known = { years: 1, student: false };
  const suggest = (total: number, years = 1, student = false) => suggestionFor(aiTraineeSetup, total, [], { years, student });

  test("exactly 85 and 70 are in, a tenth below isn't", () => {
    assert.deepEqual([85, 84.9, 70, 69.9].map((total) => suggest(total)), ["accept", "waitlist", "waitlist", "reject"]);
  });
  test("exactly 3.5 years is fine, more isn't, and students are never over-experienced", () => {
    assert.deepEqual([suggest(90, 3.5), suggest(90, 3.6), suggest(90, 6, true)], ["accept", "over_experienced", "accept"]);
  });
  test("a low score or a missing must-have comes before experience", () => {
    assert.equal(suggest(60, 9), "reject");
    assert.equal(suggestionFor(aiTraineeSetup, 100, ["Python"], known), "reject");
  });
  test("a job without a maximum never says over-experienced", () => {
    assert.equal(suggestionFor({ ...aiTraineeSetup, maxYears: null }, 90, [], { years: 30, student: false }), "accept");
  });
});

describe("finding skills", () => {
  const place = (words: string[], cv: string, less = true, answers = "") => {
    const setup = { ...blankSetup, categories: [{ ...blankSetup.categories[0], points: 10, skills: [newSkill({ name: "It", points: 10, words, lessIfListed: less })] }] };
    const [skill] = findSkills(setup, sectionsOf(cv), answers);
    return { place: skill.place, points: skill.points, quote: skill.quote, mentioned: skill.mentioned };
  };

  test("Java isn't JavaScript", () => {
    assert.equal(place(["java"], "Skills\nJavaScript, TypeScript").place, "none");
    assert.equal(place(["java"], "Skills\nJavaScript, Java").place, "listed");
  });
  for (const [word, line] of [["Node.js", "Built APIs in Node.js."], ["node js", "Built APIs in Node.JS"], ["C++", "Wrote C++, tested"], ["C#", "Games in C#."], ["CI/CD", "Set up CI / CD"], ["scikit-learn", "Used Scikit Learn"], [".NET", "ASP.NET sites"]]) {
    test(`"${word}" is found in "${line}"`, () => assert.equal(place([word], `Projects\n${line}`).place, "used"));
  }
  for (const [word, line] of [["C++", "Games in C#"], ["C", "Games in C++ and C#"], ["rag", "Storage and drag"], ["Python", "I have no experience with Python"]]) {
    test(`"${word}" isn't found in "${line}"`, () => assert.equal(place([word], `Projects\n${line}`).place, "none"));
  }
  test("only listed is worth 60% where that rule is on, and everything where it is off", () => {
    assert.equal(place(["docker"], "Skills\nDocker").points, 6);
    assert.equal(place(["docker"], "Skills\nDocker", false).points, 10);
    assert.equal(place(["docker"], "Skills\nDocker\nExperience\nRan Docker in production").points, 10);
  });
  test("without headings a skill counts as only listed, and HR is told", () => {
    const cv = "Built a chatbot in Python with LangChain and OpenAI for the university and wrote the tests.";
    assert.equal(place(["langchain"], cv).points, 6);
    assert.match(score(cv).reviewReasons.join(" "), /no heading for projects or work/);
  });
  test("a cover letter earns nothing, but shows", () => {
    assert.deepEqual(place(["docker"], "Skills\nGit", true, "I use Docker daily."), { place: "none", points: 0, quote: null, mentioned: true });
  });
  test("the quote is the CV's own line", () => assert.equal(place(["docker"], "Experience\nShipped it with Docker on AWS").quote, "Shipped it with Docker on AWS"));
  test("words are cleaned alike on both sides", () => assert.equal(findPhrase(cleanWords("REST-API's and (REST) APIs"), "rest api").length, 1));
});

describe("facts", () => {
  const read = (cv: string) => readFacts(sectionsOf(cv), cv, aiTraineeSetup, TODAY).facts;

  test("a clear CV gives them all", () => {
    const facts = read(
      [
        "Sara Test", "github.com/sara-test", "",
        "Projects", "1. Chatbot in Python", "2. Sales forecast with Pandas", "3. Garden planner on paper",
        "Experience", "AI Intern, Acme", "Jun 2025 - Aug 2025", "Trained machine learning models",
        "Education", "BS Computer Science, Test University, 2021 - 2025", "Final-year project: RAG search. Won a hackathon.",
      ].join("\n"),
    );
    assert.deepEqual(facts, { projects: 2, work: 4, github: true, finalYear: true, extra: true, degree: "relevant", student: false, years: 0, internship: 0.3 });
  });
  test("what isn't clear is unknown, never guessed", () => {
    const facts = read("Summary\nPython developer\nSkills\nPython, Docker");
    assert.deepEqual([facts.projects, facts.work, facts.degree, facts.student, facts.years], [null, null, null, null, null]);
    assert.equal(read("Projects\nBuilt a chatbot in Python.\nBuilt a site.\nAlso other things").projects, null);
  });
  test("jobs at the same time count once, study never counts as work", () => {
    const facts = read("Experience\nDeveloper, A\nJan 2020 - Dec 2021\nAnalyst, B\nJan 2021 - Dec 2022\nEducation\nBS Computer Science 2014 - 2018");
    assert.equal(facts.years, 3);
    assert.equal(facts.internship, 0);
  });
  test("an internship isn't professional experience, and doesn't spill into the next job", () => {
    const facts = read("Experience\nSoftware Engineer, A\nJan 2024 - Dec 2025\nBuilt APIs\nPython Intern, B\nJan 2023 - Jun 2023\nWrote tests");
    assert.deepEqual([facts.years, facts.internship], [2, 0.5]);
  });
  test("someone still studying is a student", () => {
    assert.equal(read("Education\nBS Data Science, expected 2027").student, true);
    assert.equal(read("Education\nBS Data Science 2023 - Present").student, true);
    assert.equal(read("Education\nBS Data Science, 2026").student, null);
  });
  test("another subject, a related one, and school aren't mixed up", () => {
    assert.equal(read("Education\nBBA Marketing, 2020").degree, "other");
    assert.equal(read("Education\nBS Electrical Engineering, 2020").degree, "related");
    assert.equal(read("Education\nIntermediate in Computer Science, City College").degree, null);
  });
});

describe("facts still to check", () => {
  const person = (id: string) => candidates.find((item) => item.id === id)!;
  const without = (id: string, ...facts: (keyof CvFacts)[]) => score(cvOf(person(id)), { ...person(id).facts, ...Object.fromEntries(facts.map((fact) => [fact, null])) });

  test("the suggestion stands when they can't change it", () => {
    const scored = without("APP-001", "extra", "github");
    assert.deepEqual([scored.total, scored.high, scored.suggestion, scored.result.unclear], [96, 100, "accept", ["github", "extra"]]);
  });
  test("it says Please check when they can", () => {
    assert.equal(without("APP-002", "projects", "work").suggestion, "accept", "86 without them");
    assert.equal(without("APP-002", "projects", "work", "github").suggestion, "check");
    assert.equal(without("APP-007", "student").suggestion, "check");
    assert.equal(without("APP-007", "years").suggestion, "check");
  });
  test("a missing must-have is Reject whatever the facts", () => assert.equal(without("APP-010", "projects", "work", "years").suggestion, "reject"));
  test("only facts that count for the job are asked for", () => {
    const facts = { ...person("APP-001").facts, student: null, internship: null };
    assert.deepEqual(unclearFacts(aiTraineeSetup, facts), []);
    assert.deepEqual(unclearFacts(aiTraineeSetup, { ...facts, years: 2.5 }), ["student"]);
    assert.deepEqual(unclearFacts({ ...aiTraineeSetup, categories: aiTraineeSetup.categories.slice(0, 5), maxYears: null }, { ...facts, projects: null, years: null, degree: null }), []);
  });
  test("a CV nothing is known about never gets a final Accept or a score it can't reach", () => {
    const scored = score("Skills\nPython, Docker, Git");
    assert.ok(scored.high <= 100 && scored.total <= scored.high);
  });
});

describe("the setup", () => {
  test("the ready-made one is complete and valid", () => {
    assert.deepEqual(setupProblems(aiTraineeSetup), []);
    assert.ok(scoringSetupSchema.safeParse(aiTraineeSetup).success);
    assert.equal(aiTraineeSetup.categories.flatMap((category) => category.skills).length, 25);
  });
  test("one that doesn't come to 100 can't be approved", () => {
    const short = changeSetup(aiTraineeSetup, { type: "category", key: "backend", values: { points: 2 } });
    assert.equal(pointsUsed(short), 92);
    assert.equal(pointsNote(92, 100), "92 of 100 points used. Add 8 more.");
    assert.deepEqual(setupProblems(short).map((problem) => [problem.category, problem.message]), [
      [undefined, "The categories: 92 of 100 points used. Add 8 more."],
      ["backend", "Its skills: 10 of 2 points used. Take 8 away."],
    ]);
  });
  test("fact rules have to come to their category's points, and Hold below Accept", () => {
    assert.match(setupProblems(changeSetup(aiTraineeSetup, { type: "evidence", values: { githubPoints: 1 } }))[0].message, /14 of 15 points used\. Add 1 more/);
    assert.match(setupProblems(changeSetup(aiTraineeSetup, { type: "limits", values: { holdFrom: 85 } }))[0].message, /has to be higher/);
  });
  test("a job screened before starts with its skills and even points", () => {
    const setup = setupFromCriteria({ requiredSkills: ["A", "B", "C", "D", "E", "F", "G"], preferredSkills: ["H", "I", "J"] });
    assert.equal(pointsUsed(setup), 100);
    assert.deepEqual(setupProblems(setup).map((problem) => problem.message), ["List the degrees that count as relevant."]);
    assert.deepEqual(mustHaves(setup), [], "HR chooses the must-haves");
    assert.ok(setup.categories[0].skills.every((skill) => skill.showGap));
    assert.ok(setup.categories[1].skills.every((skill) => !skill.showGap));
    assert.equal(setupFromCriteria({ requiredSkills: [], preferredSkills: [] }), blankSetup);
  });
  test("one missing skill of an old job doesn't suggest Reject until HR ticks it as a must-have", () => {
    const skills = ["Shopify", "Liquid", "JavaScript", "CSS", "Git", "Figma"];
    const setup = setupFromCriteria({ requiredSkills: skills, preferredSkills: [] });
    const cv = "Work experience\nShopify Developer, Acme, Jan 2024 - Dec 2025\nBuilt Shopify themes in Liquid, JavaScript and CSS with Git.\n\nEducation\nBS Computer Science";
    const missed = (from: ScoringSetup) => scoreCv({ ...from, acceptFrom: 60, holdFrom: 30 }, cv, cv, "", { projects: 2, work: 4, github: false, finalYear: false, extra: false, degree: "relevant", student: false, years: 2, internship: 0 }, TODAY);
    assert.deepEqual(missed(setup).result.missing, []);
    assert.notEqual(missed(setup).suggestion, "reject");
    assert.ok(missed(setup).result.skills.some((skill) => skill.name === "Figma" && skill.place === "none" && skill.showGap), "it still shows as a gap");
    const chosen = changeSetup(setup, { type: "skill", category: "main", key: "main-6", values: { mustHave: true } });
    assert.deepEqual(missed(chosen).result.missing, ["Figma"]);
    assert.equal(missed(chosen).suggestion, "reject");
  });
  test("the preview counts the suggestions, the rare ones only when there are any", () => {
    const none = { accept: 0, waitlist: 0, over_experienced: 0, reject: 0, check: 0 };
    assert.equal(previewText({ checked: 3, counts: { ...none, reject: 3 } }), "3 CVs: 0 Accept, 0 Waitlist, 3 Suggested reject");
    assert.equal(previewText({ checked: 1, counts: { ...none, check: 1 } }), "1 CV: 0 Accept, 0 Waitlist, 0 Suggested reject, 1 Please check");
  });
  test("the order fields come back in doesn't make it another setup", () => {
    const shuffled = Object.fromEntries(Object.entries(aiTraineeSetup).reverse()) as unknown as ScoringSetup;
    assert.ok(sameSetup(aiTraineeSetup, shuffled));
    assert.ok(!sameSetup(aiTraineeSetup, { ...aiTraineeSetup, acceptFrom: 80 }));
  });
});
