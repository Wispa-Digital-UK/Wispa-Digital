import { salaryPeriods } from "@/config/hiring";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/utils";
import type { OfferDetailsProps } from "@/types/offers";

/** What an offer says. The salary shows only to people who may see it. */
export function OfferDetails({ offer }: OfferDetailsProps) {
  const { pay } = offer;
  return (
    <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      <dt className="text-ink-500">Salary</dt>
      <dd className="font-medium text-ink-950 tabular-nums">
        {pay ? `${formatMoney(pay.salary, pay.currency)} ${salaryPeriods[pay.period]}` : <span className="font-normal text-ink-500">Only HR and the hiring manager see this</span>}
      </dd>
      <dt className="text-ink-500">Last day to answer</dt>
      <dd className="text-ink-900">{formatDate(offer.expiresOn, "UTC")}</dd>
      <dt className="text-ink-500">Joining date</dt>
      <dd className="text-ink-900">{offer.joiningDate ? formatDate(offer.joiningDate, "UTC") : "Not set"}</dd>
      {offer.approvedByName ? (
        <>
          <dt className="text-ink-500">Approved by</dt>
          <dd className="text-ink-900">{offer.approvedByName}</dd>
        </>
      ) : null}
      {offer.declineReason ? (
        <>
          <dt className="text-ink-500">Reason</dt>
          <dd className="whitespace-pre-line text-ink-900">{offer.declineReason}</dd>
        </>
      ) : null}
      {offer.note ? (
        <>
          <dt className="text-ink-500">Note</dt>
          <dd className="whitespace-pre-line text-ink-900">{offer.note}</dd>
        </>
      ) : null}
    </dl>
  );
}
