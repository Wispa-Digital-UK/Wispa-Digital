import { degreeFits, nextSteps, suggestions, TOTAL_POINTS } from "@/config/scoring";
import { linksOf } from "@/lib/candidate-links";
import { strengthsOf, storyOf, toTenth } from "@/lib/cv-score";
import { applicantHref } from "@/lib/hiring-links";
import type { ScoreResult, ScoringCategory, ScoringSetup, Suggestion } from "@/types/models/scoring";
import type { HiringReport, ReportCell, ReportColumn, ReportPerson, ReportSource, ReportTable, ScoredPerson } from "@/types/reports";

/*
 * A job's report, the same for the screen and the Excel file. Its columns come from the job's own scoring setup.
 */

const text = (label: string, long = false): ReportColumn => ({ label, kind: "text", ...(long ? { long } : {}) });
const number = (label: string): ReportColumn => ({ label, kind: "number" });

const isScored = (person: ReportPerson): person is ScoredPerson => person.total !== null && person.suggestion !== null && person.result !== null;

/** Highest score first. Equal scores: the closer second check, then who applied first. */
export const ranked = (people: ReportPerson[]): ScoredPerson[] =>
  people.filter(isScored).sort((a, b) => b.total - a.total || (b.secondCheck ?? -1) - (a.secondCheck ?? -1) || a.createdAt.getTime() - b.createdAt.getTime());

