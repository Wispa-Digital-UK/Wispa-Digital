import {
  AlertTriangle,
  AlarmClock,
  ArrowRight,
  BellRing,
  BriefcaseBusiness,
  Building2,
  CircleDollarSign,
  FileStack,
  FileText,
  FolderKanban,
  FolderPlus,
  History,
  Image as ImageIcon,
  Inbox,
  Layers,
  Paintbrush,
  ReceiptText,
  PenLine,
  SearchCheck,
  Target,
  Trophy,
  UploadCloud,
  UserPlus,
  UserRoundSearch,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ContentTile } from "@/components/admin/dashboard/ContentTile";
import { DashboardHero } from "@/components/admin/dashboard/DashboardHero";
import { EnquiryList } from "@/components/admin/dashboard/EnquiryList";
import { PipelineCard } from "@/components/admin/dashboard/PipelineCard";
import { QuickActionLink } from "@/components/admin/dashboard/QuickActionLink";
import { RecentApplicants } from "@/components/admin/dashboard/RecentApplicants";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { TrendChart } from "@/components/admin/dashboard/TrendChart";
import { tones } from "@/components/admin/dashboard/tones";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card, CardHeader } from "@/components/ui/card";
import { sum } from "@/lib/chart";
import { can } from "@/lib/permissions";
import { seoBand } from "@/lib/seo-score";
import { requireAdmin } from "@/lib/session";
import { initials, plural } from "@/lib/text";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { recentActivity } from "@/services/activity-log";
import { countApplicationsByStatus, listRecentApplications } from "@/services/careers";
import { countActiveClients } from "@/services/clients";
import { getDashboardCounts, getDashboardTrends, TREND_DAYS } from "@/services/dashboard";
import { listEnquiries } from "@/services/enquiries";
import { getRevenueStats } from "@/services/invoices";
import { getLeadStats } from "@/services/leads";
import { getSeoAudit } from "@/services/seo-audit";
import type { DashboardQuickAction, HeroAction, HeroChip, StatCardProps } from "@/types/admin";
import type { RevenueStats } from "@/types/services";

export const metadata: Metadata = { title: "Dashboard" };

const quickActions: DashboardQuickAction[] = [
  {
    label: "Add a lead",
    description: "Start tracking a new opportunity",
    href: "/admin/leads/new",
    icon: UserPlus,
    permission: "leads:create",
  },
  {
    label: "Review applicants",
    description: "Move people through hiring",
    href: "/admin/applications",
    icon: UserRoundSearch,
    permission: "careers:edit",
  },
  {
    label: "Customize pages",
    description: "Edit sections with a live preview",
    href: "/admin/pages",
    icon: FileStack,
    permission: "content:edit",
  },
  {
    label: "Write a post",
    description: "Draft, schedule or publish",
    href: "/admin/blog/new",
    icon: PenLine,
    permission: "content:create",
  },
  {
    label: "Post a job",
    description: "Open a new role on Careers",
    href: "/admin/careers/new",
    icon: BriefcaseBusiness,
    permission: "careers:create",
  },
  {
    label: "Check SEO",
    description: "Fix what holds pages back",
    href: "/admin/seo",
    icon: SearchCheck,
    permission: "seo:view",
  },
  {
    label: "Add a case study",
    description: "Show off recent work",
    href: "/admin/work/new",
    icon: FolderPlus,
    permission: "content:create",
  },
  {
    label: "Upload media",
    description: "Images for any field",
    href: "/admin/media",
    icon: UploadCloud,
    permission: "media:create",
  },
];

/** Stat cards rise in one after another. */
const STAT_DELAYS = ["[animation-delay:120ms]", "[animation-delay:170ms]", "[animation-delay:220ms]", "[animation-delay:270ms]"];

const thisWeek = (values: number[]) => sum(values.slice(-7));

