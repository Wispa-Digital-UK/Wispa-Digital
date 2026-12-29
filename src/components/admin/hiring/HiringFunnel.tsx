import type { HiringFunnelProps } from "@/types/hiring";

/** Where the people still going are: in interview, at offer, hired. */
export function HiringFunnel({ interviewing, atOffer, hired }: HiringFunnelProps) {
  const steps = [
    { label: "In interview", count: interviewing },
    { label: "At offer", count: atOffer },
    { label: "Hired", count: hired },
  ];
  const most = Math.max(...steps.map((step) => step.count), 1);
  return (
    <div>
      <h3 className="text-[13px] font-medium text-ink-800">From interview to hired</h3>
      <dl className="mt-2.5 grid gap-2">
        {steps.map((step) => (
          <div key={step.label} className="grid grid-cols-[88px_minmax(0,1fr)_32px] items-center gap-3 text-[13px]">
            <dt className="text-ink-600">{step.label}</dt>
            <dd className="order-last text-right font-semibold text-ink-950 tabular-nums">{step.count}</dd>
            <span className="h-3 rounded-r-[4px] bg-ink-950/[0.05]" title={`${step.label}: ${step.count}`} aria-hidden="true">
              <span className="block h-full rounded-r-[4px] bg-accent-600" style={{ width: `${(step.count / most) * 100}%` }} />
            </span>
          </div>
        ))}
      </dl>
    </div>
  );
}