/** What the CV shows of projects, work and links, in its own words; just how many projects when HR counted them. */
function evidenceText({ quotes, facts }: ScoreResult, github: string | null): string {
  return [
    (quotes.projects || facts.projects) && `Projects: ${quotes.projects ?? facts.projects}`,
    quotes.finalYear && `Final-year project: ${quotes.finalYear}`,
    quotes.work && `Experience: ${quotes.work}`,
    quotes.extra && `Extra: ${quotes.extra}`,
    github && `GitHub: ${github}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const matched = (result: ScoreResult, inMatrixOnly = false) => result.skills.filter((skill) => skill.place !== "none" && (!inMatrixOnly || skill.inMatrix));

function evaluation(setup: ScoringSetup, people: ScoredPerson[]): ReportTable {
  return {
    columns: [
      number("Rank"),
      text("Candidate Name"),
      text("Recommendation"),
      number(`Total Score (/${TOTAL_POINTS})`),
      ...setup.categories.map((category) => number(`${category.reportName || category.name} (/${category.points})`)),
      text(setup.evidence.reportName || "Relevant Projects / Internships / GitHub / Work", true),
      text("Key Strengths vs JD", true),
      text("Key JD Gaps (not found in CV)", true),
      text("Concerns / Flags", true),
      text("Recruiter Suggestion", true),
      text("Education (Degree)"),
      text("University / Institute"),
      text("Degree Relevance"),
      text("Grad Year"),
      text("Study Status"),
      number("Est. Prof. Experience (yrs)"),
      number("Est. Internship (yrs)"),
      text("Location"),
      text("Email"),
      text("Phone"),
      text("LinkedIn"),
      text("GitHub"),
      text("JD Skills Matched", true),
      text("Resume File(s)"),
    ],
    links: people.map((person) => applicantHref(person.id)),
    rows: people.map((person, index) => {
      const { result, total, suggestion } = person;
      const { facts, profile } = result;
      const links = linksOf(person, profile);
      const story = storyOf(setup, result, suggestion, total);
      const gaps = result.skills.filter((skill) => skill.place === "none" && (skill.showGap || skill.mustHave)).map((skill) => skill.name);
      return [
        index + 1,
        person.name,
        suggestions[suggestion].report,
        total,
        ...setup.categories.map((category) => result.categories.find((item) => item.key === category.key)?.points ?? null),
        evidenceText(result, links.github),
        result.readable ? story.strengths.join("; ") || "No notable strengths for this job" : "",
        result.readable ? gaps.join(", ") || "None of the key skills missing" : "CV could not be read",
        story.concerns.join("; "),
        result.readable ? nextSteps[suggestion] : story.next,
        profile.degree,
        profile.university,
        facts.degree && degreeFits[facts.degree],
        profile.graduation === null ? null : String(profile.graduation),
        facts.student === null ? null : facts.student ? "Student / Expected" : "Graduated",
        facts.years,
        facts.internship,
        links.location,
        person.email,
        person.phone,
        links.linkedin,
        links.github,
        matched(result)
          .map((skill) => skill.name)
          .join(", "),
        [person.cvFilename, ...person.otherFiles].filter(Boolean).join(", "),
      ];
    }),
  };
}

function matrix(setup: ScoringSetup, people: ScoredPerson[]): ReportTable {
  const skills = setup.categories.flatMap((category) => category.skills.filter((skill) => skill.inMatrix));
  return {
    columns: [
      number("Rank"),
      text("Candidate Name"),
      text("Recommendation"),
      number("Total Score"),
      ...skills.map((skill): ReportColumn => ({ label: skill.name, kind: "tick" })),
      number(`JD Skills Matched (of ${skills.length})`),
    ],
    links: people.map((person) => applicantHref(person.id)),
    rows: people.map(({ name, result, total, suggestion }, index) => {
      const found = new Set(matched(result, true).map((skill) => skill.key));
      return [index + 1, name, suggestions[suggestion].report, total, ...skills.map((skill) => found.has(skill.key)), skills.filter((skill) => found.has(skill.key)).length];
    }),
  };
}

/** What earns a category's points, in a sentence. */
function rule(category: ScoringCategory, { evidence, education, listedCredit }: ScoringSetup): string {
  if (category.from === "evidence") {
    return [
      `Relevant projects (${evidence.projectPoints} each, max ${evidence.projectMax})`,
      `relevant internship or work (up to ${evidence.workPoints})`,
      `GitHub link (${evidence.githubPoints})`,
      `final-year project (${evidence.finalYearPoints})`,
      `competition, open source or publication (${evidence.extraPoints})`,
    ].join(", ");
  }
  if (category.from === "education") {
    const band = education.bandYears === null ? `plus ${education.bandPoints} for everyone` : `plus ${education.bandPoints} for up to ${education.bandYears} years of experience, or a student`;
    return `Relevant degree = ${education.relevantPoints}, related degree = ${education.relatedPoints}, ${band}`;
  }
  const less = category.skills.filter((skill) => skill.lessIfListed);
  const note = !less.length ? "" : ` ${less.length === category.skills.length ? "Full" : `For ${less.map((skill) => skill.name).join(", ")}: full`} credit only when it appears in projects or experience; only in the skills list earns ${listedCredit}%.`;
  return `${category.skills.map((skill) => `${skill.name} (${skill.points})`).join(", ")}.${note}`;
}

function rubric(setup: ScoringSetup): HiringReport["rubric"] {
  const { acceptFrom, holdFrom, maxYears } = setup;
  const musts = setup.categories.flatMap((category) => category.skills.filter((skill) => skill.mustHave).map((skill) => skill.name));
  return {
    categories: {
      columns: [text("Category"), number("Max Points"), text("What was checked in each CV (mapped to the JD)", true)],
      rows: [...setup.categories.map((category) => [category.name, category.points, rule(category, setup)]), ["TOTAL", toTenth(setup.categories.reduce((sum, category) => sum + category.points, 0)), ""]],
    },
    rules: {
      columns: [text("Recommendation rule"), text("Score"), text("When", true)],
      rows: [
        [suggestions.accept.report, `≥ ${acceptFrom}`, `Strong match${musts.length ? `, with ${musts.join(" and ")} in the CV` : ""}`],
        [suggestions.waitlist.report, `${holdFrom} – ${toTenth(acceptFrom - 0.1)}`, "Good, but not at the top. Invite if the shortlist is too small"],
        ...(maxYears === null ? [] : [[suggestions.over_experienced.report, `≥ ${holdFrom}`, `The score qualifies, but professional experience is above ${maxYears} years and the person is not a student`]]),
        [suggestions.reject.report, `< ${holdFrom}`, `Or: ${musts.length ? `no evidence of ${musts.join(" or ")}, or ` : ""}the CV could not be read`],
      ],
    },
    notes: "Every result is a suggestion; a person decides. “Not found in CV” never means the person lacks a skill. Years of experience are estimates to confirm at interview.",
  };
}

const share = (count: number, of: number) => (of ? count / of : 0);

function summary({ job, people }: ReportSource, best: ScoredPerson[]): HiringReport["summary"] {
  const scores = best.map((person) => person.total);
  const count = (suggestion: Suggestion) => best.filter((person) => person.suggestion === suggestion).length;
  const inStage = (test: (person: ReportPerson) => boolean) => people.filter(test).length;
  const hired = inStage((person) => person.progress === "hired");
  const suggested = (["accept", "waitlist", "over_experienced", "reject", "check"] as const).map((suggestion): ReportCell[] => [suggestions[suggestion].report, count(suggestion), share(count(suggestion), best.length)]);
  return {
    metrics: {
      columns: [text("Metric"), number("Value"), { label: "% of pool", kind: "percent" }],
      rows: [
        ["Files received", people.reduce((sum, person) => sum + (person.cvFilename === null ? 0 : 1) + person.otherFiles.length, 0), null],
        ["Unique candidates evaluated", best.length, null],
        ...suggested,
        ["Average score", scores.length ? toTenth(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null, null],
        ["Highest score", scores.length ? scores[0] : null, null],
        ["Waiting for HR decision", inStage((person) => person.status === "new"), null],
        ["In interview", inStage((person) => person.status === "interviewing"), null],
        ["At offer", inStage((person) => person.progress === "offer_pending" || person.progress === "offer_sent" || person.progress === "offer_accepted"), null],
        ["Hired", hired, null],
        ["Positions left", Math.max(0, job.positions - hired), null],
      ],
    },
    top: {
      columns: [number("Rank"), text("Candidate"), number("Score"), text("Recommendation"), text("Headline strengths", true)],
      rows: best.slice(0, 10).map((person, index) => [index + 1, person.name, person.total, suggestions[person.suggestion].report, strengthsOf(person.result)]),
    },
  };
}

/** People who sent more than one file for the job: which one their score is from, and the others. All are kept. */
const duplicates = (people: ReportPerson[]): ReportCell[][] =>
  people.filter((person) => person.otherFiles.length > 0).map((person) => [person.name, person.email, person.cvFilename, person.otherFiles.join(", ")]);

/** Everything the report shows, from a job and its applications. `made` is when, in words. */
export function buildReport(source: ReportSource, made: string): HiringReport {
  const best = ranked(source.people);
  const { setup, title } = source.job;
  return {
    title: `${title} – CV Screening Report`,
    subtitle: `Made ${made}`,
    summary: summary(source, best),
    evaluation: evaluation(setup, best),
    matrix: matrix(setup, best),
    rubric: rubric(setup),
    duplicates: { columns: [text("Candidate Name"), text("Email"), text("File Kept (highest score)"), text("Duplicate / Other Files Submitted", true)], rows: duplicates(source.people) },
  };
}
