"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { MoreMenu } from "@/components/admin/MoreMenu";
import { menuItemClass, sectionTabClass } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { MoreTabsProps } from "@/types/admin";

/** A section's less used pages, behind one tab. On one of them, the tab carries its name. */
export function MoreTabs({ tabs, current }: MoreTabsProps) {
  const active = tabs.find((tab) => tab.href === current);
  return (
    <MoreMenu
      label="More pages"
      buttonClassName={sectionTabClass(Boolean(active))}
      button={
        <>
          {active ? <span className="sr-only">More, now on </span> : null}
          {active?.label ?? "More"}
          <ChevronDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </>
      }
    >
      {tabs.map((tab) => {
        const Icon = adminIcons[tab.icon];
        return (
          <li role="none" key={tab.href}>
            <Link role="menuitem" href={tab.href} aria-current={tab === active ? "page" : undefined} className={cn(menuItemClass, tab === active && "bg-paper text-ink-950")}>
              <Icon strokeWidth={1.75} aria-hidden="true" /> {tab.label}
            </Link>
          </li>
        );
      })}
    </MoreMenu>
  );
}
