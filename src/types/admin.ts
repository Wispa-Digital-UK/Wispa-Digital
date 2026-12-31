import type { ChartUnit } from "@/types/analytics";
import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";
import type { PointerEvent, ReactNode } from "react";
import type { ActionResult, ActionState, FieldErrors, FormAction } from "@/types/actions";
import type { AdminActor, AdminRole, EditableRole, Permission } from "@/types/auth";
import type { ProjectBooking } from "@/types/calcom";
import type { ChildrenProps, ClassNameProps, SelectOption } from "@/types/common";
import type { CaseSection, CaseSectionDraft, CaseSectionType } from "@/types/case-sections";
import type { AdminIcon, AdminNavGroup, AdminNavItem, AdminSection, MediaKind, SectionTab } from "@/types/config";
import type { ImageRef, RichTextDoc, VideoRef } from "@/types/content";
import type { BlogPost, CaseStudy, JobOpening, Service, TeamMember, Technology, Testimonial } from "@/types/models/content";
import type { Application, ApplicationStatus, Enquiry, EnquiryAttachment, EnquiryStatus, RecordNote } from "@/types/models/inbox";
import type { Suggestion } from "@/types/models/scoring";
import type { ReasonAsked } from "@/types/scoring";
import type { CvMatch } from "@/types/screening";
import type { RedirectStatus, SchemaData, SeoSchema } from "@/types/models/seo";
import type { ClientContact, Lead, LeadStage } from "@/types/models/crm";
import type { EmailLog } from "@/types/models/email";
import type { ActivityEntry, AdminNotification, MediaItem, TeamOption } from "@/types/models/system";
import type { PageKey, PageSectionSummary } from "@/types/page-builder";
import type { JsonLdSite, SearchConsoleSummary, SeoCheck, SeoEntry, SeoSettings } from "@/types/seo";
import type { PortalLogin, StaffMessage, StaffThread } from "@/types/models/portal";
import type { TeamRequest } from "@/types/models/team-requests";
import type {
  ChecklistItem,
  Meeting,
  Milestone,
  PortalPermission,
  Project,
  ProjectContact,
  ProjectSummary,
  ProjectTab,
  StaffDeliverable,
  StaffDocument,
  Task,
  TaskBoard,
  TaskStatus,
} from "@/types/models/projects";
import type {
  ApplicationCounts,
  DigestPreview,
  EntityOption,
  InviteResult,
  LeadBoard,
  LeadDetail,
  LeadFilters,
  LeadStats,
  NavCounts,
  NotificationFeed,
  PriorityCounts,
  ProjectFileKind,
  UploadedFile,
  UploadRules,
} from "@/types/services";
import type { BadgeTone, ButtonSize, ButtonVariant } from "@/types/ui";

export interface AdminFormContextValue {
  errors: FieldErrors;
  pending: boolean;
}

export interface AdminFormProps<T> {
  action: FormAction<T>;
  children: ReactNode;
  submitLabel?: string;
  /** Sent as "intent" with the main button, e.g. "publish" beside a "Save draft" button that sends "draft". */
  submitIntent?: string;
  /** "danger" when saving deletes something. */
  submitVariant?: ButtonVariant;
  /** Extra buttons next to Save (e.g. "View on site"). */
  secondary?: ReactNode;
  resetOnSuccess?: boolean;
  /** "bar": sticky save bar for long editors. "inline": compact, for dialogs and small forms. */
  layout?: "bar" | "inline";
  className?: string;
  /** Runs once per successful submit, e.g. to close the dialog the form sits in. */
  onSuccess?: (result: ActionResult<T>) => void;
}

export interface AdminFormStatusProps<T> {
  state: ActionState<T>;
}

/** What Next passes an error.tsx: the error and `retry`, which fetches the segment again and re-renders it. */
export interface AdminErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export interface AdminPageHeaderProps {
  title: string;
  /** Extra classes for the title, e.g. a gradient. */
  titleClassName?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Small counts under the description, e.g. "3 published". */
  stats?: AdminStat[];
  back?: { href: string; label: string };
}

export interface AdminStat {
  label: string;
  value: number;
  tone?: BadgeTone;
}

/** A record that can be shown on or hidden from the site. */
export interface PublishableItem {
  isPublished: boolean;
}

export interface HeaderStatsProps {
  stats: AdminStat[];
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
  /** Shown instead of the number, e.g. an amount in pounds. */
  display?: string;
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
/** How soon a priority needs someone: late, waiting on the team, or new. */
export type PriorityUrgency = "late" | "waiting" | "new";

/** One line of the dashboard's "Today's priorities". */
export interface PriorityItem {
  label: string;
  detail: string;
  href: string;
  /** The button's verb, e.g. "Reply". */
  action: string;
  icon: LucideIcon;
  urgency: PriorityUrgency;
}

/** What "Today's priorities" is built from; null where the actor's role can't see it. */
export interface PriorityInput {
  priorities: PriorityCounts;
  sales: LeadStats | null;
  newEnquiries: number | null;
  newApplications: number | null;
}

export interface TodayPrioritiesProps {
  items: PriorityItem[];
}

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
  /** Pounds get £ labels. Counts by default. */
  unit?: ChartUnit;
  /** Picks out the last day as "Today". Off for a range that ended earlier. */
  endsToday?: boolean;
}

export interface EnquiryListProps {
  enquiries: Enquiry[];
}

