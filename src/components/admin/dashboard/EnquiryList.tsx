import { ArrowRight, Inbox, Mail } from "lucide-react";
import Link from "next/link";
import { ExpandableRow } from "@/components/admin/dashboard/ExpandableRow";
import { dashboardRowColumns as rowColumns } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import type { EnquiryListProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

const action = "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-150";

/** The newest unanswered enquiries. Each row opens in place to show the message and reply options. */
export function EnquiryList({ enquiries }: EnquiryListProps) {
  return (
    <section aria-labelledby="new-enquiries">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="new-enquiries" className="text-lg">
          Recent enquiries
        </h2>
        <Link
          href="/admin/enquiries"
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-accent-700 transition-colors duration-150 hover:bg-accent-50"
        >
          Open inbox <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {enquiries.length === 0 ? (
        <div className="flex items-center gap-4 rounded-card bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
          <span className="grid size-11 place-items-center rounded-full bg-accent-50 text-accent-600" aria-hidden="true">
            <Inbox className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-medium text-ink-950">You&apos;re all caught up</p>
            <p className="mt-0.5 text-sm text-ink-500">New messages from the contact form will appear here.</p>
          </div>
        </div>
      ) : (
        <>
          <div className={`hidden gap-4 px-4 pb-2 text-xs font-medium text-ink-500 sm:grid ${rowColumns}`} aria-hidden="true">
            <span className="pl-[52px]">Name</span>
            <span>Looking for</span>
            <span>Received</span>
            <span className="w-8" />
          </div>
          <ul className="space-y-2">
            {enquiries.map((enquiry) => (
              <li key={enquiry.id}>
                <ExpandableRow
                  name={enquiry.name}
                  subtitle={enquiry.company ?? enquiry.email}
                  middle={enquiry.source === "quote" ? `Quote: ${enquiry.serviceLabel ?? "not sure yet"}` : (enquiry.serviceLabel ?? "Not specified")}
                  end={<LocalTime value={enquiry.createdAt} />}
                >
                  <p className="line-clamp-4 text-sm leading-6 whitespace-pre-wrap text-ink-800">{enquiry.message || "No message."}</p>
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-500">
                    <div className="flex gap-1">
                      <dt>Email</dt>
                      <dd className="text-ink-800">{enquiry.email}</dd>
                    </div>
                    {enquiry.website ? (
                      <div className="flex gap-1">
                        <dt>Website</dt>
                        <dd>
                          <a href={externalHref(enquiry.website)} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-700 hover:underline">
                            {enquiry.website}
                          </a>
                        </dd>
                      </div>
                    ) : null}
                    {enquiry.timing ? (
                      <div className="flex gap-1">
                        <dt>Timing</dt>
                        <dd className="text-ink-800">{enquiry.timing}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <Link href={`/admin/enquiries/${enquiry.id}`} className={`${action} bg-ink-950 text-card hover:bg-ink-800`}>
                      Open enquiry <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    <a href={`mailto:${enquiry.email}`} className={`${action} text-ink-700 ring-1 ring-line ring-inset hover:bg-paper`}>
                      <Mail className="size-3.5" aria-hidden="true" /> Reply
                    </a>
                  </div>
                </ExpandableRow>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
