import { Building2, CalendarDays, Clock, Link2, Mail, MessageSquareText, Phone, User, UserCheck, UserRound } from "lucide-react";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailTags } from "@/components/admin/details/DetailTags";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { enquiryStatusLabels } from "@/config/crm";
import { externalHref } from "@/lib/url";
import type { EnquiryDetailsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

const headingClasses = "mb-3 flex items-center gap-2.5 text-base font-semibold text-ink-900 [&_svg]:size-5 [&_svg]:text-accent-500";

/** A contact-form enquiry, read-only: the full message and everything the sender told us. */
export function EnquiryDetails({ enquiry }: EnquiryDetailsProps) {
  const services = enquiry.serviceLabel?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
        <dl>
          <DetailItem label="Looking for">{services.length ? <DetailTags items={services} outline /> : "Not specified"}</DetailItem>
          {enquiry.source === "quote" ? <DetailItem label="Budget">{enquiry.budget}</DetailItem> : null}
          {enquiry.startingPoint ? <DetailItem label="Starting point">{[enquiry.startingPoint, enquiry.engagement].filter(Boolean).join(" · ")}</DetailItem> : null}
        </dl>
        <dl className="sm:border-l sm:border-line sm:pl-8">
          <DetailItem label="Status">
            <StatusBadge status={enquiry.status} label={enquiryStatusLabels[enquiry.status]} />
            {enquiry.statusChangedAt ? (
              <span className="mt-1.5 block text-xs text-ink-500">
                <LocalTime value={enquiry.statusChangedAt} />
                {enquiry.statusChangedByName ? ` by ${enquiry.statusChangedByName}` : ""}
              </span>
            ) : null}
          </DetailItem>
        </dl>
      </div>

      <section>
        <h3 className={headingClasses}>
          <MessageSquareText aria-hidden="true" /> Message
        </h3>
        <DetailText text={enquiry.message} className="max-h-56 overflow-y-auto" />
      </section>

      <section>
        <h3 className={headingClasses}>
          <UserRound aria-hidden="true" /> Sender
        </h3>
        <dl className="grid rounded-xl px-5 ring-1 ring-line ring-inset sm:grid-cols-2 sm:gap-x-8 [&>div]:border-b [&>div]:border-line [&>div]:py-4 [&>div:last-child]:border-b-0 sm:[&>div:nth-last-child(2)]:border-b-0">
          <DetailItem label="Name" icon={<User />}>
            {enquiry.name}
          </DetailItem>
          <DetailItem label="Email" icon={<Mail />}>
            <DetailLink href={`mailto:${enquiry.email}`}>{enquiry.email}</DetailLink>
          </DetailItem>
          <DetailItem label="Company" icon={<Building2 />}>
            {enquiry.company}
          </DetailItem>
          <DetailItem label="Website" icon={<Link2 />}>
            {enquiry.website ? (
              <DetailLink href={externalHref(enquiry.website)} external>
                {enquiry.website}
              </DetailLink>
            ) : null}
          </DetailItem>
          <DetailItem label="Timing" icon={<CalendarDays />}>
            {enquiry.timing}
          </DetailItem>
          <DetailItem label="Received" icon={<Clock />}>
            <LocalTime value={enquiry.createdAt} />
          </DetailItem>
          <DetailItem label="Phone" icon={<Phone />}>
            {enquiry.phone}
          </DetailItem>
          <DetailItem label="Assigned to" icon={<UserCheck />}>
            {enquiry.assignedToName ?? "Nobody"}
          </DetailItem>
        </dl>
      </section>
    </>
  );
}
