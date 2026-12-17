import type { Client, ClientContact, ClientContactRow, ClientRow, Lead, LeadRow } from "@/types/models/crm";

export const LEADS_TABLE = "leads";
export const LEAD_NOTES_TABLE = "lead_notes";
export const CLIENTS_TABLE = "clients";
export const CLIENT_CONTACTS_TABLE = "client_contacts";
export const CLIENT_NOTES_TABLE = "client_notes";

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
  website: row.website,
  address: row.address,
  status: row.status,
  health: row.health,
  notes: row.notes,
  leadCount: row.lead_count ?? 0,
  wonValue: row.won_value ? Number(row.won_value) : 0,
  revenue: row.revenue ? Number(row.revenue) : 0,
  outstanding: row.outstanding ? Number(row.outstanding) : 0,
  createdAt: row.created_at,
});

export const toClientContact = (row: ClientContactRow): ClientContact => ({
  id: row.id,
  clientId: row.client_id,
  name: row.name,
  role: row.role,
  email: row.email,
  phone: row.phone,
  isPrimary: row.is_primary,
});
