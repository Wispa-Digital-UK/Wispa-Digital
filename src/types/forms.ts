import type { ActionResult, FormAction } from "@/types/actions";
import type { AdminRole } from "@/types/auth";
import type { BlogPost, Testimonial } from "@/types/models/content";
import type { Lead } from "@/types/models/crm";
import type { SiteSettings, TeamOption } from "@/types/models/system";
import type { FieldSpec, ListField } from "@/types/pages";
import type { SeoSettings } from "@/types/seo";
import type { EntityOption, InviteResult } from "@/types/services";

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
