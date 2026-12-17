import "server-only";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { getEnquiry, listEnquiryAttachments } from "@/services/enquiries";
import { convertEnquiryToLead } from "@/services/leads";
import type { AdminActor } from "@/types/auth";
import type { LineItem } from "@/types/models/billing";
import type { Enquiry } from "@/types/models/inbox";
import type { ProposalDraft } from "@/types/services";

/** Lines to price: a starting point if an older request named one, then each thing they ticked under "What do you need?". */
function draftLines(enquiry: Enquiry): LineItem[] {
  const point = enquiry.startingPoint;
  const descriptions = [
    ...(point ? [enquiry.engagement ? `${point} (${enquiry.engagement})` : point] : []),
    ...(enquiry.serviceLabel?.split(", ") ?? []),
  ];
  return [...new Set(descriptions)].map((description) => ({ description, quantity: 1, unitPrice: 0 }));
}

/** A proposal is addressed to a lead or a client, so an enquiry without a lead becomes one first. */
export async function prepareEnquiryProposal(actor: AdminActor, enquiryId: string): Promise<void> {
  assertCan(actor, "proposals:create");
  const enquiry = await getEnquiry(actor, enquiryId);
  if (!enquiry) throw new NotFoundError();
  if (!enquiry.leadId) await convertEnquiryToLead(actor, enquiryId);
}

/** A new proposal's starting values from an enquiry: who it's for, a title and the lines to price. */
export async function proposalDraftFromEnquiry(actor: AdminActor, enquiryId: string): Promise<ProposalDraft | null> {
  assertCan(actor, "proposals:create");
  const enquiry = await getEnquiry(actor, enquiryId);
  if (!enquiry) return null;
  const who = enquiry.company ?? enquiry.name;
  const attachments = await listEnquiryAttachments(actor, enquiryId);
  return {
    enquiry,
    attachments,
    defaults: {
      customer: enquiry.leadId ? `lead:${enquiry.leadId}` : undefined,
      title: enquiry.startingPoint ? `${enquiry.startingPoint} for ${who}` : `Proposal for ${who}`,
      items: draftLines(enquiry),
    },
  };
}
