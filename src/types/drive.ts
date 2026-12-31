import type { DRIVE_KEYS } from "@/config/drive";
import type { ReactNode } from "react";
import type { AdminActor } from "@/types/auth";
import type { ApplicationStatus } from "@/types/models/inbox";

export type DriveAccountStatus = "active" | "full" | "old";
export type DriveCopyStatus = "uploading" | "saved" | "missing";
export type DriveFileKind = "list" | "note" | "export";
export type DriveRunKind = "daily" | "more" | "manual" | "removal";
export type DriveKeyName = (typeof DRIVE_KEYS)[number];

/** Where backups may run: the live site, or the test project. Anywhere else, not at all. */
export type DrivePlace = "live" | "test";

/** What went wrong at Google, in the ways the backup treats differently. */
export type DriveFault =
  /** No space left. */
  | "full"
  /** The file or folder isn't there. */
  | "gone"
  /** A file with this id is there already. */
  | "exists"
  /** The connection was withdrawn or ran out. */
  | "signed_out"
  /** Our own keys or project at Google aren't right. */
  | "setup"
  /** This account isn't allowed to use Google Drive. */
  | "blocked"
  /** Google is busy or can't be reached. */
  | "busy"
  | "other";

export interface DriveErrorBody {
  error?: string | { code?: number; message?: string; errors?: { reason?: string }[]; status?: string; details?: { reason?: string }[] };
}

export interface DriveFileInfo {
  id: string;
  name?: string;
  parents?: string[];
  trashed?: boolean;
  size?: string;
  md5Checksum?: string;
}

export interface DriveAbout {
  googleId: string;
  email: string;
  limit: number | null;
  used: number;
}

export interface NewDriveFile {
  id: string;
  name: string;
  parent: string | null;
}

export interface DriveApi {
  about(): Promise<DriveAbout>;
  newIds(count: number): Promise<string[]>;
  createFolder(folder: NewDriveFile): Promise<void>;
  upload(file: NewDriveFile, body: Buffer, mimeType: string): Promise<DriveFileInfo>;
  replaceContent(id: string, body: Buffer, mimeType: string): Promise<void>;
  /** Null when it isn't there. */
  find(id: string): Promise<DriveFileInfo | null>;
  rename(id: string, name: string): Promise<void>;
  move(id: string, parent: string): Promise<void>;
  /** The ids of everything the app made that isn't in the trash. */
  listIds(): Promise<Set<string>>;
  /** For good, past the trash. Nothing happens when it is gone already. */
  remove(id: string): Promise<void>;
}

export interface DriveTokens {
  accessToken: string;
  refreshToken: string | null;
  scope: string;
}

export interface DriveAccountRow {
  id: string;
  google_id: string;
  email: string;
  status: DriveAccountStatus;
  token: string | null;
  space_limit: number | null;
  space_used: number | null;
  space_checked_at: Date | null;
  warned: number;
  connected_at: Date;
  copies?: number;
  root_folder?: string | null;
  documents_folder?: string | null;
}

/** An account as the settings page shows it. Never the token. */
export interface DriveAccount {
  id: string;
  email: string;
  status: DriveAccountStatus;
  connected: boolean;
  spaceLimit: number | null;
  spaceUsed: number | null;
  /** Null when Google gave no limit. */
  percent: number | null;
  copies: number;
  /** Opens its backup folder in Google Drive. */
  folderUrl: string | null;
  /** The same for HR documents. Never the admin-only ones. */
  documentsUrl: string | null;
}

/** A connected account during a run. */
export interface OpenAccount {
  id: string;
  email: string;
  status: DriveAccountStatus;
  warned: number;
  limit: number | null;
  used: number;
  api: DriveApi;
  folders: Map<string, DriveFolderRow>;
}

export interface DriveFolderRow {
  key: string;
  parent_key: string | null;
  drive_id: string;
  name: string;
  ready: boolean;
}

export interface LayoutDepartment {
  id: string;
  name: string;
  folder: string | null;
}

export interface LayoutJob extends LayoutDepartment {
  departmentId: string | null;
}

