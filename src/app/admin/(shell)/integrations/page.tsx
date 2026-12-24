import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CopyLinkField } from "@/components/admin/billing/CopyLinkField";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { EmailLogTable } from "@/components/admin/integrations/EmailLogTable";
import { IntegrationCard } from "@/components/admin/integrations/IntegrationCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { emailKindLabels } from "@/config/emails";
import { siteUrl } from "@/config/site";
import { calConfig } from "@/lib/calcom";
import { canSendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { getEmailStats, listEmailLog } from "@/services/emails";
import { getBillingSender } from "@/services/site-settings";
import { EMAIL_KINDS, type EmailKind, type EmailStatus } from "@/types/models/email";

export const metadata: Metadata = { title: "Integrations" };

const setOrMissing = (value: unknown) => (value ? "Set" : "Missing");

/** Email (Resend) and booking (Cal.com): whether each is connected, how to finish setting it up, and every email sent. */
export default async function IntegrationsPage({ searchParams }: PageProps<"/admin/integrations">) {
  const actor = await requirePermission("integrations:view");
  const params = singleParams(await searchParams);
  const status: EmailStatus | undefined = params.status === "failed" || params.status === "sent" ? params.status : undefined;
  const kind = EMAIL_KINDS.find((value) => value === params.kind);
  const page = parsePage(params.page);
  const [emails, stats, sender] = await Promise.all([listEmailLog(actor, { status, kind }, page), getEmailStats(actor), getBillingSender()]);
  const href = (next: { status?: EmailStatus; kind?: EmailKind; page?: number }) => listHref("/admin/integrations", next);

  const { EMAIL_FROM, RESEND_API_KEY, ADMIN_NOTIFY_EMAIL, CALCOM_BASE_URL, CALCOM_USERNAME, CALCOM_EVENT_SLUG, CALCOM_WEBHOOK_SECRET, CRON_SECRET } = env();
  const cal = calConfig();
  const webhookUrl = `${siteUrl}/api/webhooks/calcom`;

  return (
    <>
      <AdminPageHeader
        title="Integrations"
        description="Email through Resend and meeting booking through Cal.com. Keys live in the server’s environment and are never shown here."
        stats={[
          { label: "emails sent (30 days)", value: stats.sent },
          { label: "failed", value: stats.failed, tone: stats.failed ? "danger" : undefined },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <IntegrationCard
          title="Resend"
          description="Every email the site sends: invites, project messages, digests, deliverables and team alerts."
          connected={canSendEmail()}
          rows={[
            ["Sending from", EMAIL_FROM ?? "Missing"],
            ["API key", setOrMissing(RESEND_API_KEY)],
            ["Team alerts go to", ADMIN_NOTIFY_EMAIL || sender.email || "Nowhere yet"],
            ["Last 30 days", `${stats.sent} sent · ${stats.failed} failed`],
          ]}
        >
          {canSendEmail() ? null : (
            <p className="text-[13px] leading-6 text-ink-600">
              Add RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in Resend) to the server’s environment, then restart. ADMIN_NOTIFY_EMAIL sets the
              team inbox; without it, alerts go to the contact email in Site settings.
            </p>
          )}
        </IntegrationCard>
        <IntegrationCard
          title="Cal.com"
          description="Clients book calls on your Cal.com page; bookings land on their project and in their portal."
          connected={Boolean(cal)}
          rows={[
            ["Booking page", cal ? `${cal.baseUrl}/${cal.username}/${cal.eventSlug}` : CALCOM_BASE_URL && CALCOM_USERNAME ? `${CALCOM_BASE_URL}/${CALCOM_USERNAME}/${CALCOM_EVENT_SLUG}` : "Missing"],
            ["Interview event", cal ? `${cal.interviewSlug}${cal.interviewSlug === cal.eventSlug ? " (shared with client meetings)" : ""}` : "Missing"],
            ["Webhook secret", setOrMissing(CALCOM_WEBHOOK_SECRET)],
            ["API (sync, cancel, book interviews)", cal?.api ? "Set" : "Not set (optional)"],
            ["Reminders for meetings added here", CRON_SECRET ? "Daily job set (CRON_SECRET)" : "Off: set CRON_SECRET"],
          ]}
        >
          <CopyLinkField
            link={webhookUrl}
            label="Webhook URL"
            hint="In Cal.com: Settings › Developer › Webhooks. Turn on Booking created, Booking rescheduled and Booking cancelled, and use the same secret as CALCOM_WEBHOOK_SECRET."
          />
          {cal ? null : (
            <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-6 text-ink-600">
              <li>Connect Google Calendar in Cal.com, and make an event type with the slug in CALCOM_EVENT_SLUG (client-meeting by default).</li>
              <li>Add CALCOM_BASE_URL, CALCOM_USERNAME and CALCOM_WEBHOOK_SECRET to the server’s environment, then restart.</li>
              <li>Add the webhook above. Set reminders (24 hours and 1 hour before) in Cal.com’s Workflows.</li>
            </ol>
          )}
        </IntegrationCard>
      </div>
      <Card className="mt-6 overflow-hidden">
        <EmailLogTable
          emails={emails.items}
          canRetry={can(actor, "integrations:edit")}
          serverPage={{ total: emails.total, offset: (emails.page - 1) * emails.pageSize }}
          filters={
            <div className="flex flex-wrap border-b border-line">
              <FilterTabs
                label="Filter emails by status"
                className="max-w-full min-w-0 border-b-0"
                tabs={[
                  { label: "All", href: href({ kind }), active: !status },
                  { label: "Sent", href: href({ status: "sent", kind }), active: status === "sent" },
                  { label: "Failed", href: href({ status: "failed", kind }), active: status === "failed" },
                ]}
              />
              <FilterTabs
                label="Filter emails by type"
                className="max-w-full min-w-0 border-b-0"
                tabs={[
                  { label: "Any type", href: href({ status }), active: !kind },
                  ...EMAIL_KINDS.map((value) => ({ label: emailKindLabels[value], href: href({ status, kind: value }), active: kind === value })),
                ]}
              />
            </div>
          }
          empty={<EmptyState title={status || kind ? "None here" : "No emails yet"} description="Emails the site sends are logged here, sent or failed." />}
          footer={<Pagination page={emails.page} pageSize={emails.pageSize} total={emails.total} hrefFor={(p) => href({ status, kind, page: p })} />}
        />
      </Card>
    </>
  );
}
