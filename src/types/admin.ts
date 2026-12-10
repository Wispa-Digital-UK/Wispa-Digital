import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ActionResult, ActionState, FieldErrors, FormAction } from "@/types/actions";
import type { AdminActor, AdminRole, Permission } from "@/types/auth";
import type { ChildrenProps, ClassNameProps, MoveDirection, SelectOption } from "@/types/common";
import type { AdminIcon, AdminNavGroup, MediaKind } from "@/types/config";
import type { ImageRef, RichTextDoc, VideoRef } from "@/types/content";
import type { Application, ApplicationNote, ApplicationStatus, Enquiry } from "@/types/models/inbox";
import type { RedirectStatus, SchemaData, SeoSchema } from "@/types/models/seo";
import type { MediaItem } from "@/types/models/system";
import type { PageKey, PageSectionSummary, PageSummary } from "@/types/page-builder";
import type { JsonLdSite, SearchConsoleSummary, SeoCheck, SeoEntry, SeoSettings } from "@/types/seo";
import type { ApplicationCounts, EntityOption } from "@/types/services";
import type { ButtonSize, ButtonVariant } from "@/types/ui";

export interface AdminFormContextValue {
  errors: FieldErrors;
  pending: boolean;
}

export interface AdminFormProps<T> {
  action: FormAction<T>;
  children: ReactNode;
  submitLabel?: string;
  /** Extra buttons next to Save (e.g. "View on site"). */
  secondary?: ReactNode;
  resetOnSuccess?: boolean;
  /** "bar": sticky save bar for long editors. "inline": compact, for dialogs and small forms. */
  layout?: "bar" | "inline";
  className?: string;
}

export interface AdminFormStatusProps<T> {
  state: ActionState<T>;
}

export interface AdminErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface AdminPageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}

/** A heading inside a section that already has its page header, e.g. the SEO Hub's edit pages. */
export type SubPageHeaderProps = Required<Pick<AdminPageHeaderProps, "title" | "back">> & Pick<AdminPageHeaderProps, "description" | "actions">;

/** The dashboard's four tile colours (validated together as one categorical set). */
export type DashboardTone = "teal" | "sun" | "violet" | "rose";

export interface StatCardProps {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  tone: DashboardTone;
  /** Daily values for the sparkline, oldest first. */
  trend?: number[];
  /** Drawn instead of the sparkline, e.g. a score bar. */
  footer?: ReactNode;
  /** Shown after the number, e.g. "/100". */
  suffix?: string;
  note?: string;
  /** Highlights the card when something is waiting (e.g. new enquiries). */
  attention?: boolean;
}

export interface SparklineProps {
  values: number[];
  /** Stroke colour: the tone's theme variable, e.g. var(--chart-1). */
  color: string;
}

export interface QuickActionLinkProps {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  /** The first action, drawn as a dark card. */
  featured?: boolean;
}

/** A dashboard shortcut, shown only to roles with its permission. */
export interface DashboardQuickAction extends Omit<QuickActionLinkProps, "featured"> {
  permission: Permission;
}

export interface ContentTileProps {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  tone: DashboardTone;
}

export interface HeroChip {
  label: string;
  icon: LucideIcon;
}

export interface HeroAction {
  label: string;
  href: string;
  icon?: LucideIcon;
}

export interface DashboardHeroProps {
  name: string;
  /** One line about what is waiting. */
  summary: string;
  chips: HeroChip[];
  /** The first is the primary (white) button. */
  actions: HeroAction[];
}

export interface PipelineCardProps {
  counts: ApplicationCounts;
}

export interface TrendSeries {
  label: string;
  /** Mark colour; text beside it stays in ink. */
  color: string;
  values: number[];
}

export interface TrendChartProps {
  /** ISO dates, oldest first, one per value. */
  days: string[];
  series: TrendSeries[];
}

export interface EnquiryListProps {
  enquiries: Enquiry[];
}

export interface AdminNavProps {
  groups: AdminNavGroup[];
}

