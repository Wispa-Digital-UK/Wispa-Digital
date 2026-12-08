import { ArrowRight, BriefcaseBusiness, FileText, FolderKanban, Image as ImageIcon, Inbox, Layers, UserRoundSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireAdmin } from "@/lib/session";
import { formatDateTime, truncate } from "@/lib/utils";
import { recentActivity } from "@/services/activity-log";
import { getDashboardCounts } from "@/services/dashboard";
import { listEnquiries } from "@/services/enquiries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const actor = await requireAdmin();
  const [counts, activity, enquiries, params] = await Promise.all([
    getDashboardCounts(actor),
    recentActivity(8),
    listEnquiries(actor, { page: 1, status: "new" }),
    searchParams,
  ]);

  const stats = [
    { label: "New enquiries", value: counts.newEnquiries, href: "/admin/enquiries?status=new", icon: Inbox, highlight: counts.newEnquiries > 0 },
    { label: "New applications", value: counts.newApplications, href: "/admin/applications?status=new", icon: UserRoundSearch, highlight: counts.newApplications > 0 },
    { label: "Live posts", value: counts.publishedPosts, href: "/admin/blog", icon: FileText, note: counts.scheduledPosts ? `${counts.scheduledPosts} scheduled` : `${counts.draftPosts} drafts` },
    { label: "Published case studies", value: counts.publishedCaseStudies, href: "/admin/work", icon: FolderKanban },
    { label: "Published services", value: counts.publishedServices, href: "/admin/services", icon: Layers },
    { label: "Open roles", value: counts.openJobs, href: "/admin/careers", icon: BriefcaseBusiness },
    { label: "Media files", value: counts.mediaFiles, href: "/admin/media", icon: ImageIcon },
  ];

  return (
    <>
      <AdminPageHeader
        title={`Welcome back, ${actor.name.split(" ")[0]}`}
        description="Here's what's happening across the site."
        actions={
          <>
            <LinkButton href="/admin/blog/new" variant="secondary">
              New post
            </LinkButton>
            <LinkButton href="/admin/work/new">New case study</LinkButton>
          </>
        }
      />

      {params.denied ? (
        <p className="mb-6 rounded-lg border border-warning-600/20 bg-warning-50 px-4 py-3 text-sm text-warning-600" role="alert">
          You don&apos;t have permission to open that page. Ask an owner if you need access.
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, href, icon: Icon, highlight, note }) => (
          <li key={label}>
            <Link
              href={href}
              className="group block rounded-card border border-ink-200 bg-white p-5 shadow-soft transition-shadow duration-200 hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-ink-500">{label}</span>
                <Icon className={highlight ? "size-4 text-accent-600" : "size-4 text-ink-400"} aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-950">{value}</p>
              {note ? <p className="mt-1 text-xs text-ink-500">{note}</p> : null}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="New enquiries"
            actions={
              <Link href="/admin/enquiries" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline">
                Inbox <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {enquiries.items.length === 0 ? (
            <EmptyState title="You're all caught up" description="New contact form messages will appear here." />
          ) : (
            <ul className="divide-y divide-ink-100">
              {enquiries.items.slice(0, 6).map((enquiry) => (
                <li key={enquiry.id}>
                  <Link href={`/admin/enquiries/${enquiry.id}`} className="block px-5 py-3.5 hover:bg-ink-50/60">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-medium text-ink-950">{enquiry.name}</span>
                      <span className="shrink-0 text-xs text-ink-500">{formatDateTime(enquiry.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-ink-600">
                      {enquiry.serviceLabel ? `${enquiry.serviceLabel} · ` : ""}
                      {truncate(enquiry.message, 110)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent activity"
            actions={
              <Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline">
                Full log <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {activity.length === 0 ? (
            <EmptyState title="No changes yet" description="Edits made in the admin are recorded here." />
          ) : (
            <ul className="divide-y divide-ink-100">
              {activity.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm text-ink-900">{entry.summary}</p>
                    <p className="mt-0.5 text-xs text-ink-500">{entry.actorEmail}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={entry.action} />
                    <span className="text-xs text-ink-500">{formatDateTime(entry.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
