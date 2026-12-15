import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { HeaderStats } from "@/components/admin/HeaderStats";
import { cn } from "@/lib/utils";
import type { AdminPageHeaderProps } from "@/types/admin";

export function AdminPageHeader({ title, titleClassName, description, actions, back, stats }: AdminPageHeaderProps) {
  return (
    <header className="mb-8">
      {back ? (
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex min-w-0 items-center gap-1 text-[13px]">
            <li className="shrink-0">
              <Link
                href={back.href}
                className="-ml-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 font-medium text-ink-500 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                {back.label}
              </Link>
            </li>
            <li aria-hidden="true" className="text-ink-300">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="min-w-0 truncate text-ink-400">
              {title}
            </li>
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className={cn("text-2xl leading-tight tracking-[-0.02em] sm:text-[28px]", titleClassName)}>{title}</h1>
          {description ? <div className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">{description}</div> : null}
          {stats?.length ? <HeaderStats stats={stats} /> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
