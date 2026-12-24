import type { ReactNode } from "react";
import type { enquiryFormFields } from "@/config/sections/enquiry-form";
import type { ChildrenProps, ClassNameProps } from "@/types/common";
import type { ActionResult } from "@/types/actions";
import type { FieldValues } from "@/types/pages";
import type { ArrowDir } from "@/types/site";

/** The animated scene a deliverable card shows (the editor's "Scene" select). */
export type DeliverableKind = "brand" | "web" | "commerce" | "campaign" | "ai" | "content";

export interface DeliverableSceneProps {
  kind: DeliverableKind;
}

export interface SignalMarkProps extends ClassNameProps {
  /** Build the mark from the dot outwards. */
  draw?: boolean;
}

/** The enquiry form's labels and side panel: the contact page's form, shared with the quote request. */
export type EnquiryFormContent = FieldValues<typeof enquiryFormFields>;

export interface EnquiryFormProps {
  content: EnquiryFormContent;
  titleId: string;
  /** Sends the filled-in form (attachments already uploaded) and says how it went. */
  send: (input: Record<string, unknown>) => Promise<ActionResult>;
  /** Shown under the heading, e.g. the starting point picked above the form. */
  intro?: ReactNode;
  /** Ask for a rough budget too. */
  budget?: { label: string; options: { label: string }[] };
  onSent?: () => void;
}

export interface ChoicePillsProps {
  label: string;
  options: { label: string }[];
  value: string;
  onChange: (value: string) => void;
}

export interface AttachmentPickerProps {
  label: string;
  hint: string;
  files: File[];
  onChange: (files: File[]) => void;
  onProblem: (message: string) => void;
}

export interface ShopifyLegendItemProps {
  on: boolean;
  beam?: boolean;
  children: string;
}

export interface WorkCaseButtonProps {
  label: string;
  dir: Extract<ArrowDir, "w" | "e">;
  onClick: () => void;
}

/** Imperative handle to the Services flow field, set up inside its effect. */
export interface FlowFieldControl {
  to: (i: number) => void;
}

/** Imperative handle to the Hero's department cycle, set up inside its effect. */
export interface HeroCycleControl {
  go: (i: number, byUser?: boolean) => void;
}

export interface CaseFactProps {
  term: string;
  values: string[];
}

export interface ContactFieldProps extends ChildrenProps {
  label: ReactNode;
}

/** An open role as the application form lists it. */
export interface ApplyRole {
  id: string;
  slug: string;
  title: string;
  /** "Design · London · Full-time · Hybrid" */
  meta: string;
  summary: string;
  requirements: string[];
  questions: string[];
  /** Its CVs may be compared with the role's criteria by software, which the form has to say. */
  screened: boolean;
}

/** The role a job's own page applies for. */
export type ApplyJob = Pick<ApplyRole, "id" | "title" | "questions" | "screened">;

export interface ApplicationQuestionsProps {
  questions: string[];
  compact: boolean;
}

export interface ApplicationFormProps {
  /** The roles to pick from, on the general application page. */
  roles?: ApplyRole[];
  /** On a job's own page: the form applies for this role and shows no picker. */
  job?: ApplyJob;
  /** Tighter spacing and a full-width button, for the narrow column beside a job. */
  compact?: boolean;
}
