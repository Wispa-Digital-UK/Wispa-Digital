import { PLAY, SCENE } from "./sceneClasses";

const PRODUCT_TONES = ["bg-[#d6dedc]", "bg-[#c9d6c3]", "bg-[#e0d3c6]", "bg-[#bfd2d6]"];

/** Commerce: a carousel steps through products; each lands in the bag. */
export default function CommerceScene() {
  return (
    <div data-scene className={SCENE}>
      <div className="absolute top-[46%] left-1/2 w-[120em] -translate-1/2 overflow-hidden mask-[linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)]">
        <div className={`flex animate-carousel gap-[4em] pl-[40em] ${PLAY}`}>
          {[0, 1, 2, 3, 0, 1].map((tone, i) => (
            <div key={i} className="w-[36em] flex-none rounded-[3em] bg-[#0d1a28] p-[3em] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.2)]">
              <span className={`relative block h-[26em] rounded-[2em] ${PRODUCT_TONES[tone]}`}>
                <i className="absolute inset-x-[18%] top-[34%] h-[24%] rounded-[1.4em] bg-[#3a4a52]" />
                <i className="absolute inset-x-[18%] top-[55%] h-[16%] rounded-[1.4em] bg-[#4c5d66]" />
                <i className="absolute top-[44%] left-[10%] h-[34%] w-[12%] rounded-[1.4em] bg-[#3a4a52]" />
                <i className="absolute top-[44%] right-[10%] h-[34%] w-[12%] rounded-[1.4em] bg-[#3a4a52]" />
              </span>
              <b className="mt-[3em] block h-[2.4em] w-[70%] rounded-[1em] bg-[rgb(237_244_246/0.7)]" />
              <em className="mt-[1.8em] block h-[2.4em] w-[36%] rounded-[1em] bg-[#5ce3df]" />
            </div>
          ))}
        </div>
      </div>
      <span className={`absolute top-[40%] left-1/2 -m-[2em] size-[4em] rounded-full bg-[#5ce3df] opacity-0 shadow-[0_0_2em_#5ce3df] animate-drop ${PLAY}`} />
      <span
        className={`absolute right-[9em] bottom-[9em] grid size-[14em] place-items-center rounded-full bg-[#0d1a28] text-fg shadow-[inset_0_0_0_1px_rgb(156_220_226/0.3)] animate-bump ${PLAY}`}
      >
        <svg className="w-[6.5em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h14l-1.2 12H6.2z" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </svg>
        <span className="absolute -top-[1em] -right-[1em] size-[6em] overflow-hidden rounded-full bg-[#5ce3df] text-[#02171a]">
          <span className={`grid font-sans text-[3.4em] leading-none font-bold animate-count ${PLAY}`}>
            {[1, 2, 3, 1].map((n, i) => (
              <i key={i} className="grid h-[1.765em] place-items-center not-italic">
                {n}
              </i>
            ))}
          </span>
        </span>
      </span>
    </div>
  );
}
