import { Signal } from "@/components/icons";

const COLUMN = "01234567890".split("");

/**
 * Short first-visit intro: the signal draws in, a counter runs to 100, the curtain lifts.
 * Pure CSS, so it costs the main thread nothing while the page loads. The layout's inline script
 * hides it (html[data-intro=skip]) on repeat visits and for reduced motion.
 */
export default function Loader() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-500 grid animate-curtain place-items-center bg-[#04070c] text-[#edf4f6] [clip-path:inset(0)] in-data-[intro=skip]:hidden motion-reduce:hidden"
    >
      <div className="grid w-[min(240px,60vw)] animate-loader-out justify-items-center gap-6.5">
        <Signal className="w-18 overflow-visible text-[#5ce3df] [&_path]:origin-bottom [&_path]:animate-draw [&_path]:[stroke-dasharray:40] [&_path]:[transform-box:fill-box] [&_path:first-child]:[animation-delay:140ms] [&_path:nth-child(2)]:[animation-delay:70ms]" />
        <div className="h-px w-full bg-[rgb(156_220_226/0.18)]">
          <i className="block h-full origin-left animate-loader-bar bg-[#5ce3df]" />
        </div>
        <div className="flex w-full justify-between type-label tracking-[0.22em] text-[#7e8f9d]">
          <span>Wispa / Digital</span>
          {/* 000 to 100 as three rolling digit columns: transforms only, no text changes to lay out */}
          <span className="flex h-[1em] overflow-hidden text-[#edf4f6] tabular-nums">
            <span className="flex animate-roll-hundreds flex-col">
              <span>0</span>
              <span>1</span>
            </span>
            <span className="flex animate-roll-tens flex-col">
              {COLUMN.map((digit, i) => (
                <span key={i}>{digit}</span>
              ))}
            </span>
            <span className="flex animate-roll-ones flex-col">
              {COLUMN.map((digit, i) => (
                <span key={i}>{digit}</span>
              ))}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
