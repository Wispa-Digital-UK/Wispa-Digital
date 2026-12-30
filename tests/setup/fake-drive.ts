import { createHash } from "node:crypto";

/*
 * Google's sign-in and Drive, as far as the backup uses them, kept in memory. It takes the place of `fetch` for Google's
 * addresses only, so the app's own code for talking to Drive is what is tested. Nothing leaves this machine.
 */

const FOLDER = "application/vnd.google-apps.folder";

export interface FakeFile {
  id: string;
  name: string;
  parents: string[];
  mimeType: string;
  body: Buffer;
  trashed: boolean;
  /** Google keeps what a file was before. */
  earlier: Buffer[];
}

export interface FakeAccount {
  email: string;
  googleId: string;
  limit: number | null;
  /** Space taken by other things in the account. */
  other: number;
  /** Google took the app's access away. */
  cutOff: boolean;
  /** The company switched Drive off for it. */
  noDrive: boolean;
  scope: string;
  files: Map<string, FakeFile>;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const refuse = (status: number, reason: string) => json({ error: { code: status, errors: [{ reason }] } }, status);

export class FakeGoogle {
  accounts = new Map<string, FakeAccount>();
  /** Every call, as “METHOD path”. */
  calls: string[] = [];
  /** Google isn't answering. */
  down = false;
  badKeys = false;
  /** Looks at each upload before it is taken. Answering with a reason refuses it. */
  onUpload: ((name: string, account: FakeAccount) => { status: number; reason: string } | null | void) | null = null;
  onRemove: ((file: FakeFile, account: FakeAccount) => { status: number; reason: string } | null | void) | null = null;
  private pending = new Map<string, { account: FakeAccount; meta: { id?: string; name: string; parents?: string[] }; fileId?: string; type: string }>();
  private counter = 0;
  private real = globalThis.fetch;

