import SignalMark from "./SignalMark";
import { PLAY, SCENE } from "./sceneClasses";

const FORMATS = [
  {
    key: "story",
    frame: "-mt-[30em] -ml-[17em] h-[60em] w-[34em] animate-fan-a",
    orb: "top-[10%] w-[70%]",
    headline: "bottom-[18%] left-[12%] w-[60%]",
    cta: "bottom-[10%] left-[12%] w-[36%]",
  },
  {
    key: "square",
    frame: "z-2 -mt-[23em] -ml-[23em] size-[46em] animate-fan-b",
    orb: "top-[10%] w-[70%]",
    headline: "bottom-[18%] left-[12%] w-[60%]",
    cta: "bottom-[10%] left-[12%] w-[36%]",
  },
  {
    key: "land",
    frame: "-mt-[19em] -ml-[32em] h-[38em] w-[64em] animate-fan-c",
    orb: "left-[8%] w-[34%]",
    headline: "bottom-[52%] left-1/2 w-[38%]",
    cta: "bottom-[38%] left-1/2 w-[22%]",
  },
];

/** Campaigns: one idea, fanned out across formats. */
export default function CampaignScene() {
  return (
    <div data-scene className={SCENE}>
      {FORMATS.map((f) => (
        <div
          key={f.key}
          className={`absolute top-1/2 left-1/2 grid place-items-center overflow-hidden rounded-[2.6em] bg-[linear-gradient(160deg,#0f2e3d,#081420)] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.24),0_3em_6em_-2em_rgb(0_0_0/0.7)] ${PLAY} ${f.frame}`}
        >
          <span
            className={`absolute aspect-square max-h-[70%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#a9f5f2,#19c3cc_45%,#0b4b5c_80%)] shadow-[0_0_6em_rgb(92_227_223/0.4)] ${f.orb}`}
          />
          <b className={`absolute h-[2.6em] rounded-[1em] bg-[rgb(237_244_246/0.85)] ${f.headline}`} />
          <em className={`absolute h-[2.6em] rounded-[1em] bg-[#5ce3df] ${f.cta}`} />
          <span className="absolute top-[7%] right-[9%] w-[7em] text-[#edf4f6]">
            <SignalMark />
          </span>
        </div>
      ))}
    </div>
  );
}
