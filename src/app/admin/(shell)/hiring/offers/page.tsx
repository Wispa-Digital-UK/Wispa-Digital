import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { JobsToApprove } from "@/components/admin/hiring/JobsToApprove";
import { ApproveOfferButton } from "@/components/admin/offers/ApproveOfferButton";
import { OfferDetails } from "@/components/admin/offers/OfferDetails";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { offerStatuses } from "@/config/hiring";
import { applicantHref, hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import { listJobsToApprove } from "@/services/job-approval";
import { listOffers } from "@/services/offers";

export const metadata: Metadata = { title: "Offers" };

/**
 * Every selected candidate's offer, those waiting for approval first. A hiring manager without other Hiring access
 * sees the offers and jobs that wait for them.
 */
export default async function OffersPage() {
  const actor = await requireAdmin();
  const [offers, jobs] = await Promise.all([listOffers(actor), listJobsToApprove(actor)]);
  const opensProfile = can(actor, "applicants:view");
  const waiting = offers.filter((offer) => offer.status === "draft").length;
  const out = offers.filter((offer) => offer.status === "sent").length;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.offers} />
      <AdminPageHeader
        title="Offers"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="An offer is written on the candidate’s profile, approved here, then sent. Only an admin, HR and the job’s hiring manager see salaries."
        stats={[
          { label: "to approve", value: waiting, tone: waiting ? "warning" : "neutral" },
          { label: "waiting for an answer", value: out, tone: out ? "accent" : "neutral" },
        ]}
      />
      <div className="grid gap-5">
        {jobs.length ? <JobsToApprove jobs={jobs} /> : null}
        {offers.length ? (
          <ul className="grid gap-4 motion-safe:animate-rise lg:grid-cols-2">
            {offers.map((offer) => (
              <li key={offer.id}>
                <Card className="h-full">
                  <CardBody className="grid gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-[15px] font-semibold text-ink-950">
                          {opensProfile ? (
                            <Link href={applicantHref(offer.applicationId)} className="hover:text-accent-700">
                              {offer.name}
                            </Link>
                          ) : (
                            offer.name
                          )}
                        </h2>
                        <p className="text-[13px] text-ink-500">{offer.jobTitle}</p>
                      </div>
                      <Badge tone={offer.hired ? "success" : offerStatuses[offer.status].tone}>{offer.hired ? "Hired" : offerStatuses[offer.status].label}</Badge>
                    </div>
                    <OfferDetails offer={offer} />
                    {offer.status === "draft" ? (
                      offer.canApprove ? (
                        <div>
                          <ApproveOfferButton offer={offer} name={offer.name} />
                        </div>
                      ) : (
                        <p className="text-[13px] text-ink-500">Waiting for {offer.managerName ?? "an admin"} to approve it.</p>
                      )
                    ) : null}
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
            <EmptyState title="No offers yet" description="Select a candidate, then write their offer on their profile. It shows here for approval." />
          </div>
        )}
      </div>
    </>
  );
}
