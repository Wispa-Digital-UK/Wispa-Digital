import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readAnswers } from "@/lib/application-answers";
import { answersFor, blankScreening, sameCriteria, sameScreening, weightTotal } from "@/lib/screening";
import { jobOpeningSchema } from "@/lib/validations/hiring";
import { applicationSchema } from "@/lib/validations/inbox";

const job = {
  title: "Senior Shopify Developer",
  slug: "senior-shopify-developer",
  departmentId: "7d1f3c2a-4b5e-4f60-8a71-92b3c4d5e6f7",
  location: "London, UK",
  employmentType: "full-time",
  workMode: "remote",
  summary: "Build Shopify stores.",
  body: JSON.stringify({ type: "doc", content: [] }),
};

const problems = (input: Record<string, unknown>) => {
  const result = jobOpeningSchema.safeParse({ ...job, ...input });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("screening settings on the job form", () => {
  test("a job saved without them gets the suggested weights, switched off", () => {
    const saved = jobOpeningSchema.parse(job);
    const { weights, recommendedScore } = blankScreening();
    assert.equal(saved.screeningEnabled, false);
    assert.equal(saved.weightRequired, weights.required);
    assert.equal(saved.recommendedScore, recommendedScore);
    assert.equal(saved.minExperienceYears, null);
  });

  test("the suggested weights add up to 100", () => {
    assert.equal(weightTotal(blankScreening().weights), 100);
  });

  test("weights that don't add up to 100 are refused", () => {
    assert.deepEqual(problems({ weightRequired: "50" }), ["screeningWeights"]);
    assert.deepEqual(problems({ weightRequired: "50", weightExperience: "15" }), []);
  });

  test("an emptied weight is an error, not a zero", () => {
    assert.deepEqual(problems({ weightRequired: "" }), ["weightRequired"]);
    assert.deepEqual(problems({ recommendedScore: "101" }), ["recommendedScore"]);
  });

  test("screening can't be switched on with nothing required", () => {
    assert.deepEqual(problems({ screeningEnabled: "on" }), ["requiredSkills"]);
    assert.deepEqual(problems({ screeningEnabled: "on", requiredSkills: "Shopify Liquid" }), []);
  });

  test("no experience and zero years are different", () => {
    assert.equal(jobOpeningSchema.parse({ ...job, minExperienceYears: "" }).minExperienceYears, null);
    assert.equal(jobOpeningSchema.parse({ ...job, minExperienceYears: "0" }).minExperienceYears, 0);
    assert.deepEqual(problems({ minExperienceYears: "2.5" }), ["minExperienceYears"]);
  });

  test("up to five different questions", () => {
    assert.deepEqual(problems({ screeningQuestions: "1?\n2?\n3?\n4?\n5?\n6?" }), ["screeningQuestions"]);
    assert.deepEqual(problems({ screeningQuestions: "Same?\nSame?" }), ["screeningQuestions"]);
  });

  test("a job can't take the address of the privacy notice", () => {
    assert.deepEqual(problems({ slug: "privacy" }), ["slug"]);
  });
});

describe("criteria versions", () => {
  test("changed weights keep the criteria, changed skills don't", () => {
    const before = blankScreening();
    const reweighed = { ...before, weights: { ...before.weights, required: 50, experience: 15 } };
    assert.equal(sameCriteria(before.criteria, reweighed.criteria), true);
    assert.equal(sameScreening(before, reweighed), false);
    assert.equal(sameCriteria(before.criteria, { ...before.criteria, requiredSkills: ["React"] }), false);
    assert.equal(sameCriteria(before.criteria, { ...before.criteria, minExperienceYears: 0 }), false);
  });
});

describe("application answers", () => {
  const questions = ["How many stores?", "Which theme?"];

  test("the form's answers carry the question they were asked as", () => {
    const form = new FormData();
    form.set("answer-0", " 12 ");
    assert.deepEqual(readAnswers(questions, form), [
      { question: "How many stores?", answer: "12" },
      { question: "Which theme?", answer: "" },
    ]);
  });

  test("are kept in the job's order, without any it didn't ask", () => {
    const given = [
      { question: "Which theme?", answer: "Dawn" },
      { question: "Something else", answer: "ignored" },
      { question: "How many stores?", answer: "12" },
    ];
    assert.deepEqual(answersFor(questions, given), [
      { question: "How many stores?", answer: "12" },
      { question: "Which theme?", answer: "Dawn" },
    ]);
    assert.deepEqual(answersFor([], given), []);
  });

  test("a missing or empty answer, or a reworded question, is refused", () => {
    assert.equal(answersFor(questions, [{ question: "How many stores?", answer: "12" }]), null);
    assert.equal(answersFor(["How many shops?"], [{ question: "How many stores?", answer: "12" }]), null);
    assert.equal(answersFor(["Q"], [{ question: "Q", answer: "" }]), null);
  });

  test("an application without answers still parses", () => {
    const application = { jobId: "", name: "Ada", email: "ada@example.com", cvPath: `cv/${crypto.randomUUID()}/cv.pdf`, cvFilename: "cv.pdf" };
    assert.deepEqual(applicationSchema.parse(application).answers, []);
  });
});
