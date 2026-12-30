import "server-only";
import { DriveError, driveFault } from "@/lib/drive-error";
import { env } from "@/lib/env";
import { wait } from "@/lib/wait";
import type { DriveAbout, DriveApi, DriveErrorBody, DriveFileInfo, DriveTokens, NewDriveFile } from "@/types/drive";

/*
 * Google Drive over its REST API, with the one permission `drive.file`: the app sees only what it made. Nothing here can
 * share a file or make it public.
 */

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const FOLDER_TYPE = "application/vnd.google-apps.folder";
const FILES = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const TOKENS = "https://oauth2.googleapis.com/token";

/** Google asks for the longer way of uploading above 5 MB. Kept under that, as the file's name counts too. */
const SIMPLE_UPLOAD_MAX = 4.5 * 1024 * 1024;
const TRIES = 4;

/** One call. Google being busy is waited out a few times: every call here can be made twice without harm. */
async function call(url: string, init: RequestInit & { headers?: Record<string, string> }, timeoutMs = 20_000): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    let failure: DriveError;
    let pause = 400 * 2 ** attempt;
    try {
      const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
      if (response.ok) return response;
      failure = driveFault(response.status, (await response.json().catch(() => null)) as DriveErrorBody | null);
      const asked = Number(response.headers.get("retry-after"));
      if (asked > 0) pause = Math.min(asked, 20) * 1000;
    } catch (error) {
      failure = new DriveError("busy", error instanceof Error ? error.name : "network");
    }
    if (failure.fault !== "busy" || attempt >= TRIES) throw failure;
    await wait(pause);
  }
}

const withKeys = (values: Record<string, string>) => {
  const { GOOGLE_DRIVE_CLIENT_ID: id = "", GOOGLE_DRIVE_CLIENT_SECRET: secret = "" } = env();
  return { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: id.trim(), client_secret: secret.trim(), ...values }).toString() };
};

