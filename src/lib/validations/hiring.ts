import { REMOVAL_REASONS } from "@/types/hiring";
import { z } from "zod";
import { stageLimits } from "@/config/hiring";
import { employmentTypes, values, workModes } from "@/config/options";
import { MAX_SCREENING_QUESTIONS } from "@/config/screening";
import { isTimeZone } from "@/lib/dates";
import { isVideo } from "@/lib/interviews";
import { decisionReasonSchema } from "@/lib/validations/scoring";
import { unknownPlaceholders } from "@/lib/hr-email-templates";
import { checkbox, idSchema, json, lineList, optionalDate, optionalPounds, optionalText, requiredText, richTextField, slugSchema } from "@/lib/validations/common";
import {
  APPLICANT_SORTS,
  APPLICATION_SOURCES,
  CANDIDATE_EMAIL_KEYS,
  CONFIRMATION_STATUSES,
  DEPARTMENT_COLORS,
  DOCUMENT_VISIBILITIES,
  HR_EMAIL_TEMPLATE_KEYS,
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  INTERVIEW_VIEWS,
  JOB_STATUS_CHANGES,
  JOB_STATUSES,
  MEETING_PROVIDERS,
  RECOMMENDATION_CHOICES,
  SALARY_CURRENCIES,
  SALARY_PERIODS,
  type StageLimit,
} from "@/types/models/hiring";
import { APPLICATION_STATUSES } from "@/types/models/inbox";

/** A whole amount; empty is no figure. */
const salary = () => optionalPounds(1_000_000_000).transform((value) => (value === null ? null : Math.round(value)));

/** Someone on the team, or nobody. */
const person = () => z.preprocess((value) => (value === "" || value === undefined ? null : value), z.uuid("Pick someone from the team").nullable());

/** /careers/apply and /careers/privacy are pages of their own, so no job can live there. */
const RESERVED_JOB_SLUGS = ["apply", "privacy"];

export const jobOpeningSchema = z
  .object({
    title: requiredText("Job title", 120),
    slug: slugSchema.refine((slug) => !RESERVED_JOB_SLUGS.includes(slug), "That address is taken by another Careers page."),
    departmentId: z.uuid("Pick a department"),
    location: requiredText("Location", 80),
    employmentType: z.enum(values(employmentTypes)),
    workMode: z.enum(values(workModes)),
    positionsCount: z.preprocess(
      (value) => (value === "" || value === undefined ? 1 : value),
      z.coerce.number({ error: "Enter how many people you want" }).int("Use a whole number").min(1, "At least 1").max(99, "At most 99"),
    ),
    salaryMin: salary(),
    salaryMax: salary(),
    salaryCurrency: z.enum(SALARY_CURRENCIES).default("GBP"),
    salaryPeriod: z.enum(SALARY_PERIODS).default("year"),
    salaryRange: optionalText(80),
    summary: requiredText("Summary", 300),
    responsibilities: lineList("Responsibilities", 20, 200),
    requirements: lineList("Requirements", 20, 200),
    niceToHave: lineList("Nice to have", 20, 200),
    benefits: lineList("Benefits", 20, 200),
    body: richTextField(),
    closesAt: optionalDate(),
    recruiterId: person(),
    hiringManagerId: person(),
    screeningQuestions: lineList("Questions", MAX_SCREENING_QUESTIONS, 200).refine((list) => new Set(list).size === list.length, "Ask each question once"),
  })
  .refine((job) => job.salaryMin === null || job.salaryMax === null || job.salaryMax >= job.salaryMin, {
    path: ["salaryMax"],
    message: "The top of the range can’t be below the bottom",
  });

/** Which button saved the job form: keep its status, keep it a draft, or publish it. */
export const jobIntentSchema = z.enum(["save", "draft", "publish"]).catch("save");

export const jobStatusChangeSchema = z.enum(JOB_STATUS_CHANGES);

export const departmentSchema = z.object({
  name: requiredText("Name", 60),
  color: z.enum(DEPARTMENT_COLORS, { error: "Pick a colour" }),
});

const filterText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .catch(undefined)
  .transform((value) => value || undefined);

