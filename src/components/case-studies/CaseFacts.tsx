import { externalHref } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { CaseFactsProps } from "@/types/site";
import { CaseDepartmentTags } from "./CaseDepartmentTags";

const row = "grid grid-cols-[minmax(96px,0.36fr)_minmax(0,1fr)] items-baseline gap-4 border-b border-line-2 py-[clamp(14px,1.2vw,19px)]";
const term = "type-label text-muted";
const value = "text-[clamp(15.5px,1.05vw,18px)] leading-[1.45]";

/** The facts beside the hero film: the client, the case study's own facts, the live site and the departments. */
export function CaseFacts({ item, departments, className }: CaseFactsProps) {
  return (
    <dl className={cn("border-t border-line-2", className)}>
      <div className={row}>
        <dt className={term}>Client</dt>
        <dd className={value}>{item.clientName}</dd>
      </div>
      {item.facts.map((fact) => (
        <div key={fact.label} className={row}>
          <dt className={term}>{fact.label}</dt>
          <dd className={value}>{fact.value}</dd>
        </div>
      ))}
      {item.projectUrl ? (
        <div className={row}>
          <dt className={term}>Live site</dt>
          <dd className={value}>
            <a
              href={externalHref(item.projectUrl)}
              target="_blank"
              rel="noreferrer noopener"
              className="underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              {item.projectUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          </dd>
        </div>
      ) : null}
      {departments.length ? (
        <div className={cn(row, "items-center")}>
          <dt className={term}>Departments</dt>
          <dd>
            <CaseDepartmentTags departments={departments} />
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
