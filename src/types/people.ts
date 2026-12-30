import type { ApplicationStatus } from "@/types/models/inbox";

/** One side of two applications that look alike. */
export interface LookAlikePerson {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  status: ApplicationStatus;
  cvFilename: string | null;
  createdAt: Date;
}

export interface LookAlikeRow {
  first: Omit<LookAlikePerson, "createdAt"> & { createdAt: string };
  second: Omit<LookAlikePerson, "createdAt"> & { createdAt: string };
  same_job: boolean;
  same_name: boolean;
  same_email: boolean;
  same_phone: boolean;
  same_file: boolean;
  same_person: boolean | null;
  decided_by_name: string | null;
  decided_at: Date | null;
  [column: string]: unknown;
}

export interface LookAlike {
  people: [LookAlikePerson, LookAlikePerson];
  /** For the same job they become one application; for different jobs both stay, as one person. */
  sameJob: boolean;
  /** "email", "phone", "CV file"…, in words. */
  same: string[];
  different: string[];
  /** What HR said; null while nobody has. */
  answer: { samePerson: boolean; byName: string; at: Date } | null;
}

/** A CV someone sent for the same job, and the score it got. */
export interface PersonFile {
  applicationId: string;
  filename: string | null;
  /** When it came in. */
  createdAt: Date;
  total: number | null;
  /** The score shown for them comes from this file. */
  used: boolean;
  /** Joined to the application on screen, so it can be taken apart again. */
  joined: boolean;
}

export interface OtherApplication {
  id: string;
  jobTitle: string;
  status: ApplicationStatus;
  archived: boolean;
  createdAt: Date;
}

export interface SamePerson {
  files: PersonFile[];
  others: OtherApplication[];
  /** Look-alikes nobody has answered yet. */
  toAsk: number;
}

export interface LockedHead {
  id: string;
  name: string;
  job_id: string | null;
  job_title: string;
  status: ApplicationStatus;
  joined_to: string | null;
  created_at: Date;
  /** Has an interview still to come, or an open offer. */
  busy: boolean;
  [column: string]: unknown;
}

// --- Components ----------------------------------------------------------------------

export interface LookAlikeCardProps {
  pair: LookAlike;
  canEdit: boolean;
}

export interface SamePersonCardProps {
  person: SamePerson;
  canEdit: boolean;
}

export interface TalentPoolCardProps {
  applicationId: string;
  name: string;
  /** The last day we may keep their details; null when nobody has asked them. */
  keepUntil: string | null;
  today: string;
  /** Jobs they can be put forward for. */
  jobs: { value: string; label: string }[];
  canDecide: boolean;
}
