import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Eyebrow";

interface SectionHeadProps {
  n: ReactNode;
  label: string;
  title: ReactNode;
  titleId?: string;
  /** Right-hand column: usually a lead paragraph, sometimes controls. */
  children?: ReactNode;
  className?: string;
}

/** The numbered label, heading and lead that open most sections. */
export function SectionHead({ n, label, title, titleId, children, className }: SectionHeadProps) {
  return (
    <div className={cn("mb-[clamp(56px,6vw,96px)] grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-end gap-x-18 gap-y-7 max-md:grid-cols-1", className)}>
      <Eyebrow n={n} className="col-span-full" data-reveal>
        {label}
      </Eyebrow>
      <h2 className="type-h2" id={titleId}>
        {title}
      </h2>
      {children}
    </div>
  );
}
