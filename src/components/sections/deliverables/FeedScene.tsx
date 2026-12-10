import SignalMark from "./SignalMark";
import { PLAY, SCENE } from "./sceneClasses";

const FEED_SHAPES = ["-m-[7em] size-[14em]", "-mx-[10em] -my-[6em] h-[12em] w-[20em]", "-mx-[5.5em] -my-[9em] h-[18em] w-[11em]"];

/** Content engines: raw material in, on-brand content out. */
export default function FeedScene() {
  return (
    <div data-scene className={SCENE}>
      <span className="absolute inset-x-0 top-1/2 h-px bg-[linear-gradient(90deg,transparent,rgb(92_227_223/0.4)_20%,rgb(92_227_223/0.4)_80%,transparent)]" />
      <span className="absolute top-1/2 left-1/2 z-2 grid size-[30em] -translate-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#0d4c5e,#04131f_75%)] shadow-[inset_0_0_0_1px_#5ce3df,0_0_6em_rgb(92_227_223/0.3)] before:absolute before:-inset-[5em] before:animate-turn before:rounded-full before:border before:border-dashed before:border-[rgb(92_227_223/0.4)]">
        <SignalMark className="w-[42%]" />
      </span>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`absolute top-1/2 left-1/2 grid place-items-center rounded-[1.8em] animate-feed ${PLAY} ${FEED_SHAPES[i % 3]}`}
          style={{ animationDelay: `${-i * 1.1}s` }}
        >
          <i className="h-[14%] w-[40%] rounded-[1em] bg-current" />
        </span>
      ))}
    </div>
  );
}
