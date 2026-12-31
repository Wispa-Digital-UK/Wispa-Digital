import type { DriveErrorBody, DriveFault } from "@/types/drive";

const messages: Record<DriveFault, string> = {
  full: "This Google account has no space left.",
  gone: "It isn’t in Google Drive any more.",
  exists: "It is in Google Drive already.",
  signed_out: "Google says this account is no longer connected. Reconnect it.",
  setup: "Google didn’t accept the app’s keys, or the Google Drive API isn’t switched on for the app. Check the setup steps.",
  blocked: "This account can’t use Google Drive. Ask whoever runs your company’s Google accounts to switch Drive on for it, or use another account.",
  busy: "Google Drive isn’t answering right now. It is tried again by itself.",
  other: "Google Drive couldn’t do this.",
};

/** Something Google said no to, or that didn't get through. The message is for people. */
export class DriveError extends Error {
  constructor(
    readonly fault: DriveFault,
    /** Google's own word for it, for the log. Never has anyone's details in it. */
    readonly reason = "",
  ) {
    super(messages[fault]);
    this.name = "DriveError";
  }
}

/** The backup can't go on at all. The message says why, for admins. */
export class BackupStop extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupStop";
  }
}

const reasonOf = (body: DriveErrorBody | null): string => {
  if (!body?.error) return "";
  if (typeof body.error === "string") return body.error;
  return body.error.errors?.[0]?.reason ?? body.error.details?.find((item) => item.reason)?.reason ?? body.error.status ?? "";
};

/** Google's answer in our own terms. Its reasons: developers.google.com/workspace/drive/api/guides/handle-errors. */
export function driveFault(status: number, body: DriveErrorBody | null): DriveError {
  const reason = reasonOf(body);
  const fault = ((): DriveFault => {
    if (/invalid_client|unauthorized_client|redirect_uri_mismatch|accessNotConfigured|SERVICE_DISABLED/i.test(reason)) return "setup";
    if (/invalid_grant/i.test(reason) || status === 401) return "signed_out";
    if (/quotaExceeded/i.test(reason) && !/rate/i.test(reason)) return "full";
    if (status === 429 || status >= 500 || /rateLimit|dailyLimit|RESOURCE_EXHAUSTED/i.test(reason)) return "busy";
    if (status === 404) return "gone";
    if (status === 409) return "exists";
    if (/domainPolicy|driveDisabled|notADriveUser/i.test(reason)) return "blocked";
    return "other";
  })();
  return new DriveError(fault, `${status} ${reason}`.trim());
}

/** Why something didn't work, in words for people. Anything we didn't expect stays in the log. */
export const plainProblem = (error: unknown): string => (error instanceof DriveError || error instanceof BackupStop ? error.message : "Something unexpected went wrong. It is tried again by itself.");

export const hasFault = (error: unknown, ...faults: DriveFault[]): error is DriveError => error instanceof DriveError && faults.includes(error.fault);
