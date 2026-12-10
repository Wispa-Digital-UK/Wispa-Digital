import type { CaseFactProps } from "@/types/sections";

/** One row of a case study's facts list: a term and its values. */
export default function CaseFact({ term, values }: CaseFactProps) {
  return (
    <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-4 border-b border-line-2 py-3.5 max-xs:grid-cols-1 max-xs:gap-1.5">
      <dt className="text-[11.5px] leading-[1.6] font-semibold tracking-[0.16em] text-muted uppercase">{term}</dt>
      <dd className="text-[15px] text-fg">{values.join(" · ")}</dd>
    </div>
  );
}
