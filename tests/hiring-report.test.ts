import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { aiTraineeSetup, blankSetup } from "@/config/scoring";
import { scoreCv, scoreUnreadable } from "@/lib/cv-score";
import { buildReport } from "@/lib/hiring-report";
import { compareCells } from "@/lib/report-sort";
import { changeSetup, newSkill } from "@/lib/scoring-setup";
import { columnName, reportSheets, workbook } from "@/lib/xlsx";
import type { CvFacts, ScoringSetup } from "@/types/models/scoring";
import type { ReportPerson, ReportTable } from "@/types/reports";

interface Person {
  id: string;
  name: string;
  email: string;
  phone: string;
  readable: boolean;
  sections: [string, string][];
  facts: CvFacts;
  total: number;
  match: number;
  rank: number;
}

const fixture = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as {
  candidates: Person[];
  evaluationHeaders: string[];
  matrixHeaders: string[];
  rubricHeaders: string[];
  duplicateHeaders: string[];
};

const scored = (person: Person, index: number, setup: ScoringSetup = aiTraineeSetup): ReportPerson => {
  const cv = person.sections.map(([heading, text]) => `${heading}\n${text}`).join("\n\n");
  const { total, suggestion, result } = person.readable ? scoreCv(setup, cv, cv, "", person.facts, "2026-12-29") : scoreUnreadable(setup, "It is a scan.");
  return { id: person.id, name: person.name, email: person.email, phone: person.phone, location: null, linkedinUrl: null, githubUrl: null, portfolioUrl: null, cvFilename: "cv.pdf", status: "new", progress: null, secondCheck: person.match, createdAt: new Date(Date.UTC(2026, 11, 1, 0, index)), total, suggestion, result, otherFiles: [] };
};
const people = fixture.candidates.map((person, index) => scored(person, index));
const job = { title: "AI Trainee", slug: "ai-trainee", positions: 5, setup: aiTraineeSetup };
const report = buildReport({ job, people }, "29 December 2026");

const labels = (table: ReportTable) => table.columns.map((column) => column.label);
const names = (table: ReportTable) => table.rows.map((row) => row[1]);
const metric = (label: string) => report.summary.metrics.rows.find((row) => row[0] === label)?.slice(1);

