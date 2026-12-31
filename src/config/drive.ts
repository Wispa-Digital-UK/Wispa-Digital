import type { DriveAccountStatus, DriveConnectCode } from "@/types/drive";
import type { BadgeTone } from "@/types/ui";

/** The Supabase project kept for tests, the only one test commands may use. Backups from it go to folders of their own. */
export const TEST_PROJECT = "sbiaszwepyctqzhoxtph";

/**
 * The folders at the top of the account. The first can be shared with HR; the second has notes and decisions in it. HR
 * documents have two of their own, made with the first document in each.
 */
export const DRIVE_ROOT = "Wispa Hiring Backup";
export const DRIVE_EXPORTS = "Wispa Hiring Exports - Admin only";
export const DRIVE_DOCUMENTS = "Wispa HR Documents";
export const DRIVE_PRIVATE = "Wispa HR Documents - Admin only";
export const TEST_PREFIX = "TEST ";

export const NO_DEPARTMENT = "No department";
export const NO_JOB = "General applications";
export const LIST_FILE = "Candidate list.xlsx";
export const NOTE_FILE = "Candidate list has moved.xlsx";

/** How full an account gets before the first warning, and before new CVs go to another one. In percent. */
export const SPACE_WARN = 80;
export const SPACE_FULL = 95;

/** Weekly exports kept, across all accounts, and the days between them. */
export const EXPORTS_KEPT = 8;
export const EXPORT_DAYS = 7;

/** Files prepared together, and sent at the same time. */
export const COPY_BATCH = 15;
export const COPY_WIDTH = 3;

/** Said by a run that found every account full. The settings page has its own box for that, with the button. */
export const NO_SPACE = "No connected Google account has space, so new files are waiting. Add another account.";

/** Admins hear about it when no backup has worked for this long. */
export const STALE_DAYS = 2;

/** What the free Supabase plan allows, in bytes: supabase.com/pricing. Change these after moving to a paid plan. */
export const SUPABASE_LIMITS = { database: 500 * 1024 * 1024, files: 1024 * 1024 * 1024 };

/** A ZIP larger than this is offered in parts, so one download fits the time a request may take. */
export const ZIP_LIMIT = { bytes: 250 * 1024 * 1024, files: 1000 };

export const accountStatuses: Record<DriveAccountStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Active", tone: "success" },
  full: { label: "Full", tone: "danger" },
  old: { label: "Old", tone: "neutral" },
};

/** The keys the server needs, by the names used in Vercel. */
export const DRIVE_KEYS = ["GOOGLE_DRIVE_CLIENT_ID", "GOOGLE_DRIVE_CLIENT_SECRET", "DRIVE_TOKEN_KEY"] as const;

/** What an admin reads after coming back from Google. */
export const connectMessages: Record<DriveConnectCode, { ok: boolean; message: string }> = {
  connected: { ok: true, message: "Google Drive is connected. Press “Back up now” to start the first backup." },
  added: { ok: true, message: "The account is added. New CVs go to it once the active one is full, or when you press “Make active”." },
  reconnected: { ok: true, message: "The account is connected again." },
  cancelled: { ok: false, message: "Nothing was connected: Google’s page was closed or cancelled." },
  expired: { ok: false, message: "That took too long, or was opened twice. Press the button and try again." },
  not_allowed: { ok: false, message: "Google didn’t give permission to save files. Try again, and tick the box about Google Drive files on Google’s page." },
  no_lasting: { ok: false, message: "Google didn’t give a lasting connection. Try again. If it happens once more, remove “Wispa” from the account’s connected apps at myaccount.google.com/connections first." },
  other_account: { ok: false, message: "That is a different Google account. To reconnect, pick the same one. To use a new one, press “Add another account”." },
  blocked: { ok: false, message: "This account can’t use Google Drive. If it is a company account, ask whoever runs your Google Workspace to switch Drive on for it. Or use another account." },
  full: { ok: false, message: "This account has no space left. Free some in it, or use another account." },
  setup: { ok: false, message: "Google didn’t accept the app’s keys, or the Google Drive API isn’t switched on. Check steps 4, 7 and 8 of the setup below." },
  busy: { ok: false, message: "Google isn’t answering right now. Try again in a few minutes." },
  not_ready: { ok: false, message: "The backup isn’t set up on the server yet. See the setup steps below." },
  failed: { ok: false, message: "Something went wrong and nothing was connected. Please try again." },
};
