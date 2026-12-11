import type { CaseStudyMetricsProps } from "@/types/site";

/** The headline numbers of a case study, e.g. "+38% conversion". */
export function CaseStudyMetrics({ metrics }: CaseStudyMetricsProps) {
  return (
    <div className="wrap max-w-[1120px] pt-[clamp(28px,3.5vw,48px)]">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] overflow-hidden rounded-panel border border-line bg-canvas-2">
        {metrics.map((metric) => (
          <div key={`${metric.value}-${metric.label}`} className="flex flex-col-reverse gap-2 border-line p-[clamp(20px,2.4vw,32px)] not-last:border-r max-sm:not-last:border-r-0 max-sm:not-last:border-b">
            <dt className="text-sm text-muted">{metric.label}</dt>
            <dd className="font-display text-[clamp(32px,3.4vw,52px)] leading-none font-bold tracking-[-0.04em] text-accent">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