/** The collapsed sidebar's tooltip: a label and where to draw it (viewport px). */
export interface NavTip {
  label: string;
  top: number;
  left: number;
}

export interface AdminNavLinksProps extends AdminNavProps {
  onNavigate?: () => void;
}

export interface AdminMobileNavProps extends AdminNavProps {
  /** Pinned to the bottom of the drawer (the user menu). */
  footer?: ReactNode;
}

export interface AdminUserMenuProps {
  actor: AdminActor;
}

/** One destination in the top bar's quick search. */
export interface QuickSearchItem {
  label: string;
  href: string;
  /** Where it sits, shown beside the label ("Content", "Create"). */
  group: string;
  icon: AdminIcon | "create";
  /** Shown only to roles with this permission. */
  permission?: Permission;
}

export interface AdminProfileMenuProps {
  name: string;
  email: string;
  role: AdminRole;
}

export interface LiveClockProps {
  className?: string;
  /** "light" for white surfaces, "dark" for the hero. */
  tone?: "light" | "dark";
}

export type SidebarToggleProps = ClassNameProps;

export type ThemeToggleProps = ClassNameProps;

export type AdminTheme = "light" | "dark";

export interface AdminQuickSearchProps {
  items: QuickSearchItem[];
}

export interface CreatedNoticeProps {
  show: boolean;
  label: string;
}

export interface FilterTab {
  label: string;
  href: string;
  active: boolean;
}

export interface FilterTabsProps extends ClassNameProps {
  tabs: FilterTab[];
  label: string;
}

/** Search params of an admin list URL; empty values and page 1 are left out. */
export type ListQuery = Record<string, string | number | undefined>;

export interface StatusBadgeProps {
  status: string;
  label?: string;
}

export interface FormSectionProps extends ClassNameProps, ChildrenProps {
  title: string;
  description?: string;
}

export interface EditorLayoutProps {
  main: ReactNode;
  aside: ReactNode;
}

export interface IconButtonProps extends ClassNameProps, ChildrenProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface ImagePickerProps {
  value: ImageRef | null;
  onChange: (value: ImageRef | null) => void;
  /** id for the alt input, so a <label> can point at it. */
  id?: string;
  invalid?: boolean;
}

export interface VideoPickerProps {
  value: VideoRef | null;
  onChange: (value: VideoRef | null) => void;
  /** id for the title input, so a <label> can point at it. */
  id?: string;
  invalid?: boolean;
}

/** Which files a picker or uploader takes. */
export type MediaAccept = MediaKind | "any";

export interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  title?: string;
  accept?: MediaAccept;
}

export interface MediaUploaderProps {
  onUploaded: (items: MediaItem[]) => void;
  multiple?: boolean;
  compact?: boolean;
  accept?: MediaAccept;
}

export interface MediaThumbProps extends ClassNameProps {
  /** An image URL; for a video, its poster's (or nothing, which shows an icon). */
  src: string | null;
  alt: string;
  sizes?: string;
  video?: boolean;
}

export interface VideoPosterEditorProps {
  item: MediaItem;
  onSaved: (item: MediaItem) => void;
}

export interface MediaLibraryProps {
  items: MediaItem[];
}

export interface MediaDetailsProps {
  item: MediaItem;
  onDeleted: () => void;
}

/** Inline result line under an admin control. */
export interface StatusMessage {
  tone: "ok" | "error";
  text: string;
}

/** Delete dialog state; `warning` is set when the image is still in use. */
export interface MediaDeleteConfirm {
  open: boolean;
  warning: string | null;
}

/** After the bytes reach Storage, images are optimised on the server; videos are just recorded. */
export type UploadStage = "optimising" | "saving";

export interface UploadProgress {
  name: string;
  status: "uploading" | UploadStage | "done" | "error";
  error?: string;
}

export type RichTextHeight = "sm" | "md" | "lg";

