import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { jobPostingJsonLd } from "@/lib/careers";
import { todayIn } from "@/lib/dates";
import { copySlug, deadlinePassed, deadlineStatus, hiringAttention, jobStatusChangesFor, nextJobStatus, salaryLabel } from "@/lib/hiring";
import { jobFiltersSchema, jobIntentSchema, jobOpeningSchema } from "@/lib/validations/hiring";
import type { HiringTodo } from "@/types/hiring";
import type { JobOpening } from "@/types/models/content";
import type { ApplicantOverview, JobOverview, SalaryCurrency, SalaryPeriod } from "@/types/models/hiring";

const quietJobs: JobOverview = { open: 0, draft: 0, paused: 0, closed: 0, openPositions: 0, closingSoon: 0, deadlinePassed: 0, quiet: 0, filled: 0, toApprove: 0 };
const quietApplicants: ApplicantOverview = {
  total: 0,
  new: 0,
  shortlisted: 0,
  waitlist: 0,
  interviewing: 0,
  selected: 0,
  rejected: 0,
  talent_pool: 0,
  withdrawn: 0,
  late: 0,
  offersEnding: 0,
  waiting: 0,
  ready: 0,
  unread: 0,
  toBook: 0,
  thisWeek: 0,
  lastWeek: 0,
};
const quiet: HiringTodo = { jobs: quietJobs, applicants: quietApplicants, toCheck: 0, interviews: { feedback: 0, awaiting: 0 }, duplicates: 0 };

describe("job status changes", () => {
  test("each status offers only the changes that apply to it", () => {
    assert.deepEqual(jobStatusChangesFor("draft"), ["publish"]);
    assert.deepEqual(jobStatusChangesFor("open"), ["pause", "close"]);
    assert.deepEqual(jobStatusChangesFor("paused"), ["close", "reopen"]);
    assert.deepEqual(jobStatusChangesFor("closed"), ["reopen"]);
  });

  test("a change leads where it says, and nowhere from a status it doesn't apply to", () => {
    assert.equal(nextJobStatus("draft", "publish"), "open");
    assert.equal(nextJobStatus("open", "pause"), "paused");
    assert.equal(nextJobStatus("paused", "close"), "closed");
    assert.equal(nextJobStatus("closed", "reopen"), "open");
    assert.equal(nextJobStatus("draft", "close"), null);
    assert.equal(nextJobStatus("closed", "pause"), null);
    assert.equal(nextJobStatus("open", "publish"), null);
  });
});

describe("copySlug", () => {
  test("adds -copy, then counts up past the ones taken", () => {
    assert.equal(copySlug("designer", new Set()), "designer-copy");
    assert.equal(copySlug("designer", new Set(["designer-copy"])), "designer-copy-2");
    assert.equal(copySlug("designer", new Set(["designer-copy", "designer-copy-2"])), "designer-copy-3");
  });

  test("stays within the slug length without a dangling hyphen", () => {
    const long = `${"a".repeat(110)}-bcdefghij`;
    const copy = copySlug(long, new Set());
    assert.ok(copy.length <= 120);
    assert.ok(copy.endsWith("-copy"));
    assert.ok(!copy.includes("--"));
  });
});

describe("salaryLabel", () => {
  const pay = (salaryRange: string | null, salaryMin: number | null, salaryMax: number | null, salaryCurrency: SalaryCurrency = "GBP", salaryPeriod: SalaryPeriod = "year") =>
    salaryLabel({ salaryRange, salaryMin, salaryMax, salaryCurrency, salaryPeriod });

  test("typed text wins over the figures", () => {
    assert.equal(pay("Competitive", 30000, 40000), "Competitive");
  });

  test("figures make a range, a floor or a ceiling", () => {
    assert.equal(pay(null, 30000, 40000), "£30,000–£40,000 per year");
    assert.equal(pay(null, 35000, 35000), "£35,000 per year");
    assert.equal(pay(null, 30000, null), "From £30,000 per year");
    assert.equal(pay(null, null, 40000), "Up to £40,000 per year");
    assert.equal(pay(null, null, null), null);
  });

  test("a trainee in Karachi isn't paid in pounds a year", () => {
    assert.match(pay(null, 60000, 80000, "PKR", "month")!, /^(PKR|Rs)\s?60,000–(PKR|Rs)\s?80,000 per month$/);
  });

  test("job listings read the same currency and period", () => {
    const job = { title: "AI Trainee", slug: "ai-trainee", summary: "Learn.", responsibilities: [], requirements: [], niceToHave: [], benefits: [], postedAt: new Date(), location: "Karachi", workMode: "on-site", employmentType: "internship" };
    const posting = JSON.parse(jobPostingJsonLd({ ...job, salaryMin: 60000, salaryMax: 80000, salaryCurrency: "PKR", salaryPeriod: "month" } as unknown as JobOpening));
    assert.deepEqual(posting.baseSalary, { "@type": "MonetaryAmount", currency: "PKR", value: { "@type": "QuantitativeValue", minValue: 60000, maxValue: 80000, unitText: "MONTH" } });
  });
});

