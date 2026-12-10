"use client";

import { Moon, Sun } from "lucide-react";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { cn } from "@/lib/utils";
import type { ThemeToggleProps } from "@/types/admin";

/** Switches the admin between light and dark. The icon shows the theme you'd switch to. */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const [theme, toggle] = useAdminTheme();
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-11 place-items-center rounded-full border border-line bg-card text-ink-600 shadow-soft transition-colors duration-150 hover:border-ink-200 hover:text-ink-950",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
        className,
      )}
    >
      {dark ? <Sun className="size-[18px]" strokeWidth={1.75} aria-hidden="true" /> : <Moon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />}
    </button>
  );
}