export interface RichTextEditorProps {
  value: RichTextDoc;
  onChange: (value: RichTextDoc) => void;
  label: string;
  invalid?: boolean;
  minHeight?: RichTextHeight;
}

export interface RichTextToolbarProps {
  editor: Editor;
}

export interface ToolbarButtonProps extends ChildrenProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface RichTextFieldProps extends ClassNameProps {
  name: string;
  label: string;
  hint?: string;
  defaultValue: RichTextDoc;
  minHeight?: RichTextHeight;
}

export interface FieldBaseProps {
  name: string;
  label: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

export interface TextFieldProps extends FieldBaseProps {
  defaultValue?: string | number | null;
  type?: "text" | "email" | "url" | "password" | "number" | "date" | "tel";
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
}

export interface TextareaFieldProps extends FieldBaseProps {
  defaultValue?: string | null;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}

export interface SelectFieldProps extends FieldBaseProps {
  defaultValue?: string | null;
  options: ReadonlyArray<SelectOption>;
  /** Adds an empty first option with this label. */
  emptyLabel?: string;
}

export interface SwitchFieldProps {
  name: string;
  label: string;
  description?: string;
  defaultChecked?: boolean;
}

export interface SlugFieldProps {
  defaultValue?: string;
  /** Name of the input the slug is generated from. */
  source?: string;
  /** URL prefix shown before the slug, e.g. "/services/". */
  prefix: string;
}

export interface DateTimeFieldProps extends FieldBaseProps {
  /** ISO string or null. */
  defaultValue?: string | null;
}

export interface DateTimeInputProps extends DateTimeFieldProps {
  /** False until hydrated, so the server never formats the local time. */
  ready: boolean;
}

export interface ImageFieldProps extends FieldBaseProps {
  defaultValue: ImageRef | null;
}

export interface VideoFieldProps extends FieldBaseProps {
  defaultValue: VideoRef | null;
}

export interface GalleryFieldProps extends FieldBaseProps {
  defaultValue: ImageRef[];
}

export interface TagsFieldProps extends FieldBaseProps {
  defaultValue: string[];
  placeholder?: string;
}

export interface ColumnSpec {
  key: string;
  label: string;
  placeholder?: string;
  options?: ReadonlyArray<SelectOption>;
  width?: string;
}

export interface ObjectListFieldProps extends FieldBaseProps {
  columns: ColumnSpec[];
  defaultValue: Array<Record<string, string>>;
  addLabel?: string;
  max?: number;
}

export interface FlagToggleProps {
  checked: boolean;
  action: (value: boolean) => Promise<ActionResult>;
  /** Accessible name, e.g. "Published: Web development". */
  label: string;
}

export interface MoveButtonsProps {
  action: (direction: MoveDirection) => Promise<ActionResult>;
  isFirst: boolean;
  isLast: boolean;
  label: string;
}

export interface RowActionButtonProps {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ask before running (for destructive actions). */
  confirm?: { title: string; body: ReactNode; confirmLabel?: string };
  /** Navigate here after success (e.g. back to the list after delete). */
  redirectTo?: string;
  ariaLabel?: string;
  className?: string;
}

// --- Applicant tracking -----------------------------------------------------------

/** How a hiring stage looks: its name, a one-line hint and its colour classes. */
export interface AtsStage {
  label: string;
  hint: string;
  dot: string;
  edge: string;
  chip: string;
}

export type AtsBoardColumns = Record<ApplicationStatus, Application[]>;

export interface AtsBoardProps {
  board: AtsBoardColumns;
  counts: ApplicationCounts;
  /** Per applicant id: the link that opens their drawer (keeping the current filters) and their received date. */
  openHref: Record<string, string>;
  received: Record<string, string>;
  /** The link to each stage's full list. */
  stageHref: Record<ApplicationStatus, string>;
}

/** The board as drawn: columns and counts, with any moves still saving applied. */
export interface AtsBoardState {
  board: AtsBoardColumns;
  counts: ApplicationCounts;
}

export interface AtsMove {
  id: string;
  to: ApplicationStatus;
}

export interface ApplicantCardProps {
  application: Application;
  href: string;
  received: string;
  dragging?: boolean;
}

export interface ApplicantDrawerProps extends ChildrenProps {
  title: string;
  closeHref: string;
}

export interface ApplicantPanelProps {
  application: Application;
  notes: ApplicationNote[];
  cvUrl: string | null;
  actorId: string;
  canDeleteAnyNote: boolean;
  closeHref: string;
}

export interface OpenApplicantProps {
  actor: AdminActor;
  id: string;
  closeHref: string;
}

export interface StagePickerProps {
  applicationId: string;
  status: ApplicationStatus;
}

export interface RatingStarsProps {
  applicationId: string;
  rating: number | null;
}

export interface NoteFormProps {
  applicationId: string;
}

export interface ApplicantsTableProps {
  applications: Application[];
  openHref: Record<string, string>;
}

/** Hands the drag's applicant id between a card and the column it's dropped on. */
export interface AtsDrag {
  id: string;
  from: ApplicationStatus;
}

export interface AtsTabsProps {
  status?: ApplicationStatus;
  counts: ApplicationCounts;
  hrefs: Record<ApplicationStatus | "all", string>;
}

export interface StageChipProps {
  status: ApplicationStatus;
  className?: string;
}

export interface JobFilterProps {
  jobs: EntityOption[];
  jobId?: string;
  /** The URL for each choice, by job id ("" for all jobs). */
  hrefs: Record<string, string>;
}

// --- SEO --------------------------------------------------------------------------

export interface SeoScoreRingProps extends ClassNameProps {
  score: number;
  /** Diameter in px. */
  size?: number;
}

export interface SeoCheckListProps {
  checks: SeoCheck[];
}

export interface SeoCheckRowProps {
  check: SeoCheck;
}

export interface SeoSeverityStyle {
  icon: LucideIcon;
  className: string;
  label: string;
}

export interface SearchPreviewProps {
  title: string;
  description: string;
  /** The page's path, shown as Google's breadcrumb. The home page when left out. */
  path?: string;
}

export interface SeoLengthMeterProps {
  length: number;
  range: readonly [number, number];
}

export interface SeoListingsProps {
  entries: SeoEntry[];
  titleTemplate: string;
}

export interface SeoListingRowProps {
  entry: SeoEntry;
  titleTemplate: string;
}

export interface SearchConsoleCardProps {
  summary: SearchConsoleSummary;
}

export interface RedirectFormValues {
  sourcePath: string;
  destination: string;
  statusCode: RedirectStatus;
  isEnabled: boolean;
  note: string;
}

export interface RedirectFormProps {
  action: FormAction;
  initial?: Partial<RedirectFormValues>;
  submitLabel: string;
  layout?: "bar" | "inline";
}

export interface SchemaFormProps {
  action: FormAction;
  initial: SeoSchema | null;
  /** Where structured data can appear: the whole site or one page. */
  targets: SelectOption[];
  /** What blank names and addresses fall back to in the output. */
  site: JsonLdSite;
}

/** A controlled text input for the structured-data form; a textarea when `rows` is set. */
export interface SchemaInputProps {
  path: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  type?: "text" | "email" | "url" | "tel";
}

/** A controlled group of structured-data inputs; `path` prefixes the server's field errors. */
export interface SchemaFieldsProps<T> {
  value: T;
  onChange: (value: T) => void;
  path: string;
}

export interface JsonLdPreviewProps {
  schema: SchemaData;
  site: JsonLdSite;
}

export interface RobotsPreviewProps {
  seo: SeoSettings;
}

export interface ExpandableRowProps extends ChildrenProps {
  name: string;
  subtitle: string;
  middle: string;
  end: string;
}

export interface RecentApplicantsProps {
  applications: Application[];
}

export interface PageCardProps {
  pageKey: PageKey;
  summary: PageSummary;
}

export interface PageThumbnailProps {
  path: string;
  sections: PageSectionSummary[];
}
