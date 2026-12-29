import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readAnswers } from "@/lib/application-answers";
import { answersFor } from "@/lib/screening";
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

describe("the job form's questions and address", () => {
  test("up to five different questions", () => {
    assert.deepEqual(problems({ screeningQuestions: "1?\n2?\n3?\n4?\n5?\n6?" }), ["screeningQuestions"]);
    assert.deepEqual(problems({ screeningQuestions: "Same?\nSame?" }), ["screeningQuestions"]);
  });

  test("a job can't take the address of the privacy notice", () => {
    assert.deepEqual(problems({ slug: "privacy" }), ["slug"]);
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