/** The job list's filters from the address bar; anything malformed is dropped rather than refused. */
export const jobFiltersSchema = z.object({
  search: filterText,
  department: idSchema.optional().catch(undefined),
  status: z.enum(JOB_STATUSES).optional().catch(undefined),
  type: z.enum(values(employmentTypes)).optional().catch(undefined),
  location: filterText,
});

// --- Applicants ------------------------------------------------------------------

const dayFilter = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

/** The applicant lists' filters from the address bar; anything malformed is dropped. Dates are days in London. */
export const applicantFiltersSchema = z.object({
  q: filterText,
  department: idSchema.optional().catch(undefined),
  job: idSchema.optional().catch(undefined),
  status: z.enum(APPLICATION_STATUSES).optional().catch(undefined),
  from: dayFilter,
  to: dayFilter,
  rating: z.coerce.number().int().min(1).max(5).optional().catch(undefined),
  /** Only people who have waited past their stage’s time limit. */
  late: z.literal("yes").optional().catch(undefined),
  sort: z.enum(APPLICANT_SORTS).optional().catch(undefined),
  /** A skill their CV shows, for CVs that were checked. */
  skill: filterText,
  /** The year they applied in. */
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  /** Archived people are left out unless asked for: only them, or everyone. */
  archived: z.enum(["only", "all"]).optional().catch(undefined),
});

/** Removing someone for good. The service checks the name against the application's. */
export const removalSchema = z.object({
  reason: z.enum(REMOVAL_REASONS, "Pick why they are removed."),
  name: requiredText("Their name", 200),
});

/** The applicants picked for a bulk action. */
export const applicantIdsSchema = z.array(idSchema).min(1, "Pick at least one applicant.").max(100, "Pick up to 100 applicants at a time.");

export const rejectionReasonSchema = z.object({ reason: decisionReasonSchema });

/** An offer as HR writes it. The service checks that its last day hasn't passed. */
export const offerSchema = z.object({
  salary: salary().refine((value) => value !== null && value > 0, "Enter the salary").transform((value) => value as number),
  currency: z.enum(SALARY_CURRENCIES),
  period: z.enum(SALARY_PERIODS),
  joiningDate: optionalDate(),
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  note: optionalText(2000),
});

export const offerVersionSchema = z.iso.datetime();

export const keepUntilSchema = z.object({ keepUntil: optionalDate() });

export const applyAgainSchema = z.object({ jobId: z.uuid("Pick a job") });

export const declineSchema = z.object({ reason: optionalText(1000) });

const days = (limit: StageLimit) => z.coerce.number({ error: "Enter a number of days" }).int("Use whole days").min(1, "At least 1 day").max(stageLimits[limit].max, `At most ${stageLimits[limit].max} days`);

/** The time limits and the job approval switch, from Settings. */
export const hiringSettingsSchema = z
  .object({ review: days("review"), shortlisted: days("shortlisted"), waitlist: days("waitlist"), interview: days("interview"), offer: days("offer"), feedback: days("feedback"), jobApproval: checkbox() })
  .transform(({ jobApproval, ...limits }) => ({ limits, jobApproval }));

export const applicationSourceSchema = z.enum(APPLICATION_SOURCES);

/**
 * An email to a candidate. A rejection needs the "I have read it" box ticked: it is never sent by accident, and the
 * internal reason is not part of it.
 */
export const candidateEmailSchema = z
  .object({
    template: z.enum(CANDIDATE_EMAIL_KEYS).optional().catch(undefined),
    subject: requiredText("Subject", 200),
    message: requiredText("Message", 10000),
    approved: checkbox(),
  })
  .refine((email) => email.template !== "rejection" || email.approved, {
    path: ["approved"],
    message: "Tick the box to confirm you have read this rejection and want to send it.",
  });

export const candidateEmailKeySchema = z.enum(CANDIDATE_EMAIL_KEYS);

export const emailTemplateKeySchema = z.enum(HR_EMAIL_TEMPLATE_KEYS);