describe("deadlines", () => {
  const today = "2026-12-24";

  test("say how close the deadline is", () => {
    assert.deepEqual(deadlineStatus(null, today), { state: "none", days: null, label: "No deadline" });
    assert.equal(deadlineStatus("2026-12-23", today).state, "passed");
    assert.equal(deadlineStatus("2026-12-24", today).label, "Closes today");
    assert.deepEqual(deadlineStatus("2026-12-25", today), { state: "soon", days: 1, label: "1 day left" });
    assert.equal(deadlineStatus("2026-12-31", today).state, "soon");
    assert.equal(deadlineStatus("2027-01-01", today).state, "upcoming");
  });

  test("count whole days across a month and a year end", () => {
    assert.equal(deadlineStatus("2027-01-15", today).days, 22);
  });

  test("a deadline today hasn't passed yet", () => {
    assert.equal(deadlinePassed("2026-12-24", today), false);
    assert.equal(deadlinePassed("2026-12-23", today), true);
    assert.equal(deadlinePassed(null, today), false);
  });

  test("today is the team's day, not the server's", () => {
    const lateInLondon = new Date("2026-12-30T20:30:00Z");
    assert.equal(todayIn("Europe/London", lateInLondon), "2026-12-30");
    assert.equal(todayIn("Asia/Karachi", lateInLondon), "2026-12-31");
  });
});

describe("the To do list", () => {
  const keys = (todo: Partial<HiringTodo>) => hiringAttention({ ...quiet, ...todo }).map((item) => [item.key, item.count]);

  test("lists nothing when nothing is waiting", () => assert.deepEqual(keys({}), []));

  test("candidates first, then interviews, then jobs", () => {
    const applicants = { ...quietApplicants, late: 6, offersEnding: 7, ready: 5, unread: 1, toBook: 2 };
    const jobs = { ...quietJobs, draft: 1, toApprove: 2, filled: 3 };
    assert.deepEqual(keys({ applicants, jobs, toCheck: 3, duplicates: 8, interviews: { feedback: 4, awaiting: 9 } }), [
      ["late", 6],
      ["offers", 7],
      ["ready", 5],
      ["check", 3],
      ["unread", 1],
      ["book", 2],
      ["duplicates", 8],
      ["awaiting", 9],
      ["feedback", 4],
      ["approve", 2],
      ["filled", 3],
      ["draft", 1],
    ]);
  });

  test("each line opens the list it counts", () => {
    const items = hiringAttention({ ...quiet, applicants: { ...quietApplicants, late: 1, ready: 1, toBook: 1 }, toCheck: 1, duplicates: 1, interviews: { feedback: 1, awaiting: 1 } });
    assert.deepEqual(
      items.map((item) => item.href),
      [
        "/admin/hiring/applicants?late=yes",
        "/admin/hiring/filtered?view=all&status=new",
        "/admin/hiring/filtered?view=check",
        "/admin/hiring/shortlisted",
        "/admin/hiring/duplicates",
        "/admin/hiring/interviews?view=awaiting",
        "/admin/hiring/interviews?view=feedback",
      ],
    );
  });

  test("words each line for its count", () => {
    const label = (toCheck: number) => hiringAttention({ ...quiet, toCheck })[0].label;
    assert.deepEqual([label(1), label(2)], ["CV with facts to check", "CVs with facts to check"]);
  });

  test("leaves out what the person can't see", () => {
    assert.deepEqual(keys({ jobs: null, interviews: null, applicants: { ...quietApplicants, ready: 1 } }), [["ready", 1]]);
    assert.deepEqual(keys({ applicants: null, toCheck: 9, duplicates: 9, interviews: { feedback: 1, awaiting: 0 } }), [["feedback", 1]]);
  });
});

describe("job form", () => {
  const valid = {
    title: "Designer",
    slug: "designer",
    departmentId: "7d1f3c2a-4b5e-4f60-8a71-92b3c4d5e6f7",
    location: "London",
    employmentType: "full-time",
    workMode: "hybrid",
    positionsCount: "",
    salaryMin: "",
    salaryMax: "",
    salaryRange: "",
    summary: "Design for our clients.",
    responsibilities: "",
    requirements: "",
    niceToHave: "",
    benefits: "",
    body: JSON.stringify({ type: "doc", content: [] }),
    closesAt: "",
  };

  test("an empty headcount means one, and empty pay means none", () => {
    const job = jobOpeningSchema.parse(valid);
    assert.equal(job.positionsCount, 1);
    assert.equal(job.salaryMin, null);
    assert.equal(job.salaryMax, null);
  });

  test("pay is read as whole pounds", () => {
    const job = jobOpeningSchema.parse({ ...valid, salaryMin: "£30,000", salaryMax: "42500.60" });
    assert.equal(job.salaryMin, 30000);
    assert.equal(job.salaryMax, 42501);
  });

  test("refuses a range upside down, on the top field", () => {
    const result = jobOpeningSchema.safeParse({ ...valid, salaryMin: "50000", salaryMax: "40000" });
    assert.equal(result.success, false);
    assert.deepEqual(result.error?.issues.map((issue) => issue.path.join(".")), ["salaryMax"]);
  });

  test("needs a department and keeps the apply page's address free", () => {
    assert.equal(jobOpeningSchema.safeParse({ ...valid, departmentId: "" }).success, false);
    assert.equal(jobOpeningSchema.safeParse({ ...valid, slug: "apply" }).success, false);
  });

  test("an unknown button counts as a plain save", () => {
    assert.equal(jobIntentSchema.parse("publish"), "publish");
    assert.equal(jobIntentSchema.parse("delete-everything"), "save");
    assert.equal(jobIntentSchema.parse(null), "save");
  });

  test("malformed list filters are dropped, not refused", () => {
    const filters = jobFiltersSchema.parse({ department: "not-an-id", status: "archived", search: "  design " });
    assert.equal(filters.search, "design");
    assert.equal(filters.department, undefined);
    assert.equal(filters.status, undefined);
  });
});