describe("the AI trainee's report", () => {
  test("has the workbook's 30 and 28 columns, word for word", () => {
    assert.equal(fixture.evaluationHeaders.length, 30);
    assert.equal(fixture.matrixHeaders.length, 28);
    assert.deepEqual(labels(report.evaluation), fixture.evaluationHeaders);
    assert.deepEqual(labels(report.matrix), fixture.matrixHeaders);
    assert.deepEqual(labels(report.rubric.categories), fixture.rubricHeaders);
    assert.deepEqual(labels(report.duplicates), fixture.duplicateHeaders);
  });

  test("ranks everyone best first, and equal scores by the second check and then by who applied first", () => {
    const totals = report.evaluation.rows.map((row) => row[3] as number);
    assert.deepEqual(totals, [...totals].sort((a, b) => b - a));
    assert.deepEqual(report.evaluation.rows.map((row) => row[0]), Array.from({ length: 12 }, (_, index) => index + 1));
    for (const person of fixture.candidates) assert.equal(names(report.evaluation)[person.rank - 1], person.name, "as in the workbook");
    const order = (list: ReportPerson[]) => names(buildReport({ job, people: list }, "").evaluation);
    assert.deepEqual(order([...people].reverse()), names(report.evaluation), "the order they are read in doesn't matter");
    const [second, third] = ["APP-002", "APP-003"].map((id) => people.find((person) => person.id === id)!);
    assert.equal(second.total, third.total);
    assert.deepEqual(order([second, third]), [third.name, second.name], "applied later, but closer to the job");
    const alike = { ...third, secondCheck: second.secondCheck };
    assert.deepEqual(order([alike, second]), [second.name, third.name]);
    assert.deepEqual(order([{ ...third, secondCheck: null }, second]), [second.name, third.name]);
  });

  test("the summary counts what the rows show", () => {
    assert.deepEqual(metric("Unique candidates evaluated"), [12, null]);
    assert.deepEqual(metric("Average score"), [60.3, null]);
    assert.deepEqual(metric("Highest score"), [100, null]);
    assert.deepEqual(metric("Positions left"), [5, null]);
    const suggested = report.summary.metrics.rows.filter((row) => row[2] !== null);
    assert.equal(suggested.reduce((sum, row) => sum + Number(row[1]), 0), 12);
    assert.ok(Math.abs(suggested.reduce((sum, row) => sum + Number(row[2]), 0) - 1) < 1e-9);
    assert.equal(report.summary.top.rows.length, 10);
  });

  test("a tick means the skill is in the CV, and the count adds the ticks", () => {
    for (const row of report.matrix.rows) assert.equal(row.at(-1), row.filter((cell) => cell === true).length);
    assert.equal(report.matrix.rows[0].at(-1), 23);
  });

  test("a gap is something not found, never something missing in the person", () => {
    assert.ok(!/lacks|does not have|doesn't have/i.test(JSON.stringify([report.evaluation, report.summary])));
  });

  test("the degree and where it was taken are two things, even on one line", () => {
    const at = (label: string) => report.evaluation.rows[0][labels(report.evaluation).indexOf(label)];
    assert.deepEqual([at("Education (Degree)"), at("University / Institute")], ["BS Computer Science", "Dummy University A"]);
    assert.match(String(at("Relevant Academic Projects / Internships / GitHub / AI Work")), /Projects: 5/);
  });

  test("another job gets its own columns", () => {
    const setup = changeSetup({ ...blankSetup, categories: [{ ...blankSetup.categories[0], name: "Shopify", points: 100, skills: [newSkill({ name: "Liquid", points: 100, words: ["liquid"] })] }] }, { type: "limits", values: { acceptFrom: 80 } });
    const other = buildReport({ job: { ...job, setup }, people: [scored(fixture.candidates[0], 0, setup)] }, "");
    assert.equal(labels(other.evaluation)[4], "Shopify (/100)");
    assert.deepEqual(labels(other.matrix).slice(4), ["Liquid", "JD Skills Matched (of 1)"]);
  });

  test("a job nobody applied to still has a report", () => {
    const empty = buildReport({ job, people: [] }, "");
    assert.equal(empty.evaluation.rows.length, 0);
    assert.doesNotMatch(JSON.stringify(empty), /NaN/);
  });
});

describe("the Excel file", () => {
  const files = (source = report) => Object.fromEntries(Object.entries(unzipSync(workbook(reportSheets(source)))).map(([name, bytes]) => [name, strFromU8(bytes)]));

  test("has the five sheets in order, with the name column held still", () => {
    const parts = files();
    assert.deepEqual([...parts["xl/workbook.xml"].matchAll(/<sheet name="([^"]+)"/g)].map((match) => match[1]), ["Summary", "Candidate Evaluation", "JD Skill Matrix", "Scoring Rubric", "Duplicates Log"]);
    assert.match(parts["xl/worksheets/sheet2.xml"], /<pane xSplit="2" ySplit="1" topLeftCell="C2"/);
    assert.match(parts["xl/worksheets/sheet3.xml"], /✓/);
    assert.match(parts["xl/worksheets/sheet5.xml"], /Nobody sent more than one CV/);
  });

  test("a name, phone or CV line that looks like a formula stays text", () => {
    const [first] = people;
    const sheet = files(buildReport({ job, people: [{ ...first, name: '=HYPERLINK("http://x","y")', phone: "+92-300-1234567", email: "@SUM(1)" }] }, ""))["xl/worksheets/sheet2.xml"];
    assert.doesNotMatch(sheet, /<f>/);
    for (const text of ["=HYPERLINK(&quot;http://x&quot;,&quot;y&quot;)", "+92-300-1234567", "@SUM(1)"]) {
      assert.ok(sheet.includes(`t="inlineStr"><is><t xml:space="preserve">${text}</t>`), text);
    }
  });

  test("characters Excel can't open are dropped, and long text is cut to what it takes", () => {
    const sheet = strFromU8(unzipSync(workbook([{ name: "A/B", widths: [10], rows: [[{ value: `a\u0000\u000b<b>&${"x".repeat(40_000)}`, style: "text" }]] }]))["xl/worksheets/sheet1.xml"]);
    assert.ok(sheet.includes(">a&lt;b&gt;&amp;xxx"));
    assert.ok(sheet.length < 34_000);
  });

  test("columns are named as Excel names them", () => assert.deepEqual([0, 25, 26, 51, 52, 701, 702].map(columnName), ["A", "Z", "AA", "AZ", "BA", "ZZ", "AAA"]));
});

test("sorting a column puts empty cells last either way", () => {
  const sort = (cells: (string | number | null)[], down: boolean) => [...cells].sort((a, b) => compareCells(a, b, down));
  assert.deepEqual(sort([2, null, 10, 1], false), [1, 2, 10, null]);
  assert.deepEqual(sort([2, null, 10, 1], true), [10, 2, 1, null]);
  assert.deepEqual(sort(["b", "", "A"], false), ["A", "b", ""]);
});
