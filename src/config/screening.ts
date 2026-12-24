import type { ScreeningPartConfig } from "@/types/hiring";
import type { ScreeningPart, ScreeningWeights } from "@/types/models/hiring";

/** The parts a CV match is made of, in the order HR sees them, and what each is judged on. */
export const screeningParts: Record<ScreeningPart, ScreeningPartConfig> = {
  required: { label: "Required skills", field: "weightRequired" },
  experience: { label: "Relevant experience", field: "weightExperience" },
  preferred: { label: "Preferred skills", field: "weightPreferred" },
  portfolio: { label: "Portfolio and projects", field: "weightPortfolio" },
  qualifications: { label: "Certifications and qualifications", field: "weightQualifications" },
};

/** How much each part counts until HR changes it. Always 100 in all. */
export const DEFAULT_SCREENING_WEIGHTS: ScreeningWeights = { required: 40, experience: 25, preferred: 15, portfolio: 10, qualifications: 10 };

/** Candidates scoring this or more are recommended, unless the job says otherwise. */
export const DEFAULT_RECOMMENDED_SCORE = 60;

export const MAX_SCREENING_QUESTIONS = 5;
export const MAX_ANSWER_LENGTH = 1000;