/** A folder of HR documents. */
export interface LayoutFolder {
  id: string;
  name: string;
  parentId: string | null;
  adminOnly: boolean;
}

/** What each folder is called and where it sits. */
export interface DriveLayout {
  /** Whether the department or job is still there. */
  has(key: string): boolean;
  nameOf(key: string): string;
  parentOf(key: string): string | null;
  /** Its place from the top, as names. */
  pathOf(key: string): string[];
  /** The ids of the folders of HR documents. */
  documentFolders: string[];
  /** Whether a folder of HR documents, or one above it, is admin-only. */
  isPrivate(folderId: string): boolean;
}

/** A CV and what says where its copy goes. */
export interface CvPlaceRow {
  id: string;
  name: string;
  cv_path: string;
  cv_filename: string | null;
  job_id: string | null;
  department_id: string | null;
  /** yyyy-mm-dd, in our time zone. */
  applied_on: string;
}

export interface NamedCv extends CvPlaceRow {
  folderKey: string;
  fileName: string;
}

/** A file that is about to be copied. */
export interface CopyJob {
  /** The application's or document's. */
  id: string;
  copyId: string;
  driveId: string;
  /** In storage. */
  path: string;
  folderKey: string;
  fileName: string;
  mimeType: string;
}

/** One kind of file to copy: CVs or HR documents. */
export interface CopySource<Row> {
  /** Where its copies are written down. */
  table: string;
  /** What couldn't be read this time, so it isn't tried over and over. */
  skipped: Set<string>;
  onCopied(): void;
  /** The next few that have no copy yet. */
  next(): Promise<Row[]>;
  /** Writes down which copies are about to be made. Something deleted a moment ago is left out. */
  reserve(account: OpenAccount, rows: Row[]): Promise<CopyJob[]>;
}

export interface DocumentPlaceRow {
  id: string;
  folder_id: string;
  storage_path: string;
  filename: string;
  mime_type: string;
  admin_only: boolean;
}

/** A document's copy, with the document as it is now. Null when it was deleted. */
export interface DocumentCopyRow {
  id: string;
  document_id: string | null;
  account_id: string;
  drive_id: string;
  folder_key: string;
  file_name: string;
  source_name: string;
  folder_id: string | null;
  filename: string | null;
  admin_only: boolean | null;
}

export interface DriveCopyRow {
  id: string;
  application_id: string | null;
  cv_path: string;
  account_id: string;
  folder_key: string;
  drive_id: string;
  file_name: string;
  status: DriveCopyStatus;
}

export interface DriveFileRow {
  id: string;
  account_id: string;
  kind: DriveFileKind;
  drive_id: string;
  file_name: string;
  status: DriveCopyStatus;
}

/** A file in Drive that belongs to someone, for an admin to see before or after a removal. */
export interface DriveTrace {
  id: string;
  kind: "copy" | "document" | "file";
  fileName: string;
  email: string;
  connected: boolean;
  url: string;
  problem: string | null;
}

/** Someone's backup, on their profile. */
export interface DriveCopyNote {
  savedAt: Date | null;
  url: string | null;
  fileName: string | null;
}

/** One run as it goes. */
export interface DriveRun {
  id: string;
  kind: DriveRunKind;
  place: DrivePlace;
  /** Milliseconds, like Date.now(). */
  deadline: number;
  accounts: OpenAccount[];
  layout: DriveLayout;
  copied: number;
  more: boolean;
  /** In plain words, for the settings page. */
  problems: Set<string>;
  /** Something important didn't work, so this run doesn't count as a backup. */
  failed: boolean;
  /** For admins' bell, by kind of news. */
  notices: Map<string, DriveNotice>;
  /** CVs that couldn't be read this time, so they aren't tried over and over. */
  skipped: Set<string>;
  /** The same for HR documents. Off until the database has the table for them. */
  documents: { on: boolean; copied: number; skipped: Set<string> };
}

export interface DriveNotice {
  title: string;
  message: string;
  /** The same news isn't told again for this many days. */
  everyDays: number;
}

