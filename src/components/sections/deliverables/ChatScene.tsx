import SignalMark from "./SignalMark";
import { PLAY, SCENE } from "./sceneClasses";

const BUBBLE = `max-w-[72em] rounded-[3.4em] opacity-0 ${PLAY}`;

/** AI products: an assistant answering, with its sources. */
export default function ChatScene() {
  return (
    <div data-scene className={`${SCENE} grid content-center gap-[3em] px-[10em]`}>
      <div className={`${BUBBLE} grid w-[56em] gap-[1.8em] justify-self-end rounded-br-[0.8em] bg-[#5ce3df] px-[4em] py-[3.4em] animate-msg-user`}>
        <b className="block h-[2.4em] rounded-[1em] bg-[rgb(2_23_26/0.55)]" />
        <b className="block h-[2.4em] w-[60%] rounded-[1em] bg-[rgb(2_23_26/0.55)]" />
      </div>
      <div
        className={`${BUBBLE} flex gap-[1.4em] justify-self-start bg-[#0d1a28] px-[3.6em] py-[3em] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.2)] animate-msg-typing`}
      >
        {["", "[animation-delay:0.15s]", "[animation-delay:0.3s]"].map((delay) => (
          <i key={delay} className={`size-[2.2em] rounded-full bg-[#5ce3df] animate-typing ${PLAY} ${delay}`} />
        ))}
      </div>
      <div
        className={`${BUBBLE} relative -mt-[11em] grid w-[80em] gap-[1.8em] justify-self-start rounded-bl-[0.8em] bg-[#0d1a28] py-[3.4em] pr-[4em] pl-[13em] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.22)] animate-msg-bot`}
      >
        <span className="absolute top-[3.2em] left-[3.4em] grid size-[6.4em] place-items-center rounded-full bg-[rgb(92_227_223/0.14)]">
          <SignalMark className="w-[60%]" />
        </span>
        <b className="block h-[2.4em] rounded-[1em] bg-[rgb(237_244_246/0.6)]" />
        <b className="block h-[2.4em] w-[88%] rounded-[1em] bg-[rgb(237_244_246/0.6)]" />
        <b className="block h-[2.4em] w-[54%] rounded-[1em] bg-[rgb(237_244_246/0.6)]" />
        <span className="mt-[0.8em] flex gap-[1.4em]">
          <em className="h-[4em] w-[13em] rounded-[2em] shadow-[inset_0_0_0_1px_rgb(92_227_223/0.5)]" />
          <em className="h-[4em] w-[13em] rounded-[2em] shadow-[inset_0_0_0_1px_rgb(92_227_223/0.5)]" />
        </span>
      </div>
    </div>
  );
}
