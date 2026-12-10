import SignalMark from "./SignalMark";
import { PLAY, SCENE } from "./sceneClasses";

const SWATCHES = [
  "bg-[#5ce3df] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:1.6s]",
  "bg-[#19c3cc] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:1.75s]",
  "bg-[#0b2a3c] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.35)] [animation-delay:1.9s]",
  "bg-[#edf4f6] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:2.05s]",
];

/** Brand: a mark constructed on its guides. */
export default function BrandScene() {
  return (
    <div data-scene className={SCENE}>
      <svg
        className={`absolute top-[44%] left-1/2 w-[128em] -translate-1/2 animate-guide stroke-[rgb(92_227_223/0.35)] [stroke-dasharray:400] [stroke-width:0.6] ${PLAY}`}
        viewBox="0 0 200 140"
        fill="none"
      >
        <circle cx="100" cy="66" r="52" />
        <circle cx="100" cy="66" r="34" />
        <circle cx="100" cy="66" r="16" />
        <path d="M20 66h160M100 4v124M48 14l104 104M152 14 48 118" />
      </svg>
      <span className="absolute top-[41%] left-1/2 w-[30em] -translate-1/2">
        <SignalMark className="w-full overflow-visible" draw />
      </span>
      <span className="absolute bottom-[10em] left-1/2 flex -translate-x-1/2 gap-[2.4em]">
        {SWATCHES.map((swatch) => (
          <i key={swatch} className={`size-[9em] rounded-full opacity-0 animate-swatch ${PLAY} ${swatch}`} />
        ))}
      </span>
      <span
        className={`absolute top-[9em] right-[9em] font-display text-[14em] leading-none font-bold tracking-[-0.04em] text-fg opacity-0 animate-swatch ${PLAY} [animation-delay:2.2s]`}
      >
        Aa
      </span>
    </div>
  );
}
