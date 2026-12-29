import { blankSetup, TOTAL_POINTS } from "@/config/scoring";
import { toTenth } from "@/lib/cv-score";
import { plural } from "@/lib/text";
import type { ScreeningCriteria } from "@/types/models/hiring";
import type { EducationRules, EvidenceRules, ScoringCategory, ScoringSetup, ScoringSkill } from "@/types/models/scoring";
import type { ScoringPreview, SetupChange, SetupProblem } from "@/types/scoring";

const total = (values: number[]) => toTenth(values.reduce((sum, value) => sum + value, 0));

export const evidenceTotal = (rules: EvidenceRules) => total([rules.projectMax, rules.workPoints, rules.githubPoints, rules.finalYearPoints, rules.extraPoints]);

export const educationTotal = (rules: EducationRules) => total([Math.max(rules.relevantPoints, rules.relatedPoints), rules.bandPoints]);

/** Points given to categories so far, out of 100. */
export const pointsUsed = (setup: Pick<ScoringSetup, "categories">) => total(setup.categories.map((category) => category.points));

/** Points given inside a category: to its skills, or by its rules. */
export function pointsInside(category: ScoringCategory, setup: Pick<ScoringSetup, "evidence" | "education">): number {
  if (category.from === "evidence") return evidenceTotal(setup.evidence);
  return category.from === "education" ? educationTotal(setup.education) : total(category.skills.map((skill) => skill.points));
}

/** "92 of 100 points used. Add 8 more." */
export function pointsNote(used: number, of: number): string {
  const left = toTenth(of - used);
  return `${used} of ${of} points used.${left > 0 ? ` Add ${left} more.` : left < 0 ? ` Take ${-left} away.` : ""}`;
}

/** Everything that stops a setup from being approved. A draft can be saved with any of it. */
export function setupProblems(setup: ScoringSetup): SetupProblem[] {
  const problems: SetupProblem[] = [];
  const used = pointsUsed(setup);
  if (used !== TOTAL_POINTS) problems.push({ message: `The categories: ${pointsNote(used, TOTAL_POINTS)}` });
  for (const category of setup.categories) {
    const add = (message: string) => problems.push({ category: category.key, message });
    if (!category.name.trim()) add("Give this category a name.");
    if (category.from === "skills" && category.skills.length === 0) add("Add at least one skill.");
    if (category.skills.some((skill) => !skill.name.trim())) add("Every skill needs a name.");
    const names = category.skills.map((skill) => skill.name.trim().toLowerCase());
    if (new Set(names).size < names.length) add("Two skills have the same name.");
    const inside = pointsInside(category, setup);
    if (inside !== category.points && (category.from !== "skills" || category.skills.length)) {
      add(`${category.from === "skills" ? "Its skills" : "Its rules"}: ${pointsNote(inside, category.points)}`);
    }
    if (category.from === "education" && setup.education.relevantPoints > 0 && setup.education.relevantDegrees.length === 0) add("List the degrees that count as relevant.");
  }
  if (setup.holdFrom >= setup.acceptFrom) problems.push({ message: "“Accept from” has to be higher than “Hold from”." });
  return problems;
}

const newKey = () => crypto.randomUUID().slice(0, 8);

export const newSkill = (values: Partial<ScoringSkill> = {}): ScoringSkill => ({
  key: newKey(),
  name: "",
  points: 0,
  words: [],
  mustHave: false,
  showGap: false,
  lessIfListed: false,
  inMatrix: true,
  ...values,
});

const categoryNames = { skills: "", evidence: "Practical Evidence", education: "Education & Eligibility" } as const;