export interface DriveRunResult {
  state: "done" | "busy" | "off";
  ok: boolean;
  copied: number;
  waiting: number;
  more: boolean;
  problem: string | null;
}

/** Whether the backup can work here, before asking Google anything. */
export type DriveReadiness =
  | { ok: true; place: DrivePlace }
  | { ok: false; reason: "migration" | "place" | "keys" | "token_key"; message: string; missing?: DriveKeyName[] };

export interface SupabaseSpace {
  database: { used: number; limit: number; percent: number };
  files: { used: number; limit: number; percent: number };
}

export interface DriveStatus {
  readiness: DriveReadiness;
  accounts: DriveAccount[];
  lastGoodAt: Date | null;
  lastRun: { startedAt: Date; running: boolean; problem: string | null } | null;
  copied: number;
  waiting: number;
  /** For admins only: what is still in Drive after a removal, and copies of people who aren't in the portal any more. */
  leftToRemove: DriveTrace[];
  ownerless: DriveTrace[];
  /** Null until the database has the table for them. */
  documents: { copied: number; waiting: number } | null;
  space: SupabaseSpace | null;
}

export interface FolderNameRow {
  id: string;
  name: string;
  folder: string | null;
  /** What it is called in Drive now. */
  shown: string;
}

export interface FolderNameGroup extends FolderNameRow {
  jobs: FolderNameRow[];
}

/** A part of the ZIP download: everyone, one department, or one department's year. */
export interface BackupPart {
  department: string | null;
  year: number | null;
  label: string;
  files: number;
  bytes: number;
}

export interface BackupFilter {
  department?: string;
  year?: number;
}

export interface CandidateListRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  job_title: string;
  applied_on: string;
  status: ApplicationStatus;
  joined: boolean;
  archived: boolean;
  score: number | null;
  cv_path: string | null;
  file_name: string | null;
  folder_key: string | null;
  account_email: string | null;
}

export interface DriveBackupSectionProps {
  actor: AdminActor;
  /** How connecting an account just ended, from the address. */
  outcome?: string;
}

export interface DriveNumbersProps {
  status: DriveStatus;
}

export interface DriveAccountRowProps {
  account: DriveAccount;
  isAdmin: boolean;
}

export interface SpaceMeterProps {
  label: string;
  used: number | null;
  limit: number | null;
  percent: number | null;
}

export interface DriveTraceListProps {
  traces: DriveTrace[];
  /** What can be done with each. Nothing: the list is only there to read. */
  action?: "removed" | "remove";
}

export interface DriveFolderListProps {
  groups: FolderNameGroup[];
}

export interface FolderNameDialogProps {
  kind: FolderKind;
  row: FolderNameRow;
  /** The folders above it. */
  above: string[];
}

export interface FolderNameFieldProps {
  /** The department's or job's own name. */
  fallback: string;
  defaultValue: string;
  above: string[];
  below: string[];
}

export interface BackupDownloadsProps {
  parts: BackupPart[];
}

export interface DriveSetupHelpProps {
  redirectUrl: string;
  open: boolean;
}

export interface DriveNoticeProps {
  tone: "warning" | "danger" | "success";
  children: ReactNode;
}

export interface DriveCopyLineProps {
  copy: DriveCopyNote;
}


export interface DriveTraceRow {
  id: string;
  kind: DriveTrace["kind"];
  file_name: string;
  drive_id: string;
  email: string;
  connected: boolean;
  remove_problem: string | null;
}

/** A row of the weekly export, as Postgres gives it. */
export type ExportRow = Record<string, unknown>;

export type BackupTables = Record<"applications" | "notes" | "interviews" | "feedback" | "scores" | "decisions" | "history" | "offers" | "jobs", ExportRow[]>;

/** How connecting an account ended. It travels in the address, so it is only ever one of these words. */
export type DriveConnectCode =
  | "connected"
  | "added"
  | "reconnected"
  | "cancelled"
  | "expired"
  | "not_allowed"
  | "no_lasting"
  | "other_account"
  | "blocked"
  | "full"
  | "setup"
  | "busy"
  | "not_ready"
  | "failed";

export type FolderKind = "department" | "job";
