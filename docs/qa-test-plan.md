# Agency OS: manual test plan

Run this before a release that touches the admin, the client portal, meetings or email. Each check says what to do and
what should happen. Mark it ✅ or write down what you saw instead.

## 0. Setup

1. Apply migrations: `npm run db:migrate` (through `20261223000000_meetings_email.sql`). Seed demo data on a test database only: `npm run db:seed`.
2. Have these accounts ready:
   - **Admin** (everything)
   - **Editor** (no projects:edit, no integrations)
   - **Client A**: a portal login with all four permissions
   - **Client A2**: a second login on the same client with only *messages*
   - **Client B**: a login on another client
3. Open four browser profiles (or one normal window and incognito windows), one per account, so sessions don't mix.
4. For email checks, set `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_NOTIFY_EMAIL` to an inbox you can read.
5. For meetings, set the Cal.com variables (see `.env.example`) and add the webhook from **Admin › Integrations**.
6. Note one id of each kind that belongs to Client B: a project, deliverable, document, invoice, proposal, message thread and attachment. You will try to open them as Client A.

## 1. Security (must all pass)

| # | Check | Steps | Expected |
|---|-------|-------|----------|
| S1 | Portal needs a client session | Signed out, open `/portal`, `/portal/invoices`, `/portal/meetings` | Sent to `/portal/login?next=…` |
| S2 | Staff can't use the portal | As Admin, open `/portal` | Sent to `/admin` |
| S3 | Clients can't use the admin | As Client A, open `/admin`, `/admin/projects`, `/login` | Sent to `/portal` |
| S4 | Cross-tenant pages are 404 | As Client A, open Client B's ids: `/portal/projects/<id>`, `/portal/invoices/<id>`, `/portal/proposals/<id>`, `/portal/messages/<id>` | The portal's "We couldn't find that" page, the same as for a made-up id |
| S5 | Cross-tenant downloads are 404 | As Client A: `/portal/deliverables/<B id>/download`, `/portal/documents/<B id>/download`, `/portal/messages/<B thread>/attachments/<B attachment>` | 404, no redirect to storage |
| S6 | Cross-tenant actions fail | As Client A, approve Client B's deliverable or answer B's proposal (replay the request from devtools with B's id) | Fails with "not found"; nothing changes for B |
| S7 | No tenant id from input | Start a new message with `projectId` changed to Client B's project in devtools | Refused; the thread is not created on B's project |
| S8 | Hidden fields stay hidden | As Client A, open each portal page with devtools › Network and search the responses for `budget`, `internal`, `file_path`, `notes`, `created_by` and team email addresses | None present |
| S9 | Downloads are signed and short-lived | Download a deliverable; copy the final storage URL and open it again after 3 minutes | Works at first; expired afterwards |
| S10 | Invite token | Invite a portal user; open the link twice; send a new link and try the old one; try a link older than 7 days (edit `expires_at` on a test DB) | First use sets the password; the second use, the old link and the expired link all show "ask for a new one" |
| S11 | Portal permissions | As Client A2 (messages only): open `/portal/invoices`, `/portal/proposals`; try to approve a deliverable | Invoices and Proposals are 404 and not in the nav; there is no approve button, and a replayed approve request is refused |
| S12 | Meetings per client | Book a meeting as Client A; sign in as Client B and open `/portal/meetings` | B never sees A's meeting |
| S13 | Booking can't be moved to another project | Edit the `metadata[ref]` in A's booking link to B's project id (keep the signature), book | The webhook ignores it: no meeting on B's project |
| S14 | Team flag can't be forged | Add `&metadata[by]=team` to a client booking link and book | It's saved as booked by the client, and the team gets the email alert |
| S15 | Webhook signature | `curl -X POST <site>/api/webhooks/calcom -d '{}'` with no or a wrong `X-Cal-Signature-256` | 401 |
| S16 | Secrets stay on the server | View source and the JS bundles on `/portal/meetings` and `/admin/integrations`; search for the Cal.com key, the webhook secret and the Resend key | Not found. Integrations shows keys only as Set / Missing |
| S17 | Sign-in only through the forms | `curl -X POST <site>/api/auth/sign-in/email -H 'content-type: application/json' -d '{"email":"…","password":"…"}'` | 404 |
| S18 | Rate limits | Wrong password 6 times in a row on `/login` and `/portal/login`; send 11 portal messages in a minute; wrong current password 6 times on Profile › Change password | Each is refused with "too many tries" until the window passes |
| S19 | Activity log | Sign in to the portal, approve a deliverable, send a message, change the profile | Each appears in Admin › Activity with actor type *client* |
| S20 | Cookies | devtools › Application › Cookies on the live https site | Session cookie is HttpOnly and Secure |
| S21 | CSRF | Submit a server action from another origin (e.g. a saved HTML form on `file://`) | Refused by Next's origin check |

## 2. Admin UX acceptance

1. **Sidebar**: only the current group is open; pin a link and reload, and it stays pinned; "Find a section" filters links; collapse to icons and back; an Editor sees only the groups their role allows.
2. **Dashboard**: Today's priorities shows overdue invoices, new enquiries, meetings today, waiting approvals and unread messages, each linking to the right filtered list.
3. **Projects list**: status tabs and counts, search, health and progress columns; *New project* with `?client=` preselects the client.
4. **Project workspace**:
   - Switch every tab. A workspace-shaped skeleton shows while it loads, never a blank page.
   - **Tasks**: drag a card between columns; with the keyboard, open a card and change Status; quick-add three tasks in a row with Enter (focus stays in the box); as an Editor, a task opens read-only.
   - **Milestones**: tick done; reorder; *Set progress from milestones* updates the header.
   - **Meetings**: add one by hand; cancel it (the client sees it cancelled); a Cal.com meeting's time can't be edited, and deleting it before it's cancelled is refused.
   - **Files**: upload a deliverable and press Save during the upload. It waits, and saves with the file. Share with client: the client gets a notification and an email.
   - **Contacts**: set the main contact; give portal access; change portal permissions.
   - **Audit**: preview and send the progress digest.
5. **Integrations**: Resend and Cal.com cards show the right state; the email log filters by status and type; *Send again* on a failed email updates its status and the number of tries.
6. **Errors**: stop the database (or break `DATABASE_URL` on a test copy) and open an admin page. You should see the error card. Fix the database and press *Try again*: the page loads without a full reload.

## 3. Portal UX acceptance

1. **Overview**: projects, progress, outstanding (hidden without *finance*), next deadline and alerts.
2. **Deliverables**: approve one; request changes with a note (required); the team gets a notification and an email.
3. **Proposals**: accept or decline; the team gets a notification and an email; a second answer is refused.
4. **Messages**: new thread with a file; reply; a long URL wraps inside the bubble.
5. **Meetings**: with two running projects, switch between them; book a slot; within a minute the booking shows under *Coming up*, and the team gets the alert.
6. **Nav**: while it loads, the nav shows only the always-allowed tabs, then adds the rest. It never shows tabs and then takes them away.
7. **Errors**: same as admin step 6. The portal error card offers *Try again* and *Back to overview*.

## 4. Email (Resend)

| Trigger | Who gets it | Check |
|---------|-------------|-------|
| Portal invite / new password link | The client | Link works once; no password in the email |
| Proposal sent / invoice sent / reminder | The customer | Link opens the document |
| Proposal opened, accepted, declined | Team inbox | Reply-to is the customer |
| Deliverable ready for review | Main contact (or the client's email) | Link opens `/portal/deliverables` |
| Deliverable approved / changes asked | Team inbox | The client's note is included |
| Meeting booked, moved, cancelled by the client | Team inbox | Time, project, who booked, join link |
| Progress digest | Main contact | No budget, tasks or internal notes |

For each one, open the email's plain-text version too, and check it's in Admin › Integrations › Email log. Break `RESEND_API_KEY` on a test copy, trigger one email, then fix the key and use *Send again*.

## 5. Cal.com

1. Book from the portal: the booking appears on the project's Meetings tab and in the portal. The team gets a dashboard notification, an activity entry and an email.
2. Reschedule it in Cal.com: the same meeting moves (no duplicate), and the team and client are told once.
3. Cancel it in Cal.com: it shows cancelled in both places.
4. Resend the same webhook from Cal.com's webhook log: nothing changes, and nobody is notified again.
5. With the API set: *Sync from Cal.com* adds a booking the webhook missed, and *Cancel* in the admin cancels it in Cal.com too.
6. Reminders: Cal.com Workflows send the 24 h and 1 h reminders. These are configured in Cal.com, not in this app.

## 6. Mobile (390 × 844 and 360 × 640)

- **Admin**:
  - the drawer opens, and tapping the right end of a link opens it (doesn't pin);
  - the project tabs, Integrations filters and the task board scroll sideways;
  - dialogs fit the screen and scroll inside.
- **Portal**:
  - the tab row scrolls;
  - the meeting booker fits the screen, with *Open in a new tab* full width;
  - long file names are cut short, not wider than the screen;
  - message bubbles wrap.

## 7. Accessibility

- Every page can be used with the keyboard alone: Tab through the sidebar, tabs, tables, dialogs (Esc closes them, focus returns) and the task board (open a card, change Status).
- A screen reader (NVDA or VoiceOver) names icon buttons (edit, delete, pin, cancel meeting), reads tab counts that need attention as "needs attention", and announces form errors.
- Run Lighthouse › Accessibility on `/admin`, `/admin/projects/<id>`, `/portal`, `/portal/meetings`: 95 or higher, with no contrast failures.

## 8. Performance

- Lighthouse (mobile) on the public pages: aim for 100 (see the PageSpeed notes in `docs/architecture.md`).
- The admin and portal pages are read on every request. The database is in Tokyo, so expect about 200 ms per round trip. A page should take at most two rounds after the session check. Open the workspace and the portal Overview with the server log open, and note the times.
