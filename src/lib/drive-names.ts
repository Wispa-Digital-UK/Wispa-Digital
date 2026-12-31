import { DRIVE_DOCUMENTS, DRIVE_EXPORTS, DRIVE_PRIVATE, DRIVE_ROOT, NO_DEPARTMENT, NO_JOB, TEST_PREFIX } from "@/config/drive";
import type { DriveLayout, DrivePlace, LayoutDepartment, LayoutFolder, LayoutJob } from "@/types/drive";

/*
 * What folders and files are called in Drive, and where each folder sits. A folder is known by its key, which never
 * changes: root, exports, department:<id>, job:<id> and year:<job id>:<year>. HR documents are under documents and
 * documents:<folder id>, and the admin-only ones under private and private:<folder id>.
 */

const MAX = 100;

export const departmentKey = (id: string | null) => `department:${id ?? "none"}`;
export const jobKey = (id: string | null) => `job:${id ?? "none"}`;
export const yearKey = (jobId: string | null, year: string) => `year:${jobId ?? "none"}:${year}`;

/** Safe as a file or folder name, in Drive and once downloaded: without the characters Windows refuses, or hidden ones. */
export function cleanName(text: string, fallback = "Untitled"): string {
  const name = Array.from(
    text
      .normalize("NFC")
      .replace(/[\\/:*?"<>|\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim(),
  )
    .slice(0, MAX)
    .join("")
    .replace(/^[. ]+|[. ]+$/g, "");
  if (!name) return fallback;
  return /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(name) ? `${name}_` : name;
}

export const sameFolderName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Names in order, with “(2)” on one that is taken. */
function withoutClashes(names: string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    let free = name;
    for (let count = 2; taken.has(free.toLowerCase()); count += 1) free = `${name} (${count})`;
    taken.add(free.toLowerCase());
    return free;
  });
}

/** What HR typed, or else the department's or job's own name. */
export const folderName = ({ folder, name }: Pick<LayoutDepartment, "folder" | "name">) => cleanName(folder ?? "", cleanName(name));

/** Every folder's name and place. Pass all of them oldest first, so the older one keeps a name two would share. */
export function driveLayout(departments: LayoutDepartment[], jobs: LayoutJob[], place: DrivePlace, folders: LayoutFolder[] = []): DriveLayout {
  const top = place === "test" ? TEST_PREFIX : "";
  const names = new Map([
    ["root", top + DRIVE_ROOT],
    ["exports", top + DRIVE_EXPORTS],
    ["documents", top + DRIVE_DOCUMENTS],
    ["private", top + DRIVE_PRIVATE],
  ]);
  const parents = new Map<string, string | null>([
    ["root", null],
    ["exports", null],
    ["documents", null],
    ["private", null],
  ]);
  const put = (parent: string, items: { key: string; name: string }[]) => {
    const free = withoutClashes(items.map((item) => item.name));
    items.forEach(({ key }, index) => {
      names.set(key, free[index]);
      parents.set(key, parent);
    });
  };
  put("root", [{ key: departmentKey(null), name: NO_DEPARTMENT }, ...departments.map((item) => ({ key: departmentKey(item.id), name: folderName(item) }))]);
  const known = new Set(departments.map((item) => item.id));
  const home = (job: LayoutJob) => (job.departmentId && known.has(job.departmentId) ? job.departmentId : null);
  for (const department of [null, ...known]) {
    put(departmentKey(department), [
      ...(department ? [] : [{ key: jobKey(null), name: NO_JOB }]),
      ...jobs.filter((job) => home(job) === department).map((job) => ({ key: jobKey(job.id), name: folderName(job) })),
    ]);
  }

  // Admin-only itself, or inside a folder that is.
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const isPrivate = (folder: LayoutFolder | undefined): boolean => folder !== undefined && (folder.adminOnly || isPrivate(byId.get(folder.parentId ?? "")));
  // Both trees have every folder, as an admin-only file can be in one that HR sees.
  for (const tree of ["documents", "private"]) {
    for (const parent of [null, ...byId.keys()]) {
      put(parent ? `${tree}:${parent}` : tree, folders.filter((folder) => folder.parentId === parent).map((folder) => ({ key: `${tree}:${folder.id}`, name: cleanName(folder.name) })));
    }
  }

  const year = (key: string) => /^year:(.+):(\d{4})$/.exec(key);
  const nameOf = (key: string): string => year(key)?.[2] ?? names.get(key) ?? "Other";
  const parentOf = (key: string): string | null => {
    const job = year(key)?.[1];
    if (job) return parents.has(`job:${job}`) ? `job:${job}` : jobKey(null);
    return parents.get(key) ?? null;
  };
  const pathOf = (key: string): string[] => {
    const parent = parentOf(key);
    return [...(parent ? pathOf(parent) : []), nameOf(key)];
  };
  const has = (key: string) => names.has(year(key) ? `job:${year(key)?.[1]}` : key);
  return { has, nameOf, parentOf, pathOf, documentFolders: [...byId.keys()], isPrivate: (id) => isPrivate(byId.get(id)) };
}

/** Where a document's copy goes: apart from the rest when it, or a folder above it, is admin-only. */
export const documentPlace = (layout: DriveLayout, folderId: string, adminOnly: boolean) => `${adminOnly || layout.isPrivate(folderId) ? "private" : "documents"}:${folderId}`;

const endingOf = (file: string) => /\.(pdf|docx?|rtf|odt|txt)$/i.exec(file)?.[0].toLowerCase() ?? "";

/**
 * “Candidate name - CV.pdf”. With the day they applied when the folder has that name already, and a number after that.
 * `taken` holds the folder's names in lower case; the new one is added to it.
 */
export function cvFileName(cv: { name: string; cv_filename: string | null; cv_path: string; applied_on: string }, taken: Set<string>): string {
  const ending = endingOf(cv.cv_filename ?? "") || endingOf(cv.cv_path);
  const base = `${cleanName(cv.name, "No name")} - CV`;
  const dated = `${base} (${cv.applied_on})`;
  let name = `${base}${ending}`;
  if (taken.has(name.toLowerCase())) name = `${dated}${ending}`;
  for (let count = 2; taken.has(name.toLowerCase()); count += 1) name = `${dated} (${count})${ending}`;
  taken.add(name.toLowerCase());
  return name;
}

/** A document's own name, with a number when the folder has it already. `taken` is in lower case. */
export function documentFileName(filename: string, taken: Set<string>): string {
  const ending = /\.[a-z0-9]{1,5}$/i.exec(filename)?.[0] ?? "";
  const base = cleanName(ending ? filename.slice(0, -ending.length) : filename, "Document");
  let name = `${base}${ending}`;
  for (let count = 2; taken.has(name.toLowerCase()); count += 1) name = `${base} (${count})${ending}`;
  return name;
}

/** The address that opens a file in Drive, for whoever is signed in to its account or was given access. */
export const driveFileUrl = (driveId: string) => `https://drive.google.com/file/d/${driveId}/view`;

/** The same for a folder. */
export const driveFolderUrl = (driveId: string) => `https://drive.google.com/drive/folders/${driveId}`;
