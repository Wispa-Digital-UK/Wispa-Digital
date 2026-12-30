import type { SelectOption } from "@/types/common";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { HiringProgress, JobStatus, Offer, OfferRow } from "@/types/models/hiring";

/** A candidate's offers and what the reader may do with them. */
export interface OfferPanel {
  offers: Offer[];
  /** The job's hiring manager, who approves; null while the job has none, so an admin does. */
  managerName: string | null;
  canEdit: boolean;
  canApprove: boolean;
}

export interface OfferListRow extends OfferRow {
  name: string;
  job_title: string;
  hiring_progress: HiringProgress | null;
  hiring_manager_id: string | null;
  manager_name: string | null;
  [column: string]: unknown;
}

export interface OfferListItem extends Offer {
  name: string;
  jobTitle: string;
  hired: boolean;
  managerName: string | null;
  canApprove: boolean;
}

export interface LockedOfferPerson {
  id: string;
  name: string;
  job_title: string;
  job_id: string | null;
  status: ApplicationStatus;
  hiring_progress: HiringProgress | null;
  archived: boolean;
  hiring_manager_id: string | null;
  recruiter_id: string | null;
  [column: string]: unknown;
}

export type OfferAnswer = "accepted" | "declined";

export interface HiredResult {
  name: string;
  /** Null for a general application, which has no job. */
  jobTitle: string | null;
  /** The job's positions still to fill. */
  left: number | null;
}

export interface OfferCardProps {
  applicationId: string;
  name: string;
  email: string;
  jobTitle: string;
  progress: HiringProgress | null;
  hiredAt: Date | null;
  panel: OfferPanel;
  /** What the form starts on: the days an offer may wait, from Settings. */
  offerDays: number;
  canDecide: boolean;
  emailReady: boolean;
}

export interface OfferFormDialogProps {
  applicationId: string;
  name: string;
  offer: Offer | null;
  /** The last day to answer that a new offer starts with. */
  expiresOn: string;
  today: string;
}

export interface OfferDetailsProps {
  offer: Offer;
}

export interface OfferActionProps {
  applicationId: string;
  name: string;
}

export interface ApproveOfferButtonProps {
  offer: Offer;
  name: string;
}

// --- The people behind a job, and its approval ---------------------------------------

export interface JobTeamRow {
  id: string;
  title: string;
  status: JobStatus;
  summary: string;
  positions_count: number;
  recruiter_id: string | null;
  hiring_manager_id: string | null;
  manager_name: string | null;
  approval_asked_at: Date | null;
  approved_at: Date | null;
  approved_by_name: string | null;
  [column: string]: unknown;
}

export interface JobTeam {
  recruiterId: string | null;
  hiringManagerId: string | null;
  managerName: string | null;
  askedAt: Date | null;
  approvedAt: Date | null;
  approvedByName: string | null;
  canApprove: boolean;
}

export interface JobToApprove {
  id: string;
  title: string;
  summary: string;
  positions: number;
  managerName: string | null;
  askedAt: Date;
  canApprove: boolean;
}

export interface JobApprovalBarProps {
  jobId: string;
  team: JobTeam;
}

export interface JobsToApproveProps {
  jobs: JobToApprove[];
}

export interface JobPeopleFieldsProps {
  staff: SelectOption[];
  /** Null for a new job. */
  team: JobTeam | null;
}
