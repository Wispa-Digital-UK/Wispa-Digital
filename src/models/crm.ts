import type { Client, ClientRow, Lead, LeadRow } from "@/types/models/crm";

export const LEADS_TABLE = "leads";
export const LEAD_NOTES_TABLE = "lead_notes";
export const CLIENTS_TABLE = "clients";

const iso = (value: Date | null) => (value ? value.toISOString() : null);

export const toLead = (row: LeadRow): Lead => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  company: row.company,
  budget: row.budget === null ? null : Number(row.budget),
  source: row.source,
  stage: row.stage,
  priority: row.priority,
  assignedTo: row.assigned_to,
  assignedToName: row.assigned_to_name ?? null,
  nextFollowUp: iso(row.next_follow_up),
  followUpOverdue: row.follow_up_overdue ?? false,
  details: row.details,
  enquiryId: row.enquiry_id,
  clientId: row.client_id,
  clientName: row.client_name ?? null,
  noteCount: row.note_count ?? 0,
  stageChangedAt: row.stage_changed_at.toISOString(),
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

export const toClient = (row: ClientRow): Client => ({
  id: row.id,
  name: row.name,
  company: row.company,
  email: row.email,
  phone: row.phone,
  status: row.status,
  health: row.health,
  notes: row.notes,
  leadCount: row.lead_count ?? 0,
  wonValue: row.won_value ? Number(row.won_value) : 0,
  createdAt: row.created_at,
});
