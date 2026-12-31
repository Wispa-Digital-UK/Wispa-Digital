import "server-only";
import { COPY_BATCH } from "@/config/drive";
import { query, queryOne } from "@/lib/db";
import { hasFault } from "@/lib/drive-error";
import { documentFileName, documentPlace } from "@/lib/drive-names";
import { DOCUMENT_COPY_COLUMNS, DOCUMENT_COPY_FROM, DRIVE_ACCOUNTS_TABLE, DRIVE_DOCUMENTS_TABLE } from "@/models/drive";
import { HR_DOCUMENTS_TABLE } from "@/models/hiring";
import { checkAccount, ensureFolder } from "@/services/drive-folders";
import type { CopyJob, CopySource, DocumentCopyRow, DocumentPlaceRow, DriveLayout, DriveRun, OpenAccount } from "@/types/drive";

/*
 * Copies of the HR documents. They have two folders of their own at the top of the account, with the portal's folders in
 * each: one for what HR can open, one for what is admin-only. A copy follows its document when that is renamed, moved or
 * made admin-only. When the document is deleted in the portal its copy stays, until an admin removes it.
 */

/** Whether the current version of `x` has a copy, or one on its way. With `saved`, only one that is there. */
const hasCopy = (saved: boolean) =>
  `exists (select 1 from ${DRIVE_DOCUMENTS_TABLE} n where n.document_id = x.id and n.storage_path = x.storage_path and n.status ${saved ? "= 'saved'" : "<> 'missing'"} and n.remove_asked_at is null)`;

export const waitingDocuments = async (): Promise<number> =>
  (await queryOne<{ total: number }>(`select count(*)::int as total from ${HR_DOCUMENTS_TABLE} x where not ${hasCopy(true)}`))?.total ?? 0;

/** The names in a folder that are taken, without those of `except`: a new version gets the old one's name. */
async function namesIn(account: OpenAccount, folderKey: string, except: string | null): Promise<Set<string>> {
  const rows = await query<{ name: string }>(
    `select lower(file_name) as name from ${DRIVE_DOCUMENTS_TABLE} where account_id = $1 and folder_key = $2 and status <> 'missing' and document_id is distinct from $3`,
    [account.id, folderKey, except],
  );
  return new Set(rows.map((row) => row.name));
}

export const documentSource = (run: DriveRun): CopySource<DocumentPlaceRow> => ({
  table: DRIVE_DOCUMENTS_TABLE,
  skipped: run.documents.skipped,
  onCopied: () => {
    run.documents.copied += 1;
  },
  // A folder made after this run began isn't in its layout yet, so what is in it waits for the next run.
  next: () =>
    query<DocumentPlaceRow>(
      `select x.id, x.folder_id, x.storage_path, x.filename, x.mime_type, x.visibility = 'admin_only' as admin_only from ${HR_DOCUMENTS_TABLE} x
       where x.id <> all($1::uuid[]) and x.folder_id = any($2::uuid[]) and not ${hasCopy(false)} order by x.created_at, x.id limit ${COPY_BATCH}`,
      [[...run.documents.skipped], run.layout.documentFolders],
    ),
  reserve: async (account, rows) => {
    const ids = await account.api.newIds(rows.length);
    const jobs: CopyJob[] = [];
    // One after another, so two of the same name see each other.
    for (const [index, row] of rows.entries()) {
      const folderKey = documentPlace(run.layout, row.folder_id, row.admin_only);
      const fileName = documentFileName(row.filename, await namesIn(account, folderKey, row.id));
      const copy = await queryOne<{ id: string }>(
        `insert into ${DRIVE_DOCUMENTS_TABLE} (document_id, storage_path, account_id, folder_key, drive_id, file_name, source_name)
         select x.id, x.storage_path, $3, $4, $5, $6, $7 from ${HR_DOCUMENTS_TABLE} x where x.id = $1 and x.storage_path = $2
         on conflict do nothing returning id`,
        [row.id, row.storage_path, account.id, folderKey, ids[index], fileName, row.filename],
      );
      if (copy) jobs.push({ id: row.id, copyId: copy.id, driveId: ids[index], path: row.storage_path, folderKey, fileName, mimeType: row.mime_type });
    }
    return jobs;
  },
});

/** Where a copy should be. One whose document is gone goes by its folder, and stays when that is gone too. */
function wantedPlace(layout: DriveLayout, copy: DocumentCopyRow): string {
  const folderId = copy.folder_id ?? copy.folder_key.split(":")[1];
  if (!layout.documentFolders.includes(folderId)) return copy.folder_key;
  return documentPlace(layout, folderId, copy.admin_only ?? copy.folder_key.startsWith("private"));
}

const isOutOfPlace = (layout: DriveLayout, copy: DocumentCopyRow) => wantedPlace(layout, copy) !== copy.folder_key || (copy.filename !== null && copy.filename !== copy.source_name);

const savedCopies = () =>
  query<DocumentCopyRow>(
    `select ${DOCUMENT_COPY_COLUMNS} from ${DOCUMENT_COPY_FROM} join ${DRIVE_ACCOUNTS_TABLE} d on d.id = c.account_id and d.token is not null where c.status = 'saved' and c.remove_asked_at is null order by c.created_at`,
  );

/** Whether a document was renamed, moved or shut off since its copy was made. */
export const documentsOutOfPlace = async (layout: DriveLayout): Promise<boolean> => (await savedCopies()).some((copy) => isOutOfPlace(layout, copy));

/** Moves and renames copies to match the portal. */
export async function placeDocuments(run: DriveRun): Promise<void> {
  for (const copy of (await savedCopies()).filter((item) => isOutOfPlace(run.layout, item))) {
    const account = run.accounts.find((item) => item.id === copy.account_id);
    if (!account) continue;
    const folderKey = wantedPlace(run.layout, copy);
    const sourceName = copy.filename ?? copy.source_name;
    const fileName = documentFileName(sourceName, await namesIn(account, folderKey, copy.document_id));
    try {
      if (folderKey !== copy.folder_key) await account.api.move(copy.drive_id, await ensureFolder(run, account, folderKey));
      if (fileName !== copy.file_name) await account.api.rename(copy.drive_id, fileName);
    } catch (error) {
      if (!hasFault(error, "gone")) throw error;
      // The copy or its new folder was deleted in Drive. This finds out which, and the next run puts it right.
      await checkAccount(run, account);
      run.more = true;
      return;
    }
    await query(`update ${DRIVE_DOCUMENTS_TABLE} set folder_key = $2, file_name = $3, source_name = $4 where id = $1`, [copy.id, folderKey, fileName, sourceName]);
  }
}

/** Lets the copy of an older version go, once the new version has one. */
export async function dropOldVersions(): Promise<void> {
  await query(
    `update ${DRIVE_DOCUMENTS_TABLE} c set remove_asked_at = now() from ${HR_DOCUMENTS_TABLE} x, ${DRIVE_ACCOUNTS_TABLE} d
     where x.id = c.document_id and d.id = c.account_id and d.token is not null and c.storage_path <> x.storage_path and c.status = 'saved' and c.remove_asked_at is null and ${hasCopy(true)}`,
  );
}
