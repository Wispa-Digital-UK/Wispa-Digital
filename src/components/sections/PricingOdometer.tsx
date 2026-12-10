import type { CSSProperties } from "react";
import type { PricingOdometerProps } from "@/types/sections";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Price that rolls digit by digit when it changes, like an odometer. */
export default function PricingOdometer({ value }: PricingOdometerProps) {
  const chars = Array.from(value).reverse();
  return (
    <span className="inline-flex items-start font-display text-[clamp(52px,4.8vw,80px)] leading-none font-bold tracking-[-0.05em] tabular-nums" aria-label={`£${value}`}>
      <span className="mt-[0.12em] mr-[0.08em] text-[0.45em] text-accent" aria-hidden="true">
        £
      </span>
      <span className="inline-flex" aria-hidden="true">
        {chars
          .map((c, i) =>
            /\d/.test(c) ? (
              <span key={`d${i}`} className="inline-block h-[1em] overflow-hidden" style={{ "--n": Number(c), "--k": i } as CSSProperties}>
                <span className="flex translate-y-[calc(var(--n)*-1em)] flex-col transition-transform delay-[calc(var(--k)*70ms)] duration-1200 ease-[cubic-bezier(0.7,0,0.15,1)]">
                  {DIGITS.map((d) => (
                    <i key={d} className="block h-[1em] text-center not-italic">
                      {d}
                    </i>
                  ))}
                </span>
              </span>
            ) : (
              <span key={`s${i}`} className="inline-block">
                {c}
              </span>
            ),
          )
          .reverse()}
      </span>
    </span>
  );
}
