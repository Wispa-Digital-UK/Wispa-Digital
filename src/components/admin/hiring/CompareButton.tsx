import { Columns3 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { compareProblem } from "@/lib/hiring";
import { compareHref } from "@/lib/hiring-links";
import { buttonClasses } from "@/lib/ui-classes";
import type { CompareButtonProps } from "@/types/hiring";

/** Opens the people picked side by side. When they can't be compared it stays in place, off, and says why. */
export function CompareButton({ people }: CompareButtonProps) {
  const problem = compareProblem(people);
  if (problem) {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled aria-describedby="compare-problem">
          <Columns3 aria-hidden="true" /> Compare
        </Button>
        <span id="compare-problem" className="max-w-md text-xs text-ink-500">
          {problem}
        </span>
      </span>
    );
  }
  return (
    <Link href={compareHref(people.map((person) => person.id))} className={buttonClasses("secondary", "sm")}>
      <Columns3 aria-hidden="true" /> Compare
    </Link>
  );
}
