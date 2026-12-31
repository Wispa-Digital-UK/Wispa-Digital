import { z } from "zod";
import { MAX_CATEGORIES, MAX_SKILLS, MAX_WORDS, secondCheckLimits, TOTAL_POINTS } from "@/config/scoring";
import { idSchema, requiredText } from "@/lib/validations/common";
import { REPORT_VIEWS } from "@/types/reports";
import { DEGREE_FITS, SCORED_FROM, type CvFacts, type ScoringSetup } from "@/types/models/scoring";

/** Points in tenths at the finest, so totals come out even. */
const points = z.number({ error: "Enter a number" }).min(0).max(TOTAL_POINTS).multipleOf(0.1, "One decimal at most");
const yearsOrNone = z.number().min(0).max(50).nullable();
const key = z.string().min(1).max(60);
const words = z.array(z.string().trim().min(1).max(80)).max(MAX_WORDS, `Up to ${MAX_WORDS} words`);

const skillSchema = z.object({
  key,
  name: z.string().trim().max(80, "Keep skill names under 80 characters"),
  points,
  words,
  mustHave: z.boolean(),
  showGap: z.boolean(),
  lessIfListed: z.boolean(),
  inMatrix: z.boolean(),
});

const categorySchema = z.object({
  key,
  name: z.string().trim().max(80, "Keep category names under 80 characters"),
  reportName: z.string().trim().max(80),
  points,
  from: z.enum(SCORED_FROM),
  skills: z.array(skillSchema).max(MAX_SKILLS, `Up to ${MAX_SKILLS} skills in a category`),
});

/** A setup as the setup screen sends it. It may be unfinished; `setupProblems` says what is left before approval. */
export const scoringSetupSchema: z.ZodType<ScoringSetup> = z
  .object({
    categories: z.array(categorySchema).min(1, "Add a category").max(MAX_CATEGORIES, `Up to ${MAX_CATEGORIES} categories`),
    evidence: z.object({
      words,
      projectPoints: points,
      projectMax: points,
      workPoints: points,
      workMonths: z.number().int("Use whole months").min(1, "At least 1 month").max(240),
      githubPoints: points,
      finalYearPoints: points,
      extraPoints: points,
      extraWords: words,
      reportName: z.string().trim().max(120),
    }),
    education: z.object({ relevantDegrees: words, relatedDegrees: words, relevantPoints: points, relatedPoints: points, bandPoints: points, bandYears: yearsOrNone }),
    acceptFrom: points,
    holdFrom: points,
    maxYears: yearsOrNone,
    listedCredit: z.number().int("Use a whole number").min(0).max(100),
    acceptMatch: points.default(secondCheckLimits.acceptMatch),
    rejectMatch: points.default(secondCheckLimits.rejectMatch),
  })
  .refine(({ categories }) => (["evidence", "education"] as const).every((from) => categories.filter((category) => category.from === from).length <= 1), {
    path: ["categories"],
    message: "A job can have one category for projects and work, and one for education.",
  })
  .refine(({ categories }) => new Set(categories.map((category) => category.key)).size === categories.length, { path: ["categories"], message: "Two categories are the same." })
  .refine(({ categories }) => categories.every((category) => category.from === "skills" || category.skills.length === 0), { path: ["categories"], message: "Only a skills category can hold skills." });

/** "" keeps a fact unknown. */
const unknownIfEmpty = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (value === "" || value === undefined ? null : value), schema.nullable());
const yesNo = unknownIfEmpty(z.enum(["yes", "no"]).transform((value) => value === "yes"));
const amount = (max: number) => unknownIfEmpty(z.coerce.number({ error: "Enter a number" }).min(0, "At least 0").max(max, `At most ${max}`).multipleOf(0.1, "One decimal at most"));

/** The facts as HR corrected them, all of them each time. */
export const factsSchema: z.ZodType<CvFacts> = z.object({
  projects: unknownIfEmpty(z.coerce.number({ error: "Enter a number" }).int("Use a whole number").min(0).max(99)),
  work: amount(TOTAL_POINTS),
  github: yesNo,
  finalYear: yesNo,
  extra: yesNo,
  degree: unknownIfEmpty(z.enum(DEGREE_FITS)),
  student: yesNo,
  years: amount(50),
  internship: amount(50),
});

export const reportParamsSchema = z.object({ job: idSchema.optional().catch(undefined), view: z.enum(REPORT_VIEWS).catch("summary") });

/** "id,id" from the address; anything else compares nobody. */
export const compareIdsSchema = z
  .string()
  .transform((value) => [...new Set(value.split(","))])
  .pipe(z.array(idSchema))
  .catch([]);

export const decisionReasonSchema = requiredText("A reason", 1000);
