import type { ScreeningPartConfig } from "@/types/hiring";
import type { ScreeningPart, ScreeningWeights } from "@/types/models/hiring";
import type { FilteredView, ScreeningVerdict } from "@/types/models/screening";
import type { BadgeTone } from "@/types/ui";

/** The parts a CV match is made of, in the order HR sees them, and what each is judged on. */
export const screeningParts: Record<ScreeningPart, ScreeningPartConfig> = {
  required: { label: "Required skills" },
  experience: { label: "Years of experience" },
  preferred: { label: "Preferred skills" },
  portfolio: { label: "Portfolio and projects" },
  qualifications: { label: "Certifications and qualifications" },
};

/** How much each part counts until HR changes it. Always 100 in all. */
export const DEFAULT_SCREENING_WEIGHTS: ScreeningWeights = { required: 40, experience: 25, preferred: 15, portfolio: 10, qualifications: 10 };

export const MAX_SCREENING_QUESTIONS = 5;
export const MAX_ANSWER_LENGTH = 1000;

/** What each verdict is worth. */
export const VERDICT_POINTS: Record<ScreeningVerdict, number> = { met: 1, partial: 0.5, not_found: 0 };

export const screeningVerdicts: Record<ScreeningVerdict, { label: string; tone: BadgeTone }> = {
  met: { label: "Matches", tone: "success" },
  partial: { label: "Partly", tone: "warning" },
  not_found: { label: "Not in the CV", tone: "neutral" },
};

/** What HR reads when the second check goes against the score's suggestion. */
export const CHECKS_DISAGREE = "Please read this CV yourself: our two checks disagree.";

/** CVs downloaded and read at the same time. */
export const CV_READERS = 4;

/** Tries before a CV is handed to a person. */
export const MAX_SCREENING_ATTEMPTS = 3;

/** The Filtered Candidates tabs, named as suggestions because Waitlist and Rejected are stages too, with who is on each and what it says when it is empty. */
export const filteredViews: Record<FilteredView, { label: string; hint: string; empty: string }> = {
  accept: {
    label: "Suggested: Accept",
    hint: "Suggested for an interview, best first. Press Shortlist on the ones you agree with.",
    empty: "Nobody is suggested for an interview yet. Look at Suggested: Waitlist and Please check, or at every CV under All.",
  },
  waitlist: {
    label: "Suggested: Waitlist",
    hint: "Good, but not at the top. Keep them for later, or shortlist them and say why. People you already put on the waitlist are under Applicants.",
    empty: "Nobody is suggested for the waitlist. People you put there yourself are under Applicants, in the Waitlist stage.",
  },
  over_experienced: { label: "Suggested: Over-experienced", hint: "They have more experience than the job’s maximum. Ask whether the role suits them.", empty: "Nobody is over the job’s maximum experience." },
  reject: { label: "Suggested: Reject", hint: "Only a suggestion: nobody is rejected until you do it. Read the CV once yourself.", empty: "Nobody is suggested for rejection." },
  check: { label: "Please check", hint: "Something isn’t clear in these CVs. Open each one, check the marked facts, and the suggestion follows.", empty: "Nothing needs checking." },
  all: { label: "All", hint: "Every CV that was checked or is waiting, low scores too, and anyone HR added or kept out.", empty: "No CV has been checked yet. Set up scoring for a job, and its applicants appear here." },
};
