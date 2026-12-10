import { PLAY, SCENE } from "./sceneClasses";

/** Web: one layout reflowing from desktop to tablet to phone. */
export default function WebScene() {
  return (
    <div data-scene className={SCENE}>
      <div
        className={`absolute top-1/2 left-1/2 w-[120em] -translate-1/2 overflow-hidden rounded-[3em] bg-[#0b1724] pb-[3em] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.22),0_3em_6em_-2em_rgb(0_0_0/0.6)] animate-reflow ${PLAY}`}
      >
        <div className="flex gap-[1.2em] border-b border-[rgb(156_220_226/0.12)] px-[3em] py-[2.4em]">
          {[0, 1, 2].map((i) => (
            <i key={i} className="size-[2em] rounded-full bg-[rgb(156_220_226/0.3)]" />
          ))}
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(22em,1fr))] gap-[2.4em] px-[3em] pt-[3em]">
          <b className="col-span-full h-[18em] rounded-[1.6em] bg-[linear-gradient(120deg,#5ce3df,#127e8c_70%)]" />
          <b className="h-[11em] rounded-[1.6em] bg-[rgb(92_227_223/0.32)]" />
          <b className="h-[11em] rounded-[1.6em] bg-[rgb(156_220_226/0.12)]" />
          <b className="h-[11em] rounded-[1.6em] bg-[rgb(156_220_226/0.12)]" />
        </div>
      </div>
    </div>
  );
}
