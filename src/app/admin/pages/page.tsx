import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Card } from "@/components/ui/Card";
import { pages } from "@/config/pages";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { listPageSummaries } from "@/services/page-content";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesAdminPage() {
  const actor = await requireAdmin();
  const summaries = await listPageSummaries(actor);

  return (
    <>
      <AdminPageHeader
        title="Pages"
        description="Headings, intros, calls to action and other copy for each page. Lists like services and case studies have their own sections."
      />
      <Card>
        <ul className="divide-y divide-ink-100">
          {summaries.map((summary) => {
            const page = pages[summary.key];
            return (
              <li key={summary.key}>
                <Link href={`/admin/pages/${summary.key}`} className="flex items-center gap-4 px-5 py-4 hover:bg-ink-50/60">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink-950">
                      {page.title} <span className="ml-1 font-mono text-xs font-normal text-ink-500">{page.path}</span>
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-500">{page.description}</p>
                  </div>
                  <p className="hidden shrink-0 text-right text-xs text-ink-500 sm:block">
                    {summary.updatedAt ? (
                      <>
                        Edited {formatDateTime(summary.updatedAt)}
                        {summary.updatedByName ? <><br />by {summary.updatedByName}</> : null}
                      </>
                    ) : (
                      "Default copy"
                    )}
                  </p>
                  <ChevronRight className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
