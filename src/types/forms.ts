import type { ReactNode } from "react";
import type { ActionResult, FormAction } from "@/types/actions";
import type { AdminRole } from "@/types/auth";
import type { BlogPost, Testimonial } from "@/types/models/content";
import type { Invoice, LineItem, Proposal } from "@/types/models/billing";
import type { Client, Lead } from "@/types/models/crm";
import type { Project } from "@/types/models/projects";
import type { SiteSettings, TeamOption } from "@/types/models/system";
import type { FieldSpec, ListField } from "@/types/pages";
import type { SeoSettings } from "@/types/seo";
import type { EntityOption, InviteResult, ProposalCustomers } from "@/types/services";

/** How guessable a new password looks: 0 when empty, 1 too short, 2 weak, 3 good, 4 strong. */
export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export interface PasswordStrengthMeterProps {
  value: string;
}

/** A form posting to one Server Action. */
export interface ActionFormProps {
  action: FormAction;
}

/** Create/edit forms for one record: the Server Action, plus the record when editing. */
export interface EntityFormProps<T> extends ActionFormProps {
  initial?: T;
}

export interface BlogPostFormProps extends EntityFormProps<BlogPost> {
  authors: EntityOption[];
}

export interface TestimonialFormProps extends EntityFormProps<Testimonial> {
  caseStudies: EntityOption[];
}

export type SiteSettingsFormProps = Required<EntityFormProps<SiteSettings>>;

export interface SeoFieldsProps {
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface ResetPasswordButtonProps extends ActionFormProps {
  name: string;
}

export interface RoleSelectProps {
  role: AdminRole;
  label: string;
  action: (role: string) => Promise<ActionResult>;
}

export type ContentValues = Record<string, unknown>;

export interface ContentFieldEditorProps {
  path: string;
  spec: FieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
}

export interface ContentListEditorProps extends Omit<ContentFieldEditorProps, "spec" | "value"> {
  spec: ListField;
  value: ContentValues[];
}

export type SeoSettingsFormProps = Required<EntityFormProps<SeoSettings>>;

export interface LeadFormProps extends EntityFormProps<Lead> {
  team: TeamOption[];
}

export interface InviteAdminFormProps {
  action: FormAction<InviteResult>;
}

/** Gives one of a client's people portal access; the name and email start as the client's own. */
export interface PortalInviteFormProps {
  action: FormAction<InviteResult>;
  defaultName?: string;
  defaultEmail?: string;
}

export type ClientFormProps = EntityFormProps<Client>;

export interface ClientContactFormProps {
  clientId: string;
}

/** Filled in on a new proposal, e.g. from a lead's "Attach proposal". */
export interface ProposalFormDefaults {
  customer?: string;
  /** The project it is for, when started from one. */
  projectId?: string;
  title?: string;
  items?: LineItem[];
}

export interface ProposalFormProps extends EntityFormProps<Proposal> {
  customers: ProposalCustomers;
  suggestions: string[];
  defaults: ProposalFormDefaults;
  /** Shown above the customer picker, e.g. the quote request the proposal answers. */
  brief?: ReactNode;
}

export interface InvoiceFormProps extends EntityFormProps<Invoice> {
  clients: EntityOption[];
  suggestions: string[];
  defaultClientId?: string;
  /** The project it is for, when started from one. */
  defaultProjectId?: string;
}

export interface ProjectFormProps extends EntityFormProps<Project> {
  clients: EntityOption[];
  /** Preselects a client, e.g. from the client's page. */
  defaultClientId?: string;
}
