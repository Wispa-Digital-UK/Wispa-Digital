import { Check, PartyPopper, Send } from "lucide-react";
import { acceptOfferAction, markHiredAction, markOfferSentAction } from "@/app/admin/(shell)/hiring/offers/actions";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { ApproveOfferButton } from "@/components/admin/offers/ApproveOfferButton";
import { DeclineOfferDialog } from "@/components/admin/offers/DeclineOfferDialog";
import { OfferDetails } from "@/components/admin/offers/OfferDetails";
import { OfferFormDialog } from "@/components/admin/offers/OfferFormDialog";
import { UndoHiredDialog } from "@/components/admin/offers/UndoHiredDialog";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/LocalTime";
import { hiringProgressSteps, offerStatuses } from "@/config/hiring";
import { todayIn } from "@/lib/dates";
import { addDays } from "@/lib/interviews";
import type { OfferCardProps } from "@/types/offers";

/**
 * A selected candidate's offer and the one thing to do next with it: write it, approve it, send it, record their
 * answer, mark them as hired. Earlier offers stay listed below.
 */
export function OfferCard({ applicationId, name, email, jobTitle, progress, hiredAt, panel, offerDays, canDecide, emailReady }: OfferCardProps) {
  const [offer = null, ...earlier] = panel.offers;
  const person = { applicationId, name };
  const hired = progress === "hired";
  const accepted = progress === "offer_accepted";
  const ended = offer?.status === "declined" || offer?.status === "expired";
  const today = todayIn();
  const form = <OfferFormDialog {...person} offer={offer} expiresOn={addDays(today, offerDays)} today={today} />;

  return (
    <Card>
      <CardHeader
        title="Offer"
        description={
          hired || accepted || (offer && !ended)
            ? undefined
            : panel.managerName
              ? `${panel.managerName}, the hiring manager, approves it before it is sent.`
              : "An admin approves it before it is sent. This job has no hiring manager."
        }
        actions={
          hired ? (
            <Badge tone="success">Hired {hiredAt ? <LocalTime value={hiredAt} format="date" /> : null}</Badge>
          ) : offer ? (
            <Badge tone={offerStatuses[offer.status].tone}>{offerStatuses[offer.status].label}</Badge>
          ) : progress && progress !== "selected" ? (
            <Badge tone={hiringProgressSteps[progress].tone}>{hiringProgressSteps[progress].label}</Badge>
          ) : null
        }
      />
      <CardBody className="grid gap-4">
        {offer ? <OfferDetails offer={offer} /> : <p className="text-sm text-ink-500">No offer yet.</p>}
        <div className="flex flex-wrap items-center gap-2">
          {offer?.status === "draft" && panel.canApprove ? <ApproveOfferButton offer={offer} name={name} /> : null}
          {offer?.status === "draft" && !panel.canApprove ? <p className="text-[13px] text-ink-500">Waiting for {panel.managerName ?? "an admin"} to approve it.</p> : null}
          {offer?.status === "approved" && canDecide ? (
            <>
              <CandidateEmailDialog applicationId={applicationId} name={name} email={email} jobTitle={jobTitle} template="offer" label="Write offer email" variant="primary" emailReady={emailReady} />
              <ActionButton
                action={markOfferSentAction.bind(null, applicationId)}
                confirm={{ title: "Sent another way?", body: `Use this when ${name} got the offer without our email, such as a printed letter. Nothing is emailed.`, confirmLabel: "Mark as sent", tone: "primary" }}
              >
                <Send aria-hidden="true" /> Mark as sent
              </ActionButton>
            </>
          ) : null}
          {offer?.status === "sent" && canDecide ? (
            <>
              <ActionButton action={acceptOfferAction.bind(null, applicationId)} variant="primary">
                <Check aria-hidden="true" /> They accepted
              </ActionButton>
              <DeclineOfferDialog {...person} />
            </>
          ) : null}
          {accepted && canDecide ? (
            <ActionButton
              action={markHiredAction.bind(null, applicationId)}
              variant="primary"
              confirm={{ title: `Mark ${name} as hired?`, body: "This fills one of the job’s positions. Nothing is emailed; you can write the welcome email after.", confirmLabel: "Mark as hired", tone: "primary" }}
            >
              <PartyPopper aria-hidden="true" /> Mark as hired
            </ActionButton>
          ) : null}
          {hired && canDecide ? (
            <>
              <CandidateEmailDialog applicationId={applicationId} name={name} email={email} jobTitle={jobTitle} template="welcome" label="Write welcome email" emailReady={emailReady} />
              <UndoHiredDialog {...person} />
            </>
          ) : null}
          {panel.canEdit && !hired && !accepted ? form : null}
        </div>
        {earlier.length ? (
          <details className="text-sm">
            <summary className="cursor-pointer text-[13px] font-medium text-ink-600">Earlier offers ({earlier.length})</summary>
            <ul className="mt-3 grid gap-3">
              {earlier.map((item) => (
                <li key={item.id} className="rounded-xl p-4 ring-1 ring-line ring-inset">
                  <Badge tone={offerStatuses[item.status].tone} className="mb-3">
                    {offerStatuses[item.status].label}
                  </Badge>
                  <OfferDetails offer={item} />
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardBody>
    </Card>
  );
}
