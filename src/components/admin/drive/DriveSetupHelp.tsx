import { DRIVE_KEYS } from "@/config/drive";
import type { DriveSetupHelpProps } from "@/types/drive";

const code = "rounded bg-ink-950/[0.06] px-1.5 py-0.5 font-mono text-[12.5px] break-all text-ink-900";
const newKeyCommand = "node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"";

/** How to set the backup up at Google and Vercel, once. The same steps with more detail are in docs/drive-backup.md. */
export function DriveSetupHelp({ redirectUrl, open }: DriveSetupHelpProps) {
  const [clientId, clientSecret, tokenKey] = DRIVE_KEYS;
  return (
    <details open={open} className="rounded-xl border border-line px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-ink-900">How to set it up (once) ( For Developer ) </summary>
      <ol className="mt-4 grid list-decimal gap-3 pl-5 text-sm leading-6 text-ink-700">
        <li>
          Pick a Google account that is used only for this backup, not someone’s own. A company email or a Gmail address both work.
        </li>
        <li>
          Is your company email run by Google? Open <strong>mail.google.com</strong> and sign in with it. If your company inbox opens there, yes. If Google doesn’t know the address, no: then use a Gmail address.
        </li>
        <li>
          Go to <strong>console.cloud.google.com</strong>, sign in, and make a new project called “Wispa”.
        </li>
        <li>
          Open <strong>APIs &amp; Services</strong>, then <strong>Library</strong>. Find <strong>Google Drive API</strong> and press <strong>Enable</strong>.
        </li>
        <li>
          Open <strong>Google Auth Platform</strong> and press <strong>Get started</strong>. Call the app “Wispa”. For the audience, pick:
          <ul className="mt-1 list-disc pl-5">
            <li>
              <strong>Internal</strong> if every backup account will be a company email run by Google.
            </li>
            <li>
              <strong>External</strong> if any of them is a Gmail address. Then press <strong>Publish app</strong> under Audience. Without that, Google disconnects the backup after 7 days.
            </li>
          </ul>
        </li>
        <li>
          Under <strong>Data access</strong>, add the permission that ends in <span className={code}>/auth/drive.file</span>. With it the app sees only the files it made itself.
        </li>
        <li>
          Under <strong>Clients</strong>, make a client of the type <strong>Web application</strong>. As its <strong>Authorised redirect URI</strong>, paste exactly this: <span className={code}>{redirectUrl}</span>
        </li>
        <li>
          In Vercel, open the project’s <strong>Settings</strong>, then <strong>Environment Variables</strong>. Add these three for <strong>Production</strong> only:
          <ul className="mt-1 list-disc pl-5">
            <li>
              <span className={code}>{clientId}</span> the client ID from step 7
            </li>
            <li>
              <span className={code}>{clientSecret}</span> the client secret from step 7
            </li>
            <li>
              <span className={code}>{tokenKey}</span> a new random key. On your own computer, run <span className={code}>{newKeyCommand}</span> and keep a copy in your password manager.
            </li>
          </ul>
        </li>
        <li>Redeploy the site, come back here and press “Connect Google Drive”.</li>
      </ol>
    </details>
  );
}