/** A saved template. Misspelt placeholders are refused, so a candidate never receives "{{frist_name}}". */
export const emailTemplateSchema = z
  .object({
    subject: requiredText("Subject", 200),
    body: requiredText("Wording", 10000),
  })
  .superRefine((template, ctx) => {
    for (const field of ["subject", "body"] as const) {
      const unknown = unknownPlaceholders(template[field]);
      if (unknown.length) ctx.addIssue({ code: "custom", path: [field], message: `Unknown placeholder: {{${unknown[0]}}}` });
    }
  });

// --- Interviews ------------------------------------------------------------------

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a start time");

const checkInvitation = (interview: { send: boolean; emailSubject: string | null; emailBody: string | null }, ctx: z.RefinementCtx) => {
  if (interview.send && (!interview.emailSubject || !interview.emailBody)) {
    ctx.addIssue({ code: "custom", path: ["emailBody"], message: "The invitation needs a subject and a message" });
  }
};

/** The wizard's interview, before its times are worked out in its zone. Rounds and interviewers are checked by the service. */
export const interviewSchema = z
  .object({
    requestKey: z.uuid(),
    title: requiredText("Interview title", 120),
    type: z.enum(INTERVIEW_TYPES),
    round: z.coerce.number({ error: "Enter the round" }).int().min(1, "Rounds start at 1").max(50),
    participantIds: z.array(idSchema).min(1, "Pick at least one interviewer").max(10, "Up to 10 interviewers"),
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    time: clockTime,
    duration: z.coerce.number().int().min(15, "At least 15 minutes").max(480, "At most 8 hours"),
    timeZone: z.string().refine(isTimeZone, "Pick a time zone"),
    provider: z.enum(MEETING_PROVIDERS),
    meetingUrl: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((value) => value || null),
    location: optionalText(300),
    instructions: optionalText(2000),
    internalNotes: optionalText(4000),
    /** Why a round is booked without the last one's go-ahead; the service says when it is needed. */
    roundReason: optionalText(500),
    send: checkbox(),
    emailSubject: optionalText(200),
    emailBody: optionalText(10000),
  })
  .superRefine((interview, ctx) => {
    if (interview.provider === "in_person") {
      if (!interview.location) ctx.addIssue({ code: "custom", path: ["location"], message: "Add the address for an on-site interview" });
    } else if (!isVideo(interview.provider)) {
      return checkInvitation(interview, ctx);
    } else if (!interview.meetingUrl) {
      // Cal.com without a link means "book it there": the service makes the link, or says it isn't connected.
      if (interview.provider !== "calcom") ctx.addIssue({ code: "custom", path: ["meetingUrl"], message: "Paste the meeting link" });
    } else if (!/^https:\/\/\S+$/i.test(interview.meetingUrl)) {
      ctx.addIssue({ code: "custom", path: ["meetingUrl"], message: "Use the full link, starting with https://" });
    }
    checkInvitation(interview, ctx);
  });

/** Moving an interview: a new time and, if it changed, a new place. */
export const rescheduleSchema = z
  .object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    time: clockTime,
    duration: z.coerce.number().int().min(15).max(480),
    timeZone: z.string().refine(isTimeZone, "Pick a time zone"),
    provider: z.enum(MEETING_PROVIDERS),
    meetingUrl: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((value) => value || null),
    location: optionalText(300),
    notify: checkbox(),
  })
  .superRefine((interview, ctx) => {
    if (interview.provider === "in_person" && !interview.location) {
      ctx.addIssue({ code: "custom", path: ["location"], message: "Add the address for an on-site interview" });
    }
    const booksOnCal = interview.provider === "calcom" && !interview.meetingUrl;
    if (isVideo(interview.provider) && !booksOnCal && !/^https:\/\/\S+$/i.test(interview.meetingUrl ?? "")) {
      ctx.addIssue({ code: "custom", path: ["meetingUrl"], message: "Paste the full meeting link, starting with https://" });
    }
  });

export const cancelInterviewSchema = z.object({ reason: optionalText(1000), notify: checkbox() });

export const interviewNotesSchema = z.object({ notes: optionalText(4000) });

export const confirmationSchema = z.enum(CONFIRMATION_STATUSES);

