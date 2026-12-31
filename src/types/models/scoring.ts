export const SCORED_FROM = ["skills", "evidence", "education"] as const;

/** What a category's points come from: its skills, or facts about the person's projects and work, or their education. */
export type ScoredFrom = (typeof SCORED_FROM)[number];

export interface ScoringSkill {
  key: string;
  name: string;
  points: number;
  /** The words that count as this skill; empty looks for its name. */
  words: string[];
  /** Without it the suggestion is Reject. */
  mustHave: boolean;
  /** Named as a gap when the CV doesn't show it. */
  showGap: boolean;
  /** Worth less when it is only in the skills list. */
  lessIfListed: boolean;
  inMatrix: boolean;
}

export interface ScoringCategory {
  key: string;
  name: string;
  /** Its column heading in reports; empty uses the name. */
  reportName: string;
  points: number;
  from: ScoredFrom;
  skills: ScoringSkill[];
}

/** How projects, work and links earn their category's points. */
export interface EvidenceRules {
  /** Words that make a project or a job count, besides the skills. */
  words: string[];
  projectPoints: number;
  projectMax: number;
  workPoints: number;
  /** Months of relevant work for all of `workPoints`. */
  workMonths: number;
  githubPoints: number;
  finalYearPoints: number;
  extraPoints: number;
  /** Words that show the extra: a competition, open source, a publication. */
  extraWords: string[];
  reportName: string;
}

export interface EducationRules {
  relevantDegrees: string[];
  relatedDegrees: string[];
  relevantPoints: number;
  relatedPoints: number;
  bandPoints: number;
  /** Professional years up to which `bandPoints` are given; null gives them to everyone. */
  bandYears: number | null;
}

/** Everything a job's CVs are scored with. */
export interface ScoringSetup {
  categories: ScoringCategory[];
  evidence: EvidenceRules;
  education: EducationRules;
  acceptFrom: number;
  holdFrom: number;
  maxYears: number | null;
  /** Percent of its points a skill earns when it is only listed and `lessIfListed` is on. */
  listedCredit: number;
  /** A suggested Accept with a second check below this gets a flag. */
  acceptMatch: number;
  /** A suggested Reject with a second check from this up gets a flag. */
  rejectMatch: number;
}

export const SUGGESTIONS = ["accept", "waitlist", "over_experienced", "reject", "check"] as const;

/** What the score suggests. It never moves anyone: a person decides. */
export type Suggestion = (typeof SUGGESTIONS)[number];

export const DEGREE_FITS = ["relevant", "related", "other"] as const;

export type DegreeFit = (typeof DEGREE_FITS)[number];

/** What a CV says about the person's work and study; null when it isn't clear. HR can correct each one. */
export interface CvFacts {
  projects: number | null;
  work: number | null;
  github: boolean | null;
  finalYear: boolean | null;
  extra: boolean | null;
  degree: DegreeFit | null;
  student: boolean | null;
  years: number | null;
  internship: number | null;
}

export type CvFact = keyof CvFacts;

export const CV_FACTS = ["projects", "work", "github", "finalYear", "extra", "degree", "student", "years", "internship"] as const satisfies readonly CvFact[];

export const SKILL_PLACES = ["used", "listed", "none"] as const;

/** Used: in projects or work experience. Listed: only elsewhere in the CV. */
export type SkillPlace = (typeof SKILL_PLACES)[number];

export interface SkillFinding {
  key: string;
  name: string;
  category: string;
  points: number;
  max: number;
  place: SkillPlace;
  /** The CV's own words. */
  quote: string | null;
  /** Not in the CV, but in their cover letter or answers. */
  mentioned: boolean;
  mustHave: boolean;
  showGap: boolean;
  inMatrix: boolean;
}

export interface CategoryScore {
  key: string;
  name: string;
  points: number;
  max: number;
}

/** What the reports show about someone besides their score, as the CV writes it. */
export interface CvProfile {
  degree: string | null;
  university: string | null;
  graduation: string | null;
  location: string | null;
  linkedin: string | null;
  github: string | null;
}

/** What one check of a CV found, and the points it gave. */
export interface ScoreResult {
  readable: boolean;
  /** Why the file couldn't be read. */
  problem: string | null;
  /** The CV has headings the check knows. Without them it can't tell use from a list. */
  sections: boolean;
  skills: SkillFinding[];
  categories: CategoryScore[];
  /** As read from the CV, and as used after HR's corrections. */
  read: CvFacts;
  facts: CvFacts;
  quotes: Partial<Record<CvFact, string>>;
  profile: CvProfile;
  /** Facts still unclear that count in this job's score or limits. */
  unclear: CvFact[];
  /** The must-have skills the CV doesn't show. */
  missing: string[];
  /** This result comes from HR correcting facts, not from reading the CV again. */
  corrected: boolean;
}

export interface JobScoringRow {
  id: string;
  version: number | null;
  setup: ScoringSetup;
  updated_at: Date;
  approved_at: Date | null;
  approved_by_name: string | null;
}

export const DECISION_KINDS = ["move", "undo", "reopen", "interview", "back"] as const;

/** A move someone chose, one they took back, a closed application reopened, the move a booked interview makes, or a mistake put right. */
export type DecisionKind = (typeof DECISION_KINDS)[number];
