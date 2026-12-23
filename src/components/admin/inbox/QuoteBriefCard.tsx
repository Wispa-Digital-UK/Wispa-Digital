import { ArrowUpRight, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn, truncate } from "@/lib/utils";
import type { QuoteBriefCardProps } from "@/types/admin";
import { AttachmentList } from "./AttachmentList";
import { LocalTime } from "@/components/ui/LocalTime";

/**
 * What a visitor asked for, most fully in the home page's quote request. On the enquiry it heads the page;
 * beside a new proposal it keeps the brief in view, with their message and a way back.
 */
export function QuoteBriefCard({ enquiry, context, attachments = [] }: QuoteBriefCardProps) {
  const beside = context === "proposal";
  const quote = enquiry.source === "quote";
  const facts = [
    { label: "Looking for", value: enquiry.serviceLabel ?? "Not given" },
    ...(quote ? [{ label: "Budget", value: enquiry.budget ?? "Not given" }] : []),
    { label: "Start", value: enquiry.timing ?? "Not given" },
    ...(enquiry.startingPoint ? [{ label: "Starting point", value: [enquiry.startingPoint, enquiry.engagement].filter(Boolean).join(" · ") }] : []),
  ];

  return (
    <Card className="relative overflow-hidden">
      <span className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-accent-100/70 to-transparent" aria-hidden="true" />
      <div className="relative flex items-center gap-3 px-5 pt-5">
        <span className="grid size-10 flex-none place-items-center rounded-xl bg-accent-50 text-accent-700 ring-1 ring-accent-100 ring-inset" aria-hidden="true">
          <ReceiptText className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] leading-6 font-semibold text-ink-950">{quote ? "Quote request" : "Enquiry"}</h2>
          <p className="text-[13px] leading-5 text-ink-500">
            {beside ? <>{enquiry.company ?? enquiry.name}, <LocalTime value={enquiry.createdAt} /></> : "Sent from the home page"}
          </p>
        </div>
        {beside ? (
          <Link
            href={`/admin/enquiries/${enquiry.id}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline"
          >
            Open <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <dl className={cn("relative grid grid-cols-2 gap-2.5 p-5", !beside && "md:grid-cols-3")}>
        {facts.map((fact) => (
          <div key={fact.label} className={cn("rounded-xl bg-card px-3.5 py-3 ring-1 ring-line ring-inset", beside && "first:col-span-full")}>
            <dt className="text-[11px] font-semibold tracking-wide text-ink-500 uppercase">{fact.label}</dt>
            <dd className="mt-1 text-sm leading-5 font-semibold text-ink-950">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {beside && enquiry.message ? (
        <blockquote className="relative mx-5 mb-5 border-l-2 border-accent-300 pl-3.5 text-[13px] leading-6 whitespace-pre-wrap text-ink-700">
          {truncate(enquiry.message, 600)}
        </blockquote>
      ) : null}
      {beside && attachments.length ? (
        <div className="relative px-5 pb-5">
          <AttachmentList enquiryId={enquiry.id} attachments={attachments} />
        </div>
      ) : null}
    </Card>
  );
}