  install(): void {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
      if (!/(^|\.)googleapis\.com$/.test(url.hostname)) return this.real(input, init);
      return this.answer(url, init ?? {});
    }) as typeof fetch;
  }

  uninstall(): void {
    globalThis.fetch = this.real;
  }

  add(email: string, extra: Partial<FakeAccount> = {}): FakeAccount {
    const account: FakeAccount = { email, googleId: `g-${email}`, limit: 15e9, other: 0, cutOff: false, noDrive: false, scope: "https://www.googleapis.com/auth/drive.file", files: new Map(), ...extra };
    this.accounts.set(email, account);
    return account;
  }

  used = (account: FakeAccount) => account.other + [...account.files.values()].reduce((total, file) => total + file.body.length, 0);

  /** Trashed by itself or with a folder above it. */
  isTrashed(account: FakeAccount, file: FakeFile): boolean {
    return file.trashed || file.parents.some((id) => {
      const parent = account.files.get(id);
      return parent ? this.isTrashed(account, parent) : false;
    });
  }

  path(account: FakeAccount, file: FakeFile): string {
    const parent = account.files.get(file.parents[0]);
    return (parent ? `${this.path(account, parent)}/` : "") + file.name;
  }

  /** The files (not the folders) someone would see, with their folders. */
  tree(account: FakeAccount): string[] {
    return [...account.files.values()].filter((file) => file.mimeType !== FOLDER && !this.isTrashed(account, file)).map((file) => this.path(account, file)).sort();
  }

  folder(account: FakeAccount, name: string): FakeFile {
    const found = [...account.files.values()].find((file) => file.mimeType === FOLDER && file.name === name && !this.isTrashed(account, file));
    if (!found) throw new Error(`no folder ${name}`);
    return found;
  }

  file(account: FakeAccount, ending: string): FakeFile {
    const found = [...account.files.values()].find((file) => file.mimeType !== FOLDER && !this.isTrashed(account, file) && this.path(account, file).endsWith(ending));
    if (!found) throw new Error(`no file ${ending}`);
    return found;
  }

  private async answer(url: URL, init: RequestInit): Promise<Response> {
    const method = init.method ?? "GET";
    this.calls.push(`${method} ${url.pathname}`);
    if (this.down) throw new TypeError("fetch failed");
    if (url.hostname === "oauth2.googleapis.com") return this.token(new URLSearchParams(String(init.body)));

    const upload = url.searchParams.get("fake_upload");
    if (upload) return this.receive(upload, Buffer.from(init.body as Uint8Array));
    const auth = new Headers(init.headers).get("authorization")?.replace("Bearer access:", "");
    const account = auth ? this.accounts.get(auth) : undefined;
    if (!account || account.cutOff) return refuse(401, "authError");
    if (url.pathname === "/drive/v3/about") {
      return json({ user: { permissionId: account.googleId, emailAddress: account.email }, storageQuota: { ...(account.limit === null ? {} : { limit: String(account.limit) }), usage: String(this.used(account)) } });
    }
    if (url.pathname === "/drive/v3/files/generateIds") {
      return json({ ids: Array.from({ length: Number(url.searchParams.get("count")) }, () => `f${(this.counter += 1)}_${account.googleId.length}`) });
    }
    if (account.noDrive) return refuse(403, "domainPolicy");
    if (url.pathname.startsWith("/upload/")) return this.upload(url, method, account, init);
    return this.files(url, method, account, init);
  }

  private token(form: URLSearchParams): Response {
    if (this.badKeys || !form.get("client_id") || !form.get("client_secret")) return json({ error: "invalid_client" }, 401);
    const given = form.get("code") ?? form.get("refresh_token") ?? "";
    const account = this.accounts.get(given.replace(/^(code|refresh):/, ""));
    if (!account || (account.cutOff && form.get("refresh_token"))) return json({ error: "invalid_grant" }, 400);
    account.cutOff = false;
    return json({ access_token: `access:${account.email}`, scope: account.scope, ...(form.get("code") ? { refresh_token: `refresh:${account.email}` } : {}) });
  }

  private info = (account: FakeAccount, file: FakeFile) =>
    json({ id: file.id, name: file.name, parents: file.parents, trashed: this.isTrashed(account, file), size: String(file.body.length), md5Checksum: createHash("md5").update(file.body).digest("hex") });

  private store(account: FakeAccount, meta: { id?: string; name: string; parents?: string[]; mimeType?: string }, body: Buffer, type: string): Response {
    const refused = type === FOLDER ? null : this.onUpload?.(meta.name, account);
    if (refused) return refuse(refused.status, refused.reason);
    if (meta.id && account.files.has(meta.id)) return refuse(409, "fileIdInUse");
    if (account.limit !== null && body.length && this.used(account) + body.length > account.limit) return refuse(403, "storageQuotaExceeded");
    if (meta.parents?.some((id) => !account.files.has(id))) return refuse(404, "notFound");
    const file: FakeFile = { id: meta.id ?? "", name: meta.name, parents: meta.parents ?? [], mimeType: type, body, trashed: false, earlier: [] };
    account.files.set(file.id, file);
    return this.info(account, file);
  }

  private upload(url: URL, method: string, account: FakeAccount, init: RequestInit): Response {
    if (url.searchParams.get("uploadType") === "resumable") {
      const key = `u${(this.counter += 1)}`;
      const fileId = method === "PATCH" ? url.pathname.split("/").pop() : undefined;
      if (fileId && !account.files.has(fileId)) return refuse(404, "notFound");
      this.pending.set(key, { account, meta: JSON.parse(String(init.body)), fileId, type: new Headers(init.headers).get("x-upload-content-type") ?? "" });
      return new Response(null, { status: 200, headers: { Location: `https://www.googleapis.com/upload/drive/v3/files?fake_upload=${key}` } });
    }
    const raw = Buffer.from(init.body as Uint8Array);
    const edge = new Headers(init.headers).get("content-type")?.split("boundary=")[1] ?? "";
    const [, first] = raw.toString("latin1").split(`--${edge}\r\n`);
    const meta = JSON.parse(Buffer.from(first.split("\r\n\r\n")[1], "latin1").toString("utf8"));
    const second = raw.indexOf(`--${edge}\r\n`, edge.length + 4);
    const start = raw.indexOf("\r\n\r\n", second) + 4;
    const type = /Content-Type: (.+)\r\n/.exec(raw.subarray(second, start).toString())?.[1] ?? "";
    return this.store(account, meta, raw.subarray(start, raw.lastIndexOf(`\r\n--${edge}--`)), type);
  }

  private receive(key: string, body: Buffer): Response {
    const waiting = this.pending.get(key);
    if (!waiting) return refuse(404, "notFound");
    const { account, meta, fileId, type } = waiting;
    if (!fileId) return this.store(account, meta, body, type);
    const file = account.files.get(fileId);
    if (!file) return refuse(404, "notFound");
    file.earlier.push(file.body);
    file.body = body;
    return this.info(account, file);
  }

  private files(url: URL, method: string, account: FakeAccount, init: RequestInit): Response {
    const id = url.pathname.split("/files/")[1];
    if (!id) {
      if (method === "POST") {
        const meta = JSON.parse(String(init.body));
        return this.store(account, meta, Buffer.alloc(0), meta.mimeType);
      }
      return json({ files: [...account.files.values()].filter((file) => !this.isTrashed(account, file)).map((file) => ({ id: file.id })) });
    }
    const file = account.files.get(id);
    if (!file) return refuse(404, "notFound");
    if (method === "DELETE") {
      const refused = this.onRemove?.(file, account);
      if (refused) return refuse(refused.status, refused.reason);
      const remove = (gone: string) => {
        account.files.delete(gone);
        for (const child of [...account.files.values()].filter((item) => item.parents.includes(gone))) remove(child.id);
      };
      remove(id);
      return new Response(null, { status: 204 });
    }
    if (method === "PATCH") {
      const { name } = JSON.parse(String(init.body || "{}")) as { name?: string };
      if (name) file.name = name;
      const [add, drop] = [url.searchParams.get("addParents"), url.searchParams.get("removeParents")?.split(",") ?? []];
      file.parents = [...file.parents.filter((parent) => !drop.includes(parent)), ...(add ? [add] : [])];
    }
    return this.info(account, file);
  }
}
