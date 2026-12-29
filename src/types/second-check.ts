import type { RichTextDoc } from "@/types/content";
import type { ScoringSetup } from "@/types/models/scoring";

/** One skill across every live job, with all the words that show it. */
export interface SkillTerm {
  key: string;
  words: string[];
}

/** How often each skill stands in a text, by its key. Skills that aren't there are left out. */
export type SkillCounts = Record<string, number>;

/** A live job with what its text and its scoring setup say. */
export type LiveJobRow = {
  id: string;
  title: string;
  summary: string;
  body: RichTextDoc;
  responsibilities: string[];
  requirements: string[];
  nice_to_have: string[];
  setup: ScoringSetup;
};

export type CvToCountRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  cv_path: string;
};

/** A person and a job the second check thinks fits them better than their own. */
export interface BetterJob {
  id: string;
  title: string;
}

export interface BetterJobNoticeProps {
  applicationId: string;
  name: string;
  job: BetterJob;
  /** Null when this person may not put someone forward. */
  canSuggest: boolean;
}
