import { CheckCircle2 } from "lucide-react";
import { approveOfferAction } from "@/app/admin/(shell)/hiring/offers/actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { ApproveOfferButtonProps } from "@/types/offers";

/** Approves the offer as it is on the screen; one changed meanwhile is refused. */
export function ApproveOfferButton({ offer, name }: ApproveOfferButtonProps) {
  return (
    <ActionButton action={approveOfferAction.bind(null, offer.applicationId, offer.updatedAt.toISOString())} variant="primary" ariaLabel={`Approve the offer for ${name}`}>
      <CheckCircle2 aria-hidden="true" /> Approve
    </ActionButton>
  );
}
