"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP, splitReveal, batchReveal } from "@/lib/gsap";
import { departmentsDetail } from "@/lib/content";
import { Arrow } from "@/components/Icons";
import { SectionHead } from "@/components/site/SectionHead";
import { cn } from "@/lib/utils";

/** About: the five departments as a compact row of links into the services page. */
export function DeptStrip({ n = "04" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return (
    <section className="relative section-y" ref={root} aria-labelledby="dstrip-h">
      <div className="wrap">
        <SectionHead n={n} label="What we do" titleId="dstrip-h" title={<>Five departments, <em>one plan.</em></>} />
        <div className="grid grid-cols-5 gap-3.5 max-lg:grid-cols-2 max-xs:grid-cols-1">
          {departmentsDetail.map((d) => (
            <Link
              key={d.key}
              href={`/services#${d.key}`}
              className="group relative flex min-h-[260px] flex-col gap-2.5 rounded-[22px] bg-surface px-6 py-6.5 shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] [transition:transform_0.7s_var(--ease-out-expo),box-shadow_0.4s] hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] hover:transform-[translateY(-6px)] max-lg:min-h-[200px]"
              data-reveal
            >
              <small className="text-xs leading-none font-semibold tracking-[0.1em] text-accent">{d.n}</small>
              <b className="mt-auto font-display text-[30px] leading-none font-bold tracking-[-0.04em]">{d.name}</b>
              <span className="text-[14.5px] leading-[1.45] text-fg-2">{d.line}</span>
              <i className="absolute top-5 right-5 grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-[13px]">
                <Arrow />
              </i>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* What each client relationship covers, from the case studies; Coventry MOT Centre has no case study yet. */
const CLIENTS = [
  ["Furniture Instore", "Commerce, campaigns and AI imagery", "/case-studies#furniture-instore"],
  ["Sofa Direct", "Brand and digital experience", "/case-studies#sofa-direct"],
  ["Interior Shop Fitters", "Website and social design", "/case-studies#interior-shop-fitters"],
  ["Coventry MOT Centre", "Client", null],
] as const;

const clientRow =
  "grid grid-cols-[minmax(0,1fr)_auto_44px] items-center gap-6 border-b border-line-2 py-[clamp(20px,2.4vw,32px)] max-lg:grid-cols-[minmax(0,1fr)_44px]";
const clientName = "font-display text-[clamp(34px,4.6vw,78px)] leading-none font-bold tracking-[-0.05em]";
const clientWork =
  "text-right text-[12.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase max-lg:col-1 max-lg:row-2 max-lg:text-left";

/** About: the clients, as large type with what we do for each. */
export function Clients({ n = "06" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return (
    <section className="relative section-y" ref={root} aria-labelledby="clients-h">
      <div className="wrap">
        <SectionHead n={n} label="Who we work with" titleId="clients-h" title={<>Brands we build <em>alongside.</em></>} />
        <ul className="border-t border-line-2">
          {CLIENTS.map(([name, what, href]) => (
            <li key={name} data-reveal>
              {href ? (
                <Link href={href} className={cn(clientRow, "group")}>
                  <b
                    className={cn(
                      clientName,
                      "[transition:color_0.4s,translate_0.7s_var(--ease-out-expo)] group-hover:translate-x-2.5 group-hover:text-accent",
                    )}
                  >
                    {name}
                  </b>
                  <span className={clientWork}>{what}</span>
                  <i className="grid size-11 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors duration-400 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3.5">
                    <Arrow />
                  </i>
                </Link>
              ) : (
                <div className={clientRow}>
                  <b className={cn(clientName, "text-fg-2")}>{name}</b>
                  <span className={clientWork}>{what}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
