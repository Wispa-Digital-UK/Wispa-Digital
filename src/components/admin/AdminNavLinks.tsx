"use client";

import {
  Activity,
  BriefcaseBusiness,
  Cpu,
  FileStack,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  MessageSquareQuote,
  Settings,
  UserRoundSearch,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminIcon, AdminNavGroup } from "@/config/admin-nav";
import { cn } from "@/lib/utils";

const icons: Record<AdminIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  settings: Settings,
  pages: FileStack,
  services: Layers,
  work: FolderKanban,
  blog: FileText,
  team: UsersRound,
  testimonials: MessageSquareQuote,
  technologies: Cpu,
  careers: BriefcaseBusiness,
  applications: UserRoundSearch,
  enquiries: Inbox,
  media: ImageIcon,
  users: Users,
  activity: Activity,
};

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNavLinks({ groups, onNavigate }: { groups: AdminNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] font-medium tracking-wider text-ink-400 uppercase">{group.label}</p>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => {
              const Icon = icons[item.icon];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-200",
                      "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-400",
                      active ? "bg-white/10 text-white" : "text-ink-300 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className={cn("size-4", active ? "text-accent-400" : "text-ink-400")} aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
