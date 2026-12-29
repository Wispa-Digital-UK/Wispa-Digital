import { CandidateLinksDialog } from "@/components/admin/hiring/CandidateLinksDialog";
import { externalHref } from "@/lib/url";
import type { CandidateLinksListProps } from "@/types/hiring";

const linkClass = "break-words underline decoration-ink-950/20 underline-offset-4 hover:decoration-ink-950";

/** Where someone lives, and their LinkedIn and GitHub. */
export function CandidateLinksList({ applicationId, links, canEdit }: CandidateLinksListProps) {
  const pages = [
    { label: "LinkedIn", address: links.linkedin },
    { label: "GitHub", address: links.github },
  ];
  return (
    <div>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase">Location and links</h3>
        {canEdit ? <CandidateLinksDialog applicationId={applicationId} links={links} /> : null}
      </div>
      <dl className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
        <dt className="text-ink-500">Location</dt>
        <dd className="text-ink-800">{links.location ?? "—"}</dd>
        {pages.map(({ label, address }) => (
          <div key={label} className="contents">
            <dt className="text-ink-500">{label}</dt>
            <dd className="min-w-0 text-ink-800">
              {address ? (
                <a href={externalHref(address)} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
                  {address.replace(/^https?:\/\/(?:www\.)?/i, "")}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
