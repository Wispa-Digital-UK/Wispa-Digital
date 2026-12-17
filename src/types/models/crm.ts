export const LEAD_STAGES = ["new", "contacted", "proposal_sent", "negotiation", "won", "lost"] as const;

/** Where a lead is in the sales pipeline; each stage is a column on the board. */
export type LeadStage = (typeof LEAD_STAGES)[number];

export const LEAD_SOURCES = ["website", "enquiry", "referral", "linkedin", "email", "phone", "event", "other"] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export const CLIENT_STATUSES = ["active", "inactive"] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CLIENT_HEALTH = ["good", "at_risk", "critical"] as const;

export type ClientHealth = (typeof CLIENT_HEALTH)[number];

export interface LeadRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  /** numeric comes back from pg as a string. */
  budget: string | null;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  assigned_to: string | null;
  next_follow_up: Date | null;
  details: string | null;
  enquiry_id: string | null;
  client_id: string | null;
  stage_changed_at: Date;
  created_at: Date;
  updated_at: Date;
  assigned_to_name?: string | null;
  client_name?: string | null;
  note_count?: number;
  follow_up_overdue?: boolean;
}

/** A lead as the board, drawer and lists see it. Dates are ISO strings: leads are passed to client components. */
export interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  budget: number | null;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  assignedTo: string | null;
  assignedToName: string | null;
  nextFollowUp: string | null;
  /** The follow-up date has passed. */
  followUpOverdue: boolean;
  details: string | null;
  enquiryId: string | null;
  clientId: string | null;
  clientName: string | null;
  noteCount: number;
  stageChangedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientRow {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  status: ClientStatus;
  /** Worked out in SQL from the client's overdue invoices. */
  health: ClientHealth;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
  lead_count?: number;
  won_value?: string | null;
  revenue?: string | null;
  outstanding?: string | null;
}

export interface Client {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  status: ClientStatus;
  /** Good, at risk (an invoice is overdue) or critical (one is over 30 days overdue). */
  health: ClientHealth;
  notes: string | null;
  leadCount: number;
  /** What the client's won leads were worth. */
  wonValue: number;
  /** Payments received. */
  revenue: number;
  /** Still owed on sent invoices. */
  outstanding: number;
  createdAt: Date;
}

export interface ClientContactRow {
  id: string;
  client_id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  is_primary: boolean;
  created_at: Date;
}

/** A person at a client: who to write to, and who signs off. */
export interface ClientContact {
  id: string;
  clientId: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
}