/** Revenue this month, what is owed and what is late, for people who can see invoices. */
const moneyCards = (revenue: RevenueStats): StatCardProps[] => [
  {
    label: "Revenue this month",
    value: revenue.paidThisMonth,
    display: formatMoney(revenue.paidThisMonth),
    href: "/admin/analytics?tab=revenue",
    icon: CircleDollarSign,
    tone: "teal",
    note: "Payments received since the 1st",
  },
  {
    label: "Outstanding",
    value: revenue.outstanding,
    display: formatMoney(revenue.outstanding),
    href: "/admin/invoices",
    icon: ReceiptText,
    tone: "sun",
    note: revenue.draftCount ? `Sent and unpaid · ${revenue.draftCount} drafts not sent` : "Sent and unpaid",
  },
  {
    label: "Overdue invoices",
    value: revenue.overdueCount,
    href: "/admin/invoices?status=overdue",
    icon: AlarmClock,
    tone: "rose",
    attention: revenue.overdueCount > 0,
    note: revenue.overdueCount ? `${formatMoney(revenue.overdueValue)} past its due date` : "Nothing is late",
  },
];

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const actor = await requireAdmin();
  const canInbox = can(actor, "enquiries:view");
  const canCareers = can(actor, "careers:view");
  const canContent = can(actor, "content:view");
  const canSeo = can(actor, "seo:view");
  const canActivity = can(actor, "activity:view");
  const canLeads = can(actor, "leads:view");
  const canClients = can(actor, "clients:view");
  const canInvoices = can(actor, "invoices:view");

  const [counts, trends, activity, enquiries, applicants, pipeline, audit, sales, activeClients, revenue, params] = await Promise.all([
    getDashboardCounts(actor),
    getDashboardTrends(actor),
    canActivity ? recentActivity(10) : [],
    canInbox ? listEnquiries(actor, { page: 1 }) : null,
    canCareers ? listRecentApplications(actor, 5) : null,
    canCareers ? countApplicationsByStatus(actor) : null,
    canSeo ? getSeoAudit(actor) : null,
    canLeads ? getLeadStats(actor) : null,
    canClients ? countActiveClients(actor) : null,
    canInvoices ? getRevenueStats(actor) : null,
    searchParams,
  ]);

  // What is waiting for this role, for the hero.
  const waiting = [
    sales?.followUpsDue ? plural(sales.followUpsDue, "follow-up", "follow-ups") + " due" : null,
    sales?.fresh ? plural(sales.fresh, "new lead") : null,
    canInbox && counts.newEnquiries ? plural(counts.newEnquiries, "new enquiry", "new enquiries") : null,
    canCareers && counts.newApplications ? plural(counts.newApplications, "new application", "new applications") : null,
  ].filter(Boolean);
  const summary = waiting.length
    ? `You have ${waiting.join(" and ")} waiting.`
    : canContent
      ? "Nothing waiting. A good moment to publish something new."
      : "Nothing waiting. Everything is up to date.";

  const chips: HeroChip[] = [
    ...(sales ? [{ label: `${formatMoney(sales.pipelineValue)} in the pipeline`, icon: Target }] : []),
    ...(canCareers
      ? [
          {
            label: plural(counts.newApplications, "new application", "new applications"),
            icon: UserRoundSearch,
          },
        ]
      : []),
    ...(canInbox
      ? [
          {
            label: plural(counts.newEnquiries, "enquiry", "enquiries"),
            icon: Inbox,
          },
        ]
      : []),
    ...(canContent ? [{ label: `${counts.publishedPosts} posts live`, icon: FileText }] : []),
    ...(canSeo && audit ? [{ label: `SEO ${audit.score}/100`, icon: SearchCheck }] : []),
  ].slice(0, 3);

  const heroActions: HeroAction[] = [
    ...(sales ? [{ label: "Open pipeline", href: "/admin/leads", icon: Target }] : []),
    ...(canContent ? [{ label: "Customize pages", href: "/admin/pages", icon: Paintbrush }] : []),
    ...(canCareers
      ? [
          {
            label: "Review applicants",
            href: "/admin/applications",
            icon: UserRoundSearch,
          },
        ]
      : []),
    ...(canInbox ? [{ label: "Open inbox", href: "/admin/enquiries" }] : []),
  ].slice(0, 2);

  const stats: StatCardProps[] = [];
  if (sales) {
    stats.push(
      {
        label: "Open leads",
        value: sales.open,
        href: "/admin/leads",
        icon: Target,
        tone: "teal",
        attention: sales.fresh > 0,
        note: `${formatMoney(sales.pipelineValue)} pipeline · ${sales.mine} yours`,
      },
      {
        label: "Won this month",
        value: sales.wonThisMonth,
        href: "/admin/leads?stage=won",
        icon: Trophy,
        tone: "sun",
        note: `${formatMoney(sales.wonValue)} signed`,
      },
    );
  }
  if (activeClients !== null) {
    stats.push({
      label: "Active clients",
      value: activeClients,
      href: "/admin/clients?status=active",
      icon: Building2,
      tone: "violet",
      note: "Clients with work in progress",
    });
  }
  if (sales) {
    stats.push({
      label: "Follow-ups due",
      value: sales.followUpsDue,
      href: "/admin/leads?view=list",
      icon: BellRing,
      tone: "rose",
      attention: sales.followUpsDue > 0,
      note: "Open leads due today or overdue",
    });
  }
  if (canInbox) {
    stats.push({
      label: "New enquiries",
      value: counts.newEnquiries,
      href: "/admin/enquiries?status=new",
      icon: Inbox,
      tone: "teal",
      trend: trends.enquiries,
      attention: counts.newEnquiries > 0,
      note: `${thisWeek(trends.enquiries)} received in the last 7 days`,
    });
  }
  if (canCareers && pipeline) {
    stats.push({
      label: "Total applications",
      value: pipeline.all,
      href: "/admin/applications",
      icon: UserRoundSearch,
      tone: "sun",
      trend: trends.applications,
      attention: counts.newApplications > 0,
      note: `${counts.newApplications} new · ${thisWeek(trends.applications)} in the last 7 days`,
    });
  }
  if (canContent) {
    stats.push({
      label: "Live posts",
      value: counts.publishedPosts,
      href: "/admin/blog",
      icon: FileText,
      tone: "violet",
      trend: trends.posts,
      note: counts.scheduledPosts ? `${counts.scheduledPosts} scheduled` : `${counts.draftPosts} drafts`,
    });
  }
  if (canSeo && audit) {
    const band = seoBand(audit.score);
    stats.push({
      label: "SEO health",
      value: audit.score,
      suffix: "/100",
      href: "/admin/seo",
      icon: SearchCheck,
      tone: "rose",
      attention: audit.counts.critical > 0,
      note: `${band.label} · ${plural(audit.counts.critical + audit.counts.warning, "thing", "things")} to improve`,
      footer: (
        <span className="block h-2 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
          <span className="block h-full rounded-full bg-chart-4" style={{ width: `${audit.score}%` }} />
        </span>
      ),
    });
  }
  if (stats.length < 4 && canActivity) {
    stats.push({
      label: `Edits, last ${TREND_DAYS} days`,
      value: sum(trends.edits),
      href: "/admin/activity",
      icon: History,
      tone: "rose",
      trend: trends.edits,
      note: `${trends.edits.at(-1) ?? 0} today`,
    });
  }
  if (stats.length < 4 && canCareers && pipeline) {
    stats.push(
      {
        label: "Open roles",
        value: counts.openJobs,
        href: "/admin/careers",
        icon: BriefcaseBusiness,
        tone: "violet",
        note: "Taking applications on Careers",
      },
      {
        label: "In interviews",
        value: pipeline.interviewing,
        href: "/admin/applications?status=interviewing",
        icon: UserRoundSearch,
        tone: "teal",
        note: `${pipeline.shortlisted} shortlisted · ${pipeline.selected} selected`,
      },
    );
  }
  if (stats.length < 4 && canContent) {
    stats.push({
      label: "Live case studies",
      value: counts.publishedCaseStudies,
      href: "/admin/work",
      icon: FolderKanban,
      tone: "teal",
      note: `${counts.publishedServices} services live`,
    });
  }

  const library = [
    {
      label: "Services",
      value: counts.publishedServices,
      href: "/admin/services",
      icon: Layers,
      tone: "teal" as const,
    },
    {
      label: "Case studies",
      value: counts.publishedCaseStudies,
      href: "/admin/work",
      icon: FolderKanban,
      tone: "sun" as const,
    },
    {
      label: "Open roles",
      value: counts.openJobs,
      href: "/admin/careers",
      icon: BriefcaseBusiness,
      tone: "violet" as const,
    },
    {
      label: "Media files",
      value: counts.mediaFiles,
      href: "/admin/media",
      icon: ImageIcon,
      tone: "rose" as const,
    },
  ];

  const series = [
    ...(canInbox
      ? [
          {
            label: "Enquiries",
            color: tones.teal.color,
            values: trends.enquiries,
          },
        ]
      : []),
    ...(canCareers
      ? [
          {
            label: "Applications",
            color: tones.sun.color,
            values: trends.applications,
          },
        ]
      : []),
  ];
  const actions = quickActions.filter((action) => can(actor, action.permission)).slice(0, 5);

  return (
    <>
      {params.denied ? (
        <p
          className="mb-6 flex items-start gap-2.5 rounded-card bg-warning-50 px-4 py-3 text-sm text-warning-700 ring-1 ring-warning-600/20 ring-inset"
          role="alert"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-600" aria-hidden="true" />
          You don&apos;t have permission to open that page. Ask an admin if you need access.
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="motion-safe:animate-rise">
          <DashboardHero name={actor.name.split(" ")[0]} summary={summary} chips={chips} actions={heroActions} />
        </div>
        <section
          aria-labelledby="activity-trend"
          className="flex flex-col rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset motion-safe:animate-rise motion-safe:[animation-delay:60ms] sm:p-7"
        >
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="activity-trend" className="text-lg">
              {series.length ? "Inbox activity" : "Content activity"}
            </h2>
            <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-medium text-ink-600 ring-1 ring-line ring-inset">
              Last {TREND_DAYS} days
            </span>
          </div>
          <TrendChart
            days={trends.days}
            series={
              series.length
                ? series
                : [
                    {
                      label: "Admin edits",
                      color: tones.teal.color,
                      values: trends.edits,
                    },
                    {
                      label: "Posts published",
                      color: tones.sun.color,
                      values: trends.posts,
                    },
                  ]
            }
          />
        </section>
      </div>

      <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.slice(0, 4).map((stat, i) => (
          <li key={stat.href} className={`motion-safe:animate-rise ${STAT_DELAYS[i]}`}>
            <StatCard {...stat} />
          </li>
        ))}
      </ul>

      {revenue ? (
        <ul className="mt-5 grid gap-5 sm:grid-cols-3">
          {moneyCards(revenue).map((stat) => (
            <li key={stat.label} className="motion-safe:animate-rise motion-safe:[animation-delay:290ms]">
              <StatCard {...stat} />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8 motion-safe:animate-rise motion-safe:[animation-delay:300ms]">
          {applicants ? <RecentApplicants applications={applicants} /> : null}
          {enquiries ? <EnquiryList enquiries={enquiries.items.slice(0, 5)} /> : null}

          {canActivity ? (
            <Card className="overflow-hidden">
              <CardHeader
                title="Recent activity"
                description="Changes made in the admin."
                actions={
                  <Link
                    href="/admin/activity"
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-accent-700 transition-colors duration-150 hover:bg-accent-50"
                  >
                    Full log <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              {activity.length === 0 ? (
                <EmptyState title="No changes yet" description="Edits made in the admin are recorded here." />
              ) : (
                <ol className="relative px-5 py-2">
                  {activity.map((entry, i) => (
                    <li key={entry.id} className="relative flex items-start gap-3 py-3">
                      {i < activity.length - 1 ? <span className="absolute top-12 bottom-0 left-[17px] w-px bg-line" aria-hidden="true" /> : null}
                      <span
                        className="relative grid size-9 shrink-0 place-items-center rounded-full bg-accent-50 text-[11px] font-semibold text-accent-700 ring-4 ring-card"
                        aria-hidden="true"
                      >
                        {initials(entry.actorEmail) || "?"}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-sm text-ink-900">{entry.summary}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-500">
                          {entry.actorEmail} · <span className="tabular-nums">{formatDateTime(entry.createdAt)}</span>
                        </p>
                      </div>
                      <StatusBadge status={entry.action} />
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          ) : null}
        </div>

        <div className="space-y-8 motion-safe:animate-rise motion-safe:[animation-delay:360ms]">
          {pipeline ? <PipelineCard counts={pipeline} /> : null}

          {actions.length ? (
            <section aria-labelledby="quick-actions">
              <h2 id="quick-actions" className="mb-3 text-lg">
                Quick actions
              </h2>
              <ul className="space-y-2.5">
                {actions.map((action, i) => (
                  <li key={action.href}>
                    <QuickActionLink label={action.label} description={action.description} href={action.href} icon={action.icon} featured={i === 0} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {canContent ? (
            <section aria-labelledby="site-content">
              <h2 id="site-content" className="mb-3 text-lg">
                Live on the site
              </h2>
              <ul className="grid grid-cols-2 gap-3">
                {library.map((tile) => (
                  <li key={tile.href}>
                    <ContentTile {...tile} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
