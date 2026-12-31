# Google Drive backup of Hiring

Every CV, HR document and the candidate list get a second copy in Google Drive, once a day. Supabase stays the main system. The copy
goes one way: nothing done in Drive changes the portal.

## What is in Google Drive

| Folder | What is in it | Who should see it |
| --- | --- | --- |
| `Wispa Hiring Backup` | CVs as Department / Job / Year / `Name - CV.pdf`, and `Candidate list.xlsx` | Admins, and HR as **Viewer** |
| `Wispa Hiring Exports - Admin only` | A full export each week, the last 8: notes, interviews, feedback, scores, decisions, history, offers without the pay | Admins only |
| `Wispa HR Documents` | The files in Documents, in the same folders as in the portal | Admins, and people who may read all of it |
| `Wispa HR Documents - Admin only` | The same, for files that are admin-only or in an admin-only folder | Admins only |

The last two are made with the first document in each.

The app never shares anything. An admin shares the first folder in Google Drive, and takes access away there when someone
leaves the team.

## Setting it up

### 1. Pick the account

Use a Google account that is only for this backup. A company email or a Gmail address both work. A new Google account may
start with less than 15 GB; the portal shows each account's real space.

**Is the company email run by Google?** Open mail.google.com and sign in with it. If the company inbox opens there, it is
Google Workspace. If Google doesn't know the address, it isn't: use a Gmail address.

### 2. Google (once)

1. Go to console.cloud.google.com and make a project called “Wispa”.
2. APIs & Services > Library > **Google Drive API** > Enable.
3. Google Auth Platform > Get started. App name “Wispa”. Audience:
   - **Internal** when every backup account will be a company email run by Google. Gmail accounts can't be added then.
   - **External** when any of them is a Gmail address. Then press **Publish app** under Audience, so it says “In production”.
     While it says “Testing”, Google ends the connection after 7 days.
4. Data access > Add scopes > `https://www.googleapis.com/auth/drive.file`. The app then sees only files it made.
5. Clients > Create client > **Web application**. Authorised redirect URI, exactly:
   - live: `https://wispa-digital-weld.vercel.app/api/drive/callback`
   - for tests, in a second client: `http://localhost:3200/api/drive/callback`

   The live address is `BETTER_AUTH_URL` with `/api/drive/callback` after it. When the site gets its own domain, add the new
   address here first.

### 3. Vercel

Settings > Environment Variables, for **Production** only:

| Name | Value |
| --- | --- |
| `GOOGLE_DRIVE_CLIENT_ID` | the client ID from step 5 |
| `GOOGLE_DRIVE_CLIENT_SECRET` | the client secret from step 5 |
| `DRIVE_TOKEN_KEY` | a new random key, made with the command below |

To make the key, run this in any terminal that has Node, PowerShell included:

```
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep a copy of `DRIVE_TOKEN_KEY` in a password manager. With another key the backup stops and every account has to be
reconnected. Nothing is lost.

## Going live, in this order

1. Run the migration `20270108000000_drive_backup.sql`. It only adds; the code that is live before it goes on working.
2. Add the three keys in Vercel.
3. Deploy. The code also works without the keys or the migration: it then says what is missing in Hiring settings.
4. Hiring settings > Google Drive backup > **Connect Google Drive**, with the backup account.
5. Press **Back up now**. With many CVs it goes on by itself, every 15 minutes, until none is waiting.
6. In Google Drive, share `Wispa Hiring Backup` with HR as Viewer.

HR documents need one more update, `20270109000000_drive_documents.sql`. It also only adds, and until it has run the backup
leaves HR documents out. Its undo is `docs/undo-20270109-drive-documents.sql`.

To go back: deploy the version before, then run `docs/undo-20270108-drive-backup.sql`. Read the note at its top first.

## How it behaves

- **When.** The daily job (`/api/cron/meeting-reminders`, 07:00 UTC) starts a backup after the reminders. The 15-minute job
  (`/api/cron/hiring`) carries on one that ran out of time, finishes removals and renames folders.
- **Where.** Only on the live site, or on the test project. Not on previews or a developer's computer.
- **No second copies.** A file's Drive id is chosen and saved before it is sent, so trying again can't make another one.
- **Full account.** A warning at 80%. At 95% new CVs go to the next connected account with space. With none, they wait.
- **Deleted in Drive.** Found by the daily run and copied again. Renamed or moved in Drive: left as it is.
- **HR documents.** A copy follows its document when that is renamed, moved or made admin-only, within 15 minutes. A new
  version replaces the old copy. Deleted in the portal: the copy stays, and admins can remove it in Hiring settings.
- **Removing someone.** Their copies in every account, the candidate list and all the exports are deleted for good, and a new
  list and export are made without them. What couldn't be deleted is listed in Hiring settings.
- **Key missing or wrong, Google down, account disconnected.** Only the backup stops. Admins are told in the portal.

## Trying a restore

On the test project only, never on the live one. Do it once after going live, and then every few months.

1. In Google Drive, right-click `Wispa Hiring Backup` > Download. Google may make several ZIP files. Unpack them all into one
   empty folder. With more than one account, do the same for each and unpack them into the same folder.
2. `npm run test:db -- check` has to say the test project is ready. Then `npm run test:db -- migrate`.
3. `npm run test:db -- restore "C:/path/to/that/folder"`. It says how many people and CVs are back, and which CVs are missing.
   Running it twice adds nobody twice.
4. `npm run test:db -- dev`, open localhost:3200/admin/hiring/applicants, and open a few CVs.
5. Afterwards, delete the folder from your computer, and the people from the test project: they are real people's details.

What comes back: name, email, phone, department, job, day, stage, archived or not, and the CV. Notes, interviews, scores and
decisions are in the weekly export, to read. Scores can be made again by screening the CVs.