/** The setup after one edit on the setup screen. */
export function changeSetup(setup: ScoringSetup, change: SetupChange): ScoringSetup {
  const eachCategory = (key: string, next: (category: ScoringCategory) => ScoringCategory) => ({
    ...setup,
    categories: setup.categories.map((category) => (category.key === key ? next(category) : category)),
  });
  switch (change.type) {
    case "replace":
      return change.setup;
    case "limits":
      return { ...setup, ...change.values };
    case "evidence":
      return { ...setup, evidence: { ...setup.evidence, ...change.values } };
    case "education":
      return { ...setup, education: { ...setup.education, ...change.values } };
    case "add-category":
      return { ...setup, categories: [...setup.categories, { key: newKey(), name: categoryNames[change.from], reportName: "", points: 0, from: change.from, skills: [] }] };
    case "category":
      return eachCategory(change.key, (category) => ({ ...category, ...change.values }));
    case "remove-category":
      return { ...setup, categories: setup.categories.filter((category) => category.key !== change.key) };
    case "move-category": {
      const from = setup.categories.findIndex((category) => category.key === change.key);
      const to = from + change.by;
      if (from < 0 || to < 0 || to >= setup.categories.length) return setup;
      const categories = [...setup.categories];
      [categories[from], categories[to]] = [categories[to], categories[from]];
      return { ...setup, categories };
    }
    case "add-skill":
      return eachCategory(change.category, (category) => ({ ...category, skills: [...category.skills, newSkill()] }));
    case "skill":
      return eachCategory(change.category, (category) => ({ ...category, skills: category.skills.map((skill) => (skill.key === change.key ? { ...skill, ...change.values } : skill)) }));
    case "remove-skill":
      return eachCategory(change.category, (category) => ({ ...category, skills: category.skills.filter((skill) => skill.key !== change.key) }));
  }
}

/** Points shared out evenly in halves, the first skills taking what is left over. */
function shareOut(points: number, among: number): number[] {
  const halves = points * 2;
  return Array.from({ length: among }, (_, index) => (Math.floor(halves / among) + (index < halves % among ? 1 : 0)) / 2);
}

/**
 * A first draft from the skills a job was screened for before it had a setup, for HR to finish: the old must-haves take
 * 60 of the points and nice-to-haves 20, or 80 when only one kind is listed. A missing must-have used to cost points and
 * now suggests Reject, so none comes in as one: HR ticks those that really are.
 */
export function setupFromCriteria(criteria: Pick<ScreeningCriteria, "requiredSkills" | "preferredSkills">): ScoringSetup {
  const { requiredSkills, preferredSkills } = criteria;
  if (!requiredSkills.length && !preferredSkills.length) return blankSetup;
  const both = requiredSkills.length > 0 && preferredSkills.length > 0;
  const group = (key: string, name: string, names: string[], points: number, showGap: boolean): ScoringCategory[] => {
    const shares = shareOut(points, names.length);
    return names.length
      ? [{ key, name, reportName: "", points, from: "skills", skills: names.map((skill, index) => newSkill({ key: `${key}-${index + 1}`, name: skill, points: shares[index], showGap })) }]
      : [];
  };
  return {
    ...blankSetup,
    categories: [
      ...group("main", "Main skills", requiredSkills, both ? 60 : 80, true),
      ...group("nice-to-have", "Nice-to-have skills", preferredSkills, both ? 20 : 80, false),
      ...blankSetup.categories.filter((category) => category.from !== "skills"),
    ],
  };
}

/** The skills a CV is suggested for Reject without. */
export const mustHaves = (setup: ScoringSetup): string[] => setup.categories.flatMap((category) => category.skills.filter((skill) => skill.mustHave).map((skill) => skill.name));

/** "3 CVs: 0 Accept, 1 Waitlist, 2 Suggested reject", with the less common suggestions only when there are any. */
export function previewText({ checked, counts }: Pick<ScoringPreview, "checked" | "counts">): string {
  const parts = [`${counts.accept} Accept`, `${counts.waitlist} Waitlist`];
  if (counts.over_experienced) parts.push(`${counts.over_experienced} Over-experienced`);
  parts.push(`${counts.reject} Suggested reject`);
  if (counts.check) parts.push(`${counts.check} Please check`);
  return `${plural(checked, "CV")}: ${parts.join(", ")}`;
}

/** Whether two setups score CVs alike, so approving an unchanged one makes no new version. */
export const sameSetup = (a: ScoringSetup, b: ScoringSetup) => canonical(a) === canonical(b);

/** The setup as text with its fields in one order: the database hands them back in another. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, item: unknown) =>
    item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item,
  );