/** 1 to 5, in half points. */
const halfPoints = () => z.coerce.number({ error: "Give a rating" }).min(1, "Give a rating").max(5).multipleOf(0.5, "Use half points, such as 4.5");

export const feedbackSchema = z.object({
  technical: halfPoints(),
  communication: halfPoints(),
  roleFit: halfPoints(),
  recommendation: z.enum(RECOMMENDATION_CHOICES, { error: "Pick a recommendation" }),
  comments: optionalText(8000),
});

/** Checks the wizard runs before saving: who else is busy then. */
export const conflictCheckSchema = z.object({
  applicationId: idSchema,
  participantIds: z.array(idSchema).max(10),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: clockTime,
  duration: z.coerce.number().int().min(15).max(480),
  timeZone: z.string().refine(isTimeZone),
  excludeId: idSchema.optional(),
});

/** Which day's times a form wants; `interviewId` when moving one, so its own time counts as free. */
export const interviewSlotsSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  timeZone: z.string().refine(isTimeZone, "Pick a time zone"),
  cal: z.boolean(),
  participantIds: z.array(idSchema).max(10).default([]),
  duration: z.coerce.number().int().min(15).max(480).default(30),
  interviewId: idSchema.optional(),
});

/** The Interviews workspace's filters from the address bar. */
export const interviewFiltersSchema = z.object({
  view: z.enum(INTERVIEW_VIEWS).catch("upcoming"),
  layout: z.enum(["list", "calendar"]).catch("list"),
  department: idSchema.optional().catch(undefined),
  interviewer: idSchema.optional().catch(undefined),
  status: z.enum(INTERVIEW_STATUSES).optional().catch(undefined),
  week: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

/** The candidate's answer on their interview page. */
export const interviewAnswerSchema = z.enum(["confirmed", "declined"]);

// --- HR documents ----------------------------------------------------------------

const folderName = requiredText("Folder name", 80).refine((name) => !/[/\\]/.test(name), "Leave out / and \\");

const tagList = z.preprocess(
  (value) =>
    typeof value === "string"
      ? value
          .split(",")
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean)
      : value,
  z.array(z.string().max(30, "Keep each tag under 30 characters")).max(12, "Up to 12 tags"),
);

export const folderSchema = z.object({
  name: folderName,
  visibility: z.enum(DOCUMENT_VISIBILITIES),
  departmentId: idSchema.optional().or(z.literal("").transform(() => undefined)),
  jobId: idSchema.optional().or(z.literal("").transform(() => undefined)),
});

export const renameSchema = z.object({ name: requiredText("Name", 200) });

export const moveSchema = z.object({ folderId: z.union([idSchema, z.literal("root")]) });

/** Where the browser put a file, from the upload field's hidden input. */
const storedFile = json(z.object({ path: z.string().min(1).max(400), filename: requiredText("File name", 200) }).nullable().optional())
  .refine((value) => Boolean(value), "Choose a file to upload")
  .transform((value) => value!);

/** A file that has reached storage, ready to be filed. */
export const documentUploadSchema = z.object({
  file: storedFile,
  tags: tagList,
  visibility: z.enum(DOCUMENT_VISIBILITIES),
  applicationId: idSchema.optional().or(z.literal("").transform(() => undefined)),
  jobId: idSchema.optional().or(z.literal("").transform(() => undefined)),
});

/** A newer version of a file. */
export const documentReplaceSchema = z.object({ file: storedFile });

/** The upload link for a file going into a folder. */
export const documentTicketSchema = z.object({ folderId: idSchema, filename: requiredText("File name", 200) });

export const documentDetailsSchema = z.object({
  filename: requiredText("File name", 200),
  tags: tagList,
  visibility: z.enum(DOCUMENT_VISIBILITIES),
  applicationId: idSchema.optional().or(z.literal("").transform(() => undefined)),
  jobId: idSchema.optional().or(z.literal("").transform(() => undefined)),
});

export const documentSearchSchema = z.object({
  folder: idSchema.optional().catch(undefined),
  q: filterText,
  tag: filterText,
  layout: z.enum(["grid", "list"]).catch("grid"),
});