/** Google's page where an admin picks an account and says yes. It asks every time, as only then does Google give a lasting connection. */
export function driveConsentUrl(redirectUrl: string, state: string, email?: string): string {
  const query = new URLSearchParams({
    client_id: env().GOOGLE_DRIVE_CLIENT_ID?.trim() ?? "",
    redirect_uri: redirectUrl,
    response_type: "code",
    scope: DRIVE_SCOPE,
    access_type: "offline",
    prompt: "consent select_account",
    state,
    ...(email ? { login_hint: email } : {}),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
}

export async function tradeCode(code: string, redirectUrl: string): Promise<DriveTokens> {
  const response = await call(TOKENS, withKeys({ grant_type: "authorization_code", code, redirect_uri: redirectUrl }));
  const body = (await response.json()) as { access_token: string; refresh_token?: string; scope?: string };
  return { accessToken: body.access_token, refreshToken: body.refresh_token ?? null, scope: body.scope ?? "" };
}

export async function freshAccess(refreshToken: string): Promise<string> {
  const response = await call(TOKENS, withKeys({ grant_type: "refresh_token", refresh_token: refreshToken }));
  return ((await response.json()) as { access_token: string }).access_token;
}

/** Drive as one connected account. */
export function driveApi(accessToken: string): DriveApi {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const json = { ...headers, "Content-Type": "application/json; charset=UTF-8" };
  const fields = "id,name,size,md5Checksum,trashed,parents";
  const read = async <T,>(url: string): Promise<T> => (await call(url, { headers })).json() as Promise<T>;
  const details = ({ id, name, parent }: NewDriveFile, extra: object = {}) => JSON.stringify({ id, name, ...(parent ? { parents: [parent] } : {}), ...extra });

  /** Google gives an address to send the bytes to. */
  const sendLarge = async (url: string, method: "POST" | "PATCH", metadata: string, body: Buffer, mimeType: string): Promise<Response> => {
    const start = await call(url, { method, headers: { ...json, "X-Upload-Content-Type": mimeType, "X-Upload-Content-Length": String(body.length) }, body: metadata });
    const address = start.headers.get("location");
    if (!address) throw new DriveError("other", "no upload address");
    return call(address, { method: "PUT", headers: { "Content-Type": mimeType }, body: new Uint8Array(body) }, 120_000);
  };

  return {
    async about(): Promise<DriveAbout> {
      const body = await read<{ user: { permissionId: string; emailAddress: string }; storageQuota: { limit?: string; usage?: string } }>(
        "https://www.googleapis.com/drive/v3/about?fields=user(permissionId,emailAddress),storageQuota(limit,usage)",
      );
      return { googleId: body.user.permissionId, email: body.user.emailAddress, limit: body.storageQuota.limit ? Number(body.storageQuota.limit) : null, used: Number(body.storageQuota.usage ?? 0) };
    },

    async newIds(count) {
      return (await read<{ ids: string[] }>(`${FILES}/generateIds?count=${count}&space=drive&type=files`)).ids;
    },

    async createFolder(folder) {
      await call(`${FILES}?fields=id`, { method: "POST", headers: json, body: details(folder, { mimeType: FOLDER_TYPE }) });
    },

    async upload(file, body, mimeType) {
      if (body.length > SIMPLE_UPLOAD_MAX) {
        return (await sendLarge(`${UPLOAD}?uploadType=resumable&fields=${fields}`, "POST", details(file), body, mimeType)).json() as Promise<DriveFileInfo>;
      }
      const edge = `wispa-${file.id}`;
      const parts = Buffer.concat([
        Buffer.from(`--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${details(file)}\r\n--${edge}\r\nContent-Type: ${mimeType}\r\n\r\n`),
        body,
        Buffer.from(`\r\n--${edge}--`),
      ]);
      const response = await call(`${UPLOAD}?uploadType=multipart&fields=${fields}`, { method: "POST", headers: { ...headers, "Content-Type": `multipart/related; boundary=${edge}` }, body: new Uint8Array(parts) }, 60_000);
      return response.json() as Promise<DriveFileInfo>;
    },

    async replaceContent(id, body, mimeType) {
      await sendLarge(`${UPLOAD}/${id}?uploadType=resumable&fields=id`, "PATCH", "{}", body, mimeType);
    },

    async find(id) {
      try {
        return await read<DriveFileInfo>(`${FILES}/${id}?fields=${fields}`);
      } catch (error) {
        if (error instanceof DriveError && error.fault === "gone") return null;
        throw error;
      }
    },

    async rename(id, name) {
      await call(`${FILES}/${id}?fields=id`, { method: "PATCH", headers: json, body: JSON.stringify({ name }) });
    },

    async move(id, parent) {
      const { parents = [] } = await read<DriveFileInfo>(`${FILES}/${id}?fields=${fields}`);
      const leaving = parents.filter((item) => item !== parent);
      if (parents.includes(parent) && !leaving.length) return;
      const query = new URLSearchParams({ fields: "id", ...(parents.includes(parent) ? {} : { addParents: parent }), ...(leaving.length ? { removeParents: leaving.join(",") } : {}) });
      await call(`${FILES}/${id}?${query}`, { method: "PATCH", headers: json, body: "{}" });
    },

    async listIds() {
      const ids = new Set<string>();
      let page: string | undefined;
      do {
        const query = new URLSearchParams({ q: "trashed = false", fields: "nextPageToken,files(id)", pageSize: "1000", spaces: "drive", ...(page ? { pageToken: page } : {}) });
        const body = await read<{ nextPageToken?: string; files: { id: string }[] }>(`${FILES}?${query}`);
        body.files.forEach((file) => ids.add(file.id));
        page = body.nextPageToken;
      } while (page);
      return ids;
    },

    async remove(id) {
      try {
        await call(`${FILES}/${id}`, { method: "DELETE", headers });
      } catch (error) {
        if (!(error instanceof DriveError && error.fault === "gone")) throw error;
      }
    },
  };
}