export interface AdminNavProps {
  groups: AdminNavGroup[];
  /** What is waiting per section, shown as badges. */
  counts?: NavCounts;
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

export interface NavSectionProps {
  group: AdminNavGroup;
  counts?: NavCounts;
  pathname: string;
  open: boolean;
  onToggle: () => void;
  /** Hrefs pinned to the top of the sidebar. */
  pinned: string[];
  onPin: (href: string) => void;
  onNavigate?: () => void;
  onTip: (link: HTMLElement, label: string) => void;
  onTipEnd: () => void;
  className?: string;
}

export interface NavItemProps {
  item: AdminNavItem;
  active: boolean;
  /** The item's badge count; nothing shows at zero. */
  count?: number;
  pinned: boolean;
  onPin: () => void;
  onNavigate?: () => void;
  onTip: (link: HTMLElement, label: string) => void;
  onTipEnd: () => void;
}

export interface NavFilterProps {
  value: string;
  onChange: (value: string) => void;
  /** Enter: open the first match. */
  onSubmit: () => void;
}

/** A section's tabs that are under More. */
export interface MoreTabsProps {
  tabs: SectionTab[];
  current: string;
}

export interface MoreMenuProps extends ChildrenProps {
  /** Names the menu for screen readers. */
  label: string;
  /** What the button says. */
  button: ReactNode;
  buttonClassName: string;
}

export interface SectionTabsProps {
  section: AdminSection;
  /** The tab of the page being shown. */
  current: string;
}

export interface SidebarFooterProps {
  actor: AdminActor;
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
  /** A second line, e.g. a lead's company. */
  detail?: string;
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

export interface FilterFormProps extends ClassNameProps, ChildrenProps {
  /** The list's page, which the filters are added to. */
  action: string;
  /** What the page is showing, by field name. Must match the form's fields, hidden ones included. */
  values: ListQuery;
  label: string;
  /** Something is filtered, so Reset is offered. */
  active?: boolean;
  resetHref?: string;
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

export interface MoreOptionsProps extends ClassNameProps, ChildrenProps {
  label: string;
  hint?: string;
  /** Something inside is already in use. */
  open?: boolean;
  /** The form fields inside, so an error in one opens it. */
  fields?: readonly string[];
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

/** Videos are compressed in the browser first; after the bytes reach Storage, images are optimised on the server and videos just recorded. */
export type UploadStage = "compressing" | "uploading" | "optimising" | "saving";

export interface UploadProgress {
  name: string;
  status: UploadStage | "done" | "error";
  /** 0–1 while compressing. */
  progress?: number;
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
  /** The id of a <datalist> of suggestions. */
  list?: string;
  inputMode?: "numeric" | "decimal" | "url" | "text";
}

export interface TextareaFieldProps extends FieldBaseProps {
  defaultValue?: string | null;
  rows?: number;
  /** Grows with what is typed, from `rows` up, so every line stays visible. */
  grow?: boolean;
  maxLength?: number;
  placeholder?: string;
}

export interface SelectFieldProps extends FieldBaseProps {
  defaultValue?: string | null;
  options: ReadonlyArray<SelectOption>;
  /** Adds an empty first option with this label. */
  emptyLabel?: string;
  /** Called with the new value, for forms that react to the choice. */
  onChange?: (value: string) => void;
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

export interface CaseSectionsFieldProps extends FieldBaseProps {
  defaultValue: CaseSection[];
}

export interface CaseSectionCardProps {
  /** Where its values post, e.g. `sections.2`: errors come back under this path. */
  path: string;
  section: CaseSectionDraft;
  /** Its number on the page, or null when it continues the chapter above. */
  n: string | null;
  handle: DragHandleProps;
  /** Opened on creation, so a new chapter is ready to fill in. */
  defaultOpen: boolean;
  onChange: (section: CaseSectionDraft) => void;
  onRemove: () => void;
}

export interface CaseSectionAddMenuProps {
  disabled: boolean;
  onAdd: (type: CaseSectionType) => void;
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
  /** Says what happened in a toast, for a change that takes the row off the list. */
  notify?: boolean;
}

export interface ActionConfirm {
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  /** Primary when nothing is lost. Red otherwise. */
  tone?: "danger" | "primary";
}

export interface RowActionButtonProps {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ask before running. */
  confirm?: ActionConfirm;
  /** Navigate here after success (e.g. back to the list after delete). */
  redirectTo?: string;
  ariaLabel?: string;
  className?: string;
}

/** How `useRowAction` finishes a successful run. */
export interface RowActionOptions {
  /** Navigate here after success; otherwise the current page is refreshed. */
  redirectTo?: string;
  /** Runs after a successful action, before navigating (e.g. to close a dialog). */
  onSuccess?: () => void;
}

// --- Data tables ------------------------------------------------------------------

/** A column is hidden below this breakpoint, so narrow screens keep only the essentials. */
export type ColumnBreakpoint = "sm" | "md" | "lg" | "xl";

export type ColumnAlign = "left" | "center" | "right";

/** Everything about a column except how its cells render: shared by the header and the rows. */
export interface DataTableColumnBase {
  key: string;
  header: ReactNode;
  align?: ColumnAlign;
  /** Classes for the header and every cell of the column, e.g. a width. */
  className?: string;
  hideBelow?: ColumnBreakpoint;
  /** Sorts the whole list on the server, across its pages: where the header leads next, and the order it is in now. */
  serverSort?: { href: string; direction?: SortDirection };
}

/** What a column sorts by: text, a number (dates as timestamps), or nothing (sorted last). */
export type SortValue = string | number | null;

export interface DataTableColumn<T> extends DataTableColumnBase {
  cell: (row: T, index: number) => ReactNode;
  /** Classes for the body cells only, e.g. muted text. */
  cellClassName?: string;
  /** Makes the column sortable (in the browser, over the rows on screen). */
  sortValue?: (row: T) => string | number | Date | null | undefined;
}

/** Lets a row be dragged (or moved with the arrow keys) to a new place in a manually ordered list. */
export interface RowReorder {
  /** Names the row for screen readers, e.g. "Web development". */
  label: string;
  /** Saves the row at its new place: a 0-based position in the whole list (a bound Server Action). */
  action: (position: number) => Promise<ActionResult>;
}

/** Rows on screen are one page of a list paged on the server. */
export interface ServerPage {
  /** Rows across every page. */
  total: number;
  /** Rows before this page, so row numbers continue from the previous page. */
  offset: number;
}

export interface DataTableProps<T> {
  /** Accessible name of the table, read before its rows. */
  caption: string;
  /** Heading in the toolbar above the table, beside the row count. */
  title?: ReactNode;
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** The row's buttons (a TableActions group), drawn in a right-aligned last column. */
  actions?: (row: T, index: number) => ReactNode;
  /** Extra classes per row, e.g. to emphasise unread items. */
  rowClassName?: (row: T) => string | undefined;
  /** Text the search box matches for each row. Without it there is no search box. */
  searchText?: (row: T) => string;
  /** Makes the list manually ordered: each row gets a drag handle (after "No.") that saves through this. */
  reorder?: (row: T) => RowReorder;
  /** Adds a leading "No." column. Defaults to true. */
  numbered?: boolean;
  /** Set when the server pages the list; the footer then holds its pagination. */
  serverPage?: ServerPage;
  /** Rows per page when paging in the browser, or false to show every row. Defaults to 20. */
  pageSize?: number | false;
  /** Drawn under the toolbar, e.g. filter tabs. */
  filters?: ReactNode;
  /** Shown instead of the table when there are no rows. */
  empty?: ReactNode;
  /** Drawn under the table when there are rows, e.g. the server's pagination. */
  footer?: ReactNode;
}

/** A column as the browser gets it: everything but the render functions. */
export interface TableColumnMeta extends DataTableColumnBase {
  cellClassName?: string;
  sortable: boolean;
}

/** A row as the browser gets it: its cells already rendered on the server. */
export interface TableRowData {
  key: string;
  cells: ReactNode[];
  actions: ReactNode;
  /** One per column, in column order (null where the column isn't sortable). */
  sortValues: SortValue[];
  /** Lower-cased text for the search box. */
  searchText: string;
  className?: string;
  /** Set in a manually ordered list. */
  reorder?: RowReorder;
}

/** A move in a manually ordered list: a row (by key) and its new 0-based position in the whole list. */
export interface RowMove {
  key: string;
  to: number;
}

export interface RowReorderOptions {
  /** A search or sort is active, so rows aren't in the list's own order: moving waits until it is. */
  locked: boolean;
  /** Called with a moved row's new position, e.g. to follow it to another page. */
  onMoved?: (position: number) => void;
}

/** A table row's place: its distance from the top of the <tbody>, and its height. */
export interface RowSlot {
  top: number;
  height: number;
}

/** A pointer drag in progress. Lives in a ref: the row follows the pointer without re-rendering the table. */
export interface RowDragSession {
  key: string;
  pointerId: number;
  body: HTMLTableSectionElement;
  /** The dragged <tr>. */
  row: HTMLTableRowElement;
  /** Where each row on the page sat when the drag started, measured from the top of the <tbody>. */
  slots: RowSlot[];
  /** Position of the page's first row: a drag stays on the page it started on. */
  pageStart: number;
  /** Where the row started, and where it would land now. */
  from: number;
  index: number;
  /** The pointer's latest clientY. */
  y: number;
  /** The pointer's distance from the top of the <tbody> when the drag started. */
  grab: number;
  /** How far the row is drawn from its place, and how far it may go up (negative) or down on its page. */
  offset: number;
  min: number;
  max: number;
  /** The drag loop's animation frame. */
  frame: number;
  /** Removes the drag's listeners and page styles. */
  stop: () => void;
}

export type SortDirection = "ascending" | "descending";

/** The active sort: a column (by index) and its direction. */
export interface TableSort {
  column: number;
  direction: SortDirection;
}

export interface DataTableViewProps {
  caption: string;
  title?: ReactNode;
  columns: TableColumnMeta[];
  rows: TableRowData[];
  hasActions: boolean;
  searchable: boolean;
  numbered: boolean;
  /** Rows have drag handles (the list is manually ordered). */
  reorderable: boolean;
  serverPage?: ServerPage;
  pageSize: number | false;
  filters?: ReactNode;
  empty?: ReactNode;
  footer?: ReactNode;
}

export interface TableToolbarProps {
  title?: ReactNode;
  /** The count beside the title, e.g. "4" or "20 / 45". */
  count: string;
  search?: TableSearchProps;
  /** A short note under the title, e.g. why reordering is paused. */
  note?: string;
  /** A failure to show under the title, e.g. a new order that didn't save. */
  error?: string;
  /** Rows can be dragged into a new order: shows how. */
  reorderable?: boolean;
}

export interface TableSearchProps extends ClassNameProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible name of the search box. */
  label: string;
}

export interface TableHeaderProps {
  columns: TableColumnMeta[];
  hasActions: boolean;
  numbered: boolean;
  reorderable: boolean;
  sort: TableSort | null;
  onSort: (column: number) => void;
}

export interface SortIndicatorProps {
  direction?: SortDirection;
}

export interface TableRowProps {
  row: TableRowData;
  columns: TableColumnMeta[];
  /** The row's number in the "No." column, if shown. */
  number?: number;
  hasActions: boolean;
  /** Drag handles, in a manually ordered list. One object for every row, so rows can skip re-rendering. */
  reorder?: TableRowReorder;
  /** This row is the one being dragged. */
  dragging?: boolean;
}

/** What every row's drag handle shares: its state and what it does (given the row's key). */
export interface TableRowReorder {
  /** A search or sort is active, so the handles are disabled. */
  locked: boolean;
  /** Id of the hidden text that explains how to reorder. */
  describedBy: string;
  onDragStart: (event: PointerEvent<HTMLButtonElement>, key: string) => void;
  /** Moves a row one place from the keyboard: -1 up, 1 down. */
  onMove: (key: string, delta: number) => void;
}

export interface DragHandleProps {
  /** What the handle moves, e.g. "Web development". */
  label: string;
  /** The row is being dragged. */
  active?: boolean;
  /** The order can’t change now, e.g. while a search or sort is active. */
  locked: boolean;
  /** Id of the hidden text that explains how to reorder. */
  describedBy: string;
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  /** Moves the row one place from the keyboard: -1 up, 1 down. */
  onMove: (delta: number) => void;
  className?: string;
}

/** Where an item of a list is drawn, from the list's own corner. */
export interface DragSlot {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DragOrderOptions {
  /** Puts the item at `from` in place `to`. It must change the list at once, not after a wait. */
  onMove: (from: number, to: number) => void;
  /** Whether the item at `index` may move. One that may not keeps its place, and others can't pass it. */
  canMove?: (index: number) => boolean;
  disabled?: boolean;
}

export interface DragOrderSession {
  /** Ends the drag and puts everything back as it was drawn before. */
  stop: () => void;
}

export interface DragNoteProps {
  id: string;
  announcement: string;
}

export interface SortableItem {
  id: string;
  /** Its name, for screen readers. */
  label: string;
  content: ReactNode;
}

export interface SortableListProps {
  items: SortableItem[];
  /** Saves a move: the item takes the place of `over`. */
  action: (id: string, over: string) => Promise<ActionResult>;
  canMove: boolean;
  className?: string;
  itemClassName?: string;
}

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  pageSizes: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export interface TableActionsProps extends ChildrenProps {
  /** What the buttons act on, e.g. "Web development". Names the group for screen readers. */
  label: string;
}

/** Hover colour of a row action: neutral, or red for destructive ones. */
export type TableActionTone = "neutral" | "danger";

export interface TableActionButtonProps extends ChildrenProps {
  /** Accessible name, e.g. "Delete Web development". */
  label: string;
  /** Short text in the tooltip, e.g. "Delete". */
  tooltip: string;
  onClick: () => void;
  tone?: TableActionTone;
  disabled?: boolean;
  /** The button opens a dialog. */
  opensDialog?: boolean;
  /** Keeps the tooltip shown, e.g. to surface an error. */
  tooltipOpen?: boolean;
}

export interface ActionTooltipProps {
  label: string;
  /** Shown without hover, in red (an error). */
  alert?: boolean;
}

export interface ViewActionProps extends ChildrenProps {
  /** The record's name, for the button's accessible label ("View Web development"). */
  label: string;
  title: string;
  description?: string;
  /** Adds a primary link beside Close in the dialog footer, e.g. to the edit page. */
  editHref?: string;
  /** Text of that link. Defaults to "Edit". */
  editLabel?: ReactNode;
  /** Optional icon tile and small caps line in the dialog header. */
  icon?: ReactNode;
  eyebrow?: string;
  /** Keep the scroll position when following the link (it opens a drawer on the same page). */
  editScroll?: boolean;
}

export interface EditActionProps {
  href: string;
  /** The record's name, for the accessible label ("Edit Web development"). */
  label: string;
  /** Tooltip and the start of the accessible label. Defaults to "Edit". */
  tooltip?: string;
  /** Keep the scroll position, e.g. when the link opens a drawer over the list. */
  scroll?: boolean;
}

/** An icon link in a table row, e.g. to start a proposal for the record. */
export interface LinkActionProps extends ChildrenProps {
  href: string;
  /** Accessible name, e.g. "New proposal for Jane Doe". */
  label: string;
  tooltip: string;
}

export interface EmailActionProps {
  recipient: EmailRecipient;
}

export interface DeleteActionProps {
  action: () => Promise<ActionResult>;
  /** The record's name, for the accessible label ("Delete Web development"). */
  label: string;
  /** The confirmation dialog's title and body. */
  title: string;
  body: ReactNode;
  /** The confirm button and tooltip. Defaults to "Delete". */
  confirmLabel?: string;
  redirectTo?: string;
}

export interface RunActionProps extends ChildrenProps {
  /** Runs at once, without asking (for safe, reversible changes). */
  action: () => Promise<ActionResult>;
  /** Accessible name, e.g. "Mark Jane's enquiry as handled". */
  label: string;
  tooltip: string;
}

export interface ViewDetailsModalProps extends ChildrenProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Extra footer buttons, drawn after Close. */
  actions?: ReactNode;
  icon?: ReactNode;
  eyebrow?: string;
}

/** Where a new project comes from: a client, or a lead that becomes one (when it isn't already, if known). */
export type ProjectSource = { kind: "client"; id: string } | { kind: "lead"; id: string; becomesClient?: boolean };

export interface StartProjectButtonProps {
  source: ProjectSource;
  /** Who it's for, in the dialog's title. */
  name: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** An icon button for a table row, instead of a labelled one. */
  compact?: boolean;
}

export interface DeleteConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  tone?: ActionConfirm["tone"];
  pending?: boolean;
  error?: string | null;
}

/** The first cell of a row: an optional thumbnail or initials, the record's name and a line under it. */
export interface RecordCellProps {
  title: ReactNode;
  href?: string;
  subtitle?: ReactNode;
  /** Image URL for the thumbnail. With `fallback`, the tile shows that text when there is no image. */
  image?: string | null;
  fallback?: string;
  shape?: "square" | "circle";
  /** Bold name, e.g. for unread items. */
  emphasis?: boolean;
  /** Monospaced subtitle, for paths and slugs. */
  mono?: boolean;
  scroll?: boolean;
}

export interface DetailSectionProps extends ChildrenProps {
  title?: string;
}

export interface DetailItemProps {
  label: string;
  /** Spans both columns, for long text. Empty values show as a dash. */
  wide?: boolean;
  /** Optional icon to the left of the label and value. */
  icon?: ReactNode;
  children?: ReactNode;
}

export interface DetailImageProps {
  src: string | null | undefined;
  shape?: "square" | "circle";
}

export interface DetailTagsProps {
  items: string[];
  /** Outlined pills instead of filled ones. */
  outline?: boolean;
}

export interface DetailTextProps extends ClassNameProps {
  /** Plain text; line breaks are kept. */
  text: string | null | undefined;
}

export interface DetailLinkProps {
  href: string;
  children: ReactNode;
  /** Opens in a new tab with no referrer (for addresses typed by visitors). */
  external?: boolean;
}

export interface ServiceDetailsProps {
  service: Service;
}

export interface CaseStudyDetailsProps {
  item: CaseStudy;
}

export interface PostDetailsProps {
  post: BlogPost;
  state: "draft" | "scheduled" | "published";
}

export interface TeamMemberDetailsProps {
  member: TeamMember;
}

export interface TestimonialDetailsProps {
  item: Testimonial;
  /** Label of the linked case study, when there is one. */
  caseStudy?: string;
}

export interface TechnologyDetailsProps {
  item: Technology;
}

export interface JobDetailsProps {
  job: JobOpening;
}

export interface EnquiryDetailsProps {
  enquiry: Enquiry;
}

export interface QuoteBriefCardProps {
  enquiry: Enquiry;
  /** On the enquiry's own page, or beside a proposal being written from it. */
  context: "enquiry" | "proposal";
  /** Listed under the brief beside a proposal; the enquiry page shows them in their own card. */
  attachments?: EnquiryAttachment[];
}

export interface AttachmentListProps {
  enquiryId: string;
  attachments: EnquiryAttachment[];
}

export interface ApplicantDetailsProps {
  application: Application;
}

// --- Applicant tracking -----------------------------------------------------------

/** How a hiring stage looks: its name, a one-line hint and its colour classes. */
/** How a pipeline stage looks on a kanban board (hiring, leads): its colours and the words beside them. */
export interface BoardStage {
  label: string;
  hint: string;
  /** The glowing dot beside the stage's name, also used for its meters. */
  dot: string;
  /** The gradient's start colour at the top of the stage's column. */
  tint: string;
  /** The card avatar's gradient and shadow. */
  avatar: string;
  /** The card's hover border and glow. */
  glow: string;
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

/** One board column: a stage, its cards and the drop target around them. */
export interface StageColumnProps {
  status: ApplicationStatus;
  items: Application[];
  total: number;
  /** A card is being dragged over this column. */
  over: boolean;
  /** Whether the card being dragged can be dropped here; null while none is. */
  allowed: boolean | null;
  /** Folded to its name and count. */
  folded: boolean;
  /** Folds or opens it; left out for a column that is always open. */
  onFold?: () => void;
  draggingId: string | null;
  openHref: Record<string, string>;
  received: Record<string, string>;
  viewAllHref: string;
  /** Returns whether a card is being dragged, so files or text dragged in from elsewhere are ignored. */
  onDragOver: () => boolean;
  onDragLeave: () => void;
  onDrop: () => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}

/** A filter pill above the board: "All" or one stage, with its count. */
export interface StageTileProps {
  href: string;
  label: string;
  count: number;
  active: boolean;
  /** The stage's dot, or the board icon for "All". */
  marker: ReactNode;
  /** Small text at the top right, such as the stage's share of everyone. */
  aside?: string;
  /** The meter's fill. */
  children: ReactNode;
}

/** What the drawer loads for one applicant: the fresh record, the team's notes and a signed CV link. */
export interface ApplicantRecord {
  application: Application;
  notes: RecordNote[];
  cvUrl: string | null;
  match: CvMatch | null;
  canEdit: boolean;
  canDecide: boolean;
  canSchedule: boolean;
  canArchive: boolean;
}

/** The drawer's last load: whose it was, and the record (null when the application is gone or the load failed). */
export interface ApplicantLoad {
  id: string;
  /** The applicants on screen when it was read, so the newer of the two is shown. */
  applications: Application[];
  record: ApplicantRecord | null;
  failed: boolean;
}

/** Who is looking, for the drawer's note permissions. */
export interface ApplicantViewer {
  actorId: string;
  canDeleteAnyNote: boolean;
}

/** The board or list, with the applicant drawer that their links open. */
export interface ApplicantWorkspaceProps extends ChildrenProps, ApplicantViewer {
  /** The applicants on screen, so the drawer can show one at once while the rest loads. */
  applications: Application[];
}

export interface ApplicantDrawerProps extends ApplicantViewer {
  applications: Application[];
}

export interface ApplicantPanelProps extends ApplicantViewer {
  application: Application;
  /** Null while the notes and CV link are still loading. */
  notes: RecordNote[] | null;
  cvUrl: string | null;
  /** Null while it loads. */
  match: CvMatch | null;
  canEdit: boolean;
  canDecide: boolean;
  canSchedule: boolean;
  canArchive: boolean;
  /** The notes and CV link couldn't be loaded. */
  failed: boolean;
  onRetry: () => void;
  closeHref: string;
}

/** An applicant's stage as shown, and how to move them. */
export interface ApplicantStage {
  status: ApplicationStatus;
  suggestion: Suggestion | null;
  /** A move is being saved. */
  pending: boolean;
  /** Why the last move wasn't saved. */
  error: string | null;
  /** The stages they can go to next, and those a mistake can be put right to. */
  next: readonly ApplicationStatus[];
  back: readonly ApplicationStatus[];
  /** With `from`, only someone still in that stage is moved. */
  move: (to: ApplicationStatus, from?: ApplicationStatus) => void;
}

/** A move waiting for its reason. */
export type AskedMove = ReasonAsked & { from?: ApplicationStatus };

export interface ApplicantStageProviderProps extends ChildrenProps {
  /** Their stage, what is suggested for them, so a move against it asks why, and when they last moved. */
  application: Pick<Application, "id" | "name" | "status" | "suggestion" | "statusChangedAt" | "rejectedFrom" | "withdrawnFrom" | "hiringProgress">;
  canSchedule?: boolean;
  /** Leave the page as it is after a move, instead of reading it again. */
  stay?: boolean;
}

export interface StagePillsProps {
  /** Names the group of radio buttons. */
  name: string;
  stages: readonly ApplicationStatus[];
}

export interface StageOnlyProps extends ChildrenProps {
  except: readonly ApplicationStatus[];
}

export interface LastMoveProps {
  application: Pick<Application, "status" | "statusChangedAt" | "statusChangedByName">;
}

export interface ScheduleLinkProps {
  applicationId: string;
  /** An interview is coming up, or one that is over still waits for feedback. */
  booked: boolean;
}

export interface StagePickerProps {
  applicationId: string;
}

export interface RecordNotFoundProps {
  title: string;
  backHref: string;
  backLabel: string;
}

export interface RatingStarsProps {
  applicationId: string;
  rating: number | null;
}

export interface NoteFormProps {
  /** The bound Server Action that saves the note from the form's `body`. */
  action: FormAction;
  placeholder?: string;
}

export interface NoteListProps {
  notes: RecordNote[];
  actorId: string;
  canDeleteAny: boolean;
  deleteAction: (noteId: string) => Promise<ActionResult>;
}

export interface ApplicantsTableProps {
  applications: Application[];
  openHref: Record<string, string>;
  matchSort: DataTableColumnBase["serverSort"];
  /** Toolbar heading (the stage). */
  title: ReactNode;
  serverPage: ServerPage;
  /** The server's pagination. */
  footer: ReactNode;
  empty: ReactNode;
  /** Adds a box per row for the bulk bar. */
  selectable?: boolean;
  canArchive: boolean;
}

/** Hands the drag's applicant id between a card and the column it's dropped on. */
/** A card dropped where a reason is needed. */
export type AskedBoardMove = ReasonAsked & { id: string };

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
  /** The right-hand value, e.g. when it arrived. */
  end: ReactNode;
}

export interface RecentApplicantsProps {
  applications: Application[];
}

/** One website page as the Pages list shows it: built on the server, so dates arrive already formatted. */
export interface PageListItem {
  key: PageKey;
  title: string;
  path: string;
  description: string;
  sections: PageSectionSummary[];
  /** Thumbnail image shown in the list. */
  image: string;
  /** How many of its sections are hidden. */
  hidden: number;
  /** Saved at least once, rather than still on the template's layout. */
  customized: boolean;
  /** "Custom SEO · share image", "Default SEO"… */
  seo: string;
  /** "Edited 12 Dec 2026, 10:04 by Sam", or a note that nothing changed yet. */
  edited: string;
}

/** The Pages list's filter: every page, or only those in one state. */
export type PageFilter = "all" | "customized" | "default" | "hidden";

export interface PagesHeaderProps extends ChildrenProps {
  title: string;
  description: string;
  icon: LucideIcon;
  actions?: ReactNode;
}

export interface PageStatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: DashboardTone;
  note?: string;
}

export interface PageListProps {
  pages: PageListItem[];
}

export interface PageFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  filter: PageFilter;
  onFilterChange: (value: PageFilter) => void;
}

export interface PageCardProps {
  page: PageListItem;
}

export interface PageActionMenuProps {
  title: string;
  editor: string;
  path: string;
}

export interface PageThumbnailProps {
  image: string;
}

export interface NotificationDropdownProps {
  /** Unread count when the page rendered; the bell keeps it fresh. */
  unread: number;
  /** Smaller, for the mobile header. */
  compact?: boolean;
  /** The newest notifications, read when the dropdown opens. */
  load: () => Promise<NotificationFeed>;
  setRead: (id: string, read: boolean) => Promise<ActionResult>;
  markAllRead: () => Promise<ActionResult>;
  /** Whether a notification's link may be followed; one that may not opens the full list instead. */
  canFollow?: (link: string) => boolean;
  /** The full list, linked at the foot of the dropdown. */
  allHref: string;
  /** What shows up here, said when there is nothing yet. */
  emptyHint: string;
}

export interface NotificationBellProps {
  /** Unread count when the page rendered; the bell keeps it fresh. */
  unread: number;
  /** Smaller, for the mobile header. */
  compact?: boolean;
}

export interface NotificationItemProps {
  notification: AdminNotification;
  onOpen: (notification: AdminNotification) => void;
  onToggleRead: (notification: AdminNotification) => void;
}

export interface QuickAddItem {
  label: string;
  href: string;
  icon: AdminIcon;
  permission: Permission;
  /** Set while the module is still to come, e.g. "Phase 2": the item shows, greyed out. */
  soon?: string;
}

export interface QuickAddMenuProps {
  items: Omit<QuickAddItem, "permission">[];
}

/** The last record search: what was searched for and what came back. */
export interface RecordSearch {
  term: string;
  items: QuickSearchItem[];
  /** The search itself failed, as opposed to finding nothing. */
  failed: boolean;
}

/** One heading of the quick search's results: "Go to", "Create", or a kind of record ("Projects"). */
export interface QuickSearchGroup {
  heading: string;
  items: QuickSearchItem[];
}

/** A module that arrives in a later phase, as its placeholder page describes it. */
export interface ModulePlan {
  title: string;
  description: string;
  phase: string;
  icon: AdminIcon;
  /** What the module will do, one line each. */
  features: string[];
  /** Where the same work happens today, if anywhere. */
  meanwhile?: { label: string; href: string };
}

export interface ModulePlaceholderProps {
  plan: ModulePlan;
}

export interface MediaLibraryScreenProps {
  /** The page's own address, for its search, filters and paging. */
  basePath: "/admin/media";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export interface SideDrawerProps extends ChildrenProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  width?: "md" | "lg";
}

// --- CRM ----------------------------------------------------------------------

/** What the person looking at leads may do with them. */
export interface LeadAccess {
  actorId: string;
  canEdit: boolean;
  canDelete: boolean;
  canConvert: boolean;
  /** Start a project straight from the lead (projects:create). */
  canStart: boolean;
  /** Email is set up and they may edit leads, so the composer can send. */
  canEmail: boolean;
  canDeleteAnyNote: boolean;
}

/** Dates a lead card shows, formatted on the server so the board renders the same in every timezone. */
export interface LeadCardMeta {
  added: string;
  followUp: string | null;
}

export interface LeadBoardProps {
  board: LeadBoard;
  openHref: Record<string, string>;
  meta: Record<string, LeadCardMeta>;
  stageHref: Record<LeadStage, string>;
  canEdit: boolean;
  quick: LeadQuickAccess;
}

/** The shortcuts a lead card offers on hover. */
export interface LeadQuickAccess {
  email: boolean;
}

export type LeadBoardState = Omit<LeadBoard, "total">;

export interface LeadMove {
  id: string;
  to: LeadStage;
}

export interface LeadDrag {
  id: string;
  from: LeadStage;
}

export interface LeadColumnProps {
  stage: LeadStage;
  items: Lead[];
  total: number;
  value: number;
  over: boolean;
  draggingId: string | null;
  draggable: boolean;
  openHref: Record<string, string>;
  meta: Record<string, LeadCardMeta>;
  quick: LeadQuickAccess;
  onEmail: (lead: Lead) => void;
  viewAllHref: string;
  onDragOver: () => boolean;
  onDragLeave: () => void;
  onDrop: () => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}

export interface LeadCardProps {
  lead: Lead;
  href: string;
  meta?: LeadCardMeta;
  dragging?: boolean;
  quick?: LeadQuickAccess;
  onEmail?: (lead: Lead) => void;
}

export interface LeadWorkspaceProps extends ChildrenProps, LeadAccess {
  /** The leads on screen, so the drawer can show one at once while its notes load. */
  leads: Lead[];
  team: TeamOption[];
}

export type LeadDrawerProps = Omit<LeadWorkspaceProps, "children">;

export interface LeadLoad {
  id: string;
  detail: LeadDetail | null;
  failed: boolean;
}

export interface LeadPanelProps extends LeadAccess {
  lead: Lead;
  team: TeamOption[];
  /** Null while the notes and history load. */
  detail: LeadDetail | null;
  failed: boolean;
  onRetry: () => void;
  closeHref: string;
}

export interface LeadStagePickerProps {
  leadId: string;
  stage: LeadStage;
  disabled?: boolean;
}

export interface LeadControlsProps {
  lead: Lead;
  team: TeamOption[];
  disabled?: boolean;
}

export interface LeadsTableProps {
  leads: Lead[];
  openHref: Record<string, string>;
  serverPage: ServerPage;
  footer: ReactNode;
  empty: ReactNode;
  canDelete: boolean;
}

export type LeadView = "board" | "list";

export interface LeadFiltersProps {
  filters: LeadFilters;
  view: LeadView;
  team: TeamOption[];
  resetHref: string;
}

export interface LeadStatsStripProps {
  stats: LeadStats;
}

export interface ViewSwitchProps {
  view: LeadView;
  hrefs: Record<LeadView, string>;
}

export interface ClientContactsProps {
  contacts: ClientContact[];
  canEdit: boolean;
}

export interface ActivityTimelineProps {
  entries: ActivityEntry[];
  empty?: string;
  /** Show this many, with a button for the rest; leave out for a page of history, shown in full. */
  initial?: number;
}

// --- Users and roles ----------------------------------------------------------

export interface InviteLinkProps {
  invite: InviteResult;
}

export interface ResendInviteButtonProps {
  userId: string;
  name: string;
  /** The admin team's resend unless a client portal login passes its own. */
  action?: (userId: string) => Promise<ActionResult<InviteResult>>;
  /** Button text; "Resend invite" unless the link is for something else, like a new password. */
  label?: string;
}

export interface PortalAccessListProps {
  clientId: string;
  logins: PortalLogin[];
  canEdit: boolean;
}

export interface TeamRequestListProps {
  requests: TeamRequest[];
  /** Approve and turn down (clients:edit). */
  canEdit: boolean;
  /** What shows when there are none. */
  empty?: string;
}

export interface ApproveTeamRequestDialogProps {
  request: TeamRequest;
  action: FormAction<InviteResult>;
}

export interface ThreadDrawerProps extends ChildrenProps {
  title: string;
  /** Where closing goes: the Inbox without the open conversation. */
  closeHref: string;
}

export interface PermissionMatrixProps {
  matrix: Record<EditableRole, Permission[]>;
  canEdit: boolean;
}

// --- Enquiries ------------------------------------------------------------------

export interface EnquiryControlsProps {
  enquiryId: string;
  status: EnquiryStatus;
  assignedTo: string | null;
  team: TeamOption[];
  disabled?: boolean;
}

/** Who an email from the composer goes to, and the record it is logged against. */
export interface EmailRecipient {
  owner: { kind: "enquiry" | "lead" | "client" | "project"; id: string; contactId?: string };
  to: string;
  name: string;
  /** The subject it starts with. */
  subject: string;
}

export interface EmailComposerDialogProps {
  open: boolean;
  onClose: () => void;
  recipient: EmailRecipient;
  onSent?: () => void;
}

export interface EmailComposerProps extends ClassNameProps {
  recipient: EmailRecipient;
  /** Text of the button that opens it. */
  label: string;
  onSent?: () => void;
}

export interface ScreenNoticeProps {
  enquiryId: string;
  /** The signs the screen found, joined with " · ". */
  note: string;
  canEdit: boolean;
}

export interface EmailHistoryProps {
  emails: EmailLog[];
  empty?: string;
  /** Sends a failed email again; failed emails get a Retry button when it is given. */
  retry?: (emailId: string) => Promise<ActionResult>;
}

export interface StaffThreadListProps {
  threads: StaffThread[];
  /** Leave out the client's name, e.g. on the client's own page. */
  hideClient?: boolean;
  /** Leave out the project's name, e.g. in the project's own Inbox. */
  hideProject?: boolean;
  /** What shows when there are none. */
  empty?: string;
}

export interface StaffMessageThreadProps {
  threadId: string;
  messages: StaffMessage[];
}

export interface StaffReplyFormProps {
  action: FormAction;
}

// --- Project workspace --------------------------------------------------------

/** A button that opens a dialog holding one form; the dialog closes and toasts once it saves. */
export interface FormDialogProps extends ChildrenProps {
  action: FormAction;
  title: string;
  description?: string;
  submitLabel: string;
  submitVariant?: ButtonVariant;
  /** What the opening button shows. */
  trigger: ReactNode;
  triggerVariant?: ButtonVariant;
  triggerSize?: ButtonSize;
  /** The opening button's accessible name, when it shows only an icon. */
  triggerLabel?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export interface ProjectTabLink {
  tab: ProjectTab;
  count?: number;
  /** Draws the count in red, e.g. overdue tasks. */
  alert?: boolean;
}

export interface ProjectTabsProps {
  projectId: string;
  current: ProjectTab;
  tabs: ProjectTabLink[];
}

export interface ProgressBarProps extends ClassNameProps {
  value: number;
  label: string;
}

/** The team and milestones a task can be given to. */
export interface TaskFieldOptions {
  team: SelectOption[];
  milestones: SelectOption[];
}

export interface TaskMove {
  id: string;
  to: TaskStatus;
}

export interface TaskBoardProps {
  projectId: string;
  board: TaskBoard;
  canEdit: boolean;
  canCreate: boolean;
  canDelete: boolean;
  options: TaskFieldOptions;
  /** A task to open at once, from a notification's link. */
  openTaskId?: string;
}

export interface TaskColumnProps {
  status: TaskStatus;
  items: Task[];
  over: boolean;
  draggingId: string | null;
  draggable: boolean;
  quickAdd: FormAction | null;
  onOpen: (task: Task) => void;
  onDragOver: () => boolean;
  onDragLeave: () => void;
  onDrop: () => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}

export interface TaskCardProps {
  task: Task;
  dragging: boolean;
  onOpen: () => void;
}

export interface TaskDialogProps {
  open: boolean;
  onClose: () => void;
  /** Null to add a task. */
  task: Task | null;
  action: FormAction;
  options: TaskFieldOptions;
  /** May save changes (tasks:edit); without it the task opens read-only. */
  canEdit: boolean;
  canDelete: boolean;
}

export interface TaskFieldsProps {
  task: Task | null;
  options: TaskFieldOptions;
}

export interface ChecklistEditorProps {
  name: string;
  defaultValue: ChecklistItem[];
}

export interface TaskQuickAddProps {
  action: FormAction;
  status: TaskStatus;
}

export interface TaskListProps {
  tasks: Task[];
  title: string;
  /** Shows the project and client, on the cross-project list. */
  showProject?: boolean;
  empty: ReactNode;
  filters?: ReactNode;
  footer?: ReactNode;
  serverPage?: { total: number; offset: number };
}

export interface MilestoneListProps {
  milestones: Milestone[];
  canEdit: boolean;
}

export interface MilestoneRowProps {
  milestone: Milestone;
  canEdit: boolean;
}

export interface MilestoneTabsProps {
  open: { count: number; list: ReactNode };
  done: { count: number; list: ReactNode };
}

export interface MilestoneFieldsProps {
  milestone?: Milestone;
}

export interface MeetingListProps {
  meetings: Meeting[];
  canEdit: boolean;
}

export interface MeetingBookingCardProps {
  projectId: string;
  /** Null until Cal.com is set up. */
  booking: ProjectBooking | null;
  canEdit: boolean;
}

export interface MeetingTimeChoiceProps {
  lengthOptions: SelectOption[];
}

export interface MeetingFieldsProps {
  meeting?: Meeting;
  /** A new meeting with no join link is booked on Cal.com (its API is set up), so say so on the form. */
  calBooks?: boolean;
}

export interface FileUploadFieldProps {
  label: string;
  hint?: string;
  /** The file it holds now, shown until another is picked. */
  current?: string | null;
  rules: UploadRules;
  /** What the file picker offers; the rules are checked again before uploading. */
  accept: string;
  /** Sends the file to storage and says where it landed. */
  upload: (file: File) => Promise<UploadedFile>;
}

export interface ProjectFileFieldProps {
  projectId: string;
  kind: ProjectFileKind;
  label: string;
  hint?: string;
  /** The file it holds now, shown until another is picked. */
  current?: string | null;
}

export interface DeliverableAccess {
  edit: boolean;
  publish: boolean;
  delete: boolean;
}

export interface DeliverableTableProps {
  deliverables: StaffDeliverable[];
  title: string;
  access: DeliverableAccess;
  /** Shows the project and client, on the cross-project list. */
  showProject?: boolean;
  empty: ReactNode;
  filters?: ReactNode;
  footer?: ReactNode;
  serverPage?: { total: number; offset: number };
}

export interface IntegrationCardProps {
  title: string;
  description: string;
  connected: boolean;
  /** Label and value pairs: addresses and whether a key is set, never the key itself. */
  rows: [string, ReactNode][];
  children?: ReactNode;
}

export interface EmailLogTableProps {
  emails: EmailLog[];
  /** May send a failed email again (integrations:edit). */
  canRetry: boolean;
  empty: ReactNode;
  filters?: ReactNode;
  footer?: ReactNode;
  serverPage?: { total: number; offset: number };
}

export interface DeliverableFieldsProps {
  projectId: string;
  deliverable?: StaffDeliverable;
  canPublish: boolean;
}

export interface DocumentTableProps {
  documents: StaffDocument[];
  canEdit: boolean;
}

export interface DocumentFieldsProps {
  projectId: string;
}

export interface ProjectContactsListProps {
  projectId: string;
  contacts: ProjectContact[];
  canEdit: boolean;
  /** May give logins and change what they can do (clients:edit). */
  canManageLogins: boolean;
}

export interface PortalPermissionTogglesProps {
  projectId: string;
  userId: string;
  name: string;
  permissions: PortalPermission[];
  disabled: boolean;
}

export interface DigestCardProps {
  projectId: string;
  preview: DigestPreview;
  canSend: boolean;
}

export interface ProjectOverviewProps {
  project: Project;
  summary: ProjectSummary;
  milestones: Milestone[];
  meetings: Meeting[];
  activity: ActivityEntry[];
}

export interface ProjectAlert {
  label: string;
  href: string;
  tone: BadgeTone;
}
