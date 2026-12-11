import Link from "next/link";
import type { DetailHeaderProps } from "@/types/site";

const crumbLink = "text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent";

/** The top of a case study or service page: breadcrumb, title and lead over a soft glow. */
export function DetailHeader({ parent, title, titleId, meta, lead, children }: DetailHeaderProps) {
  return (
    <header className="relative isolate overflow-hidden pt-[clamp(150px,18vh,200px)] pb-[clamp(36px,4vw,56px)] before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(55%_70%_at_80%_20%,var(--glow),transparent_70%)] max-lg:pt-32.5">
      <div className="wrap max-w-[1120px]">
        <nav className="mb-8 flex animate-lift flex-wrap gap-2.5 text-[13.5px] leading-none font-medium text-muted" aria-label="Breadcrumb">
          <Link href="/" className={crumbLink}>
            Wispa
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={parent.href} className={crumbLink}>
            {parent.label}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="line-clamp-1 text-fg">
            {title}
          </span>
        </nav>
        {meta}
        <h1 id={titleId} className="type-display mt-6 max-w-[14em] animate-lift text-[clamp(40px,5vw,80px)] leading-[1.02] text-balance">
          {title}
        </h1>
        {lead ? <p className="type-lead mt-6 max-w-[36em] animate-lift">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}
