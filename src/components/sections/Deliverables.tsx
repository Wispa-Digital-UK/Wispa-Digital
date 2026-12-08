"use client";

import { useRef } from "react";
import { Eyebrow } from "@/components/site/Eyebrow";
import { deliverables } from "@/lib/content";
import { gsap, useGSAP, splitReveal, reducedMotion } from "@/lib/gsap";

type Kind = (typeof deliverables)[number]["icon"];

const KIND: Record<Kind, string> = { brand: "Identity", web: "Experience", commerce: "Commerce", campaign: "Campaigns", ai: "Intelligence", content: "Production" };

/* Scene animations run only while the section is on screen: it sets --play to running then. */
const PLAY = "[animation-play-state:var(--play)]";

/* Sizes are in em, where 1em is 1% of the stage's shorter side. */
const SCENE = "absolute inset-0 text-[min(0.98cqmin,0.74cqw)] text-accent";

const ARC = `opacity-0 animate-arc drop-shadow-[0_0_1.4em_rgb(92_227_223/0.6)] ${PLAY}`;

/** The Wispa signal. With `draw`, it builds itself from the dot outwards. */
function Sig({ className, draw = false }: { className?: string; draw?: boolean }) {
  const part = (delay: string) => (draw ? `${ARC} ${delay}` : undefined);
  return (
    <svg className={className} viewBox="0 0 40 30" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.4">
      <path className={part("[animation-delay:1.35s]")} d="M3 9.5a24 24 0 0 1 34 0" />
      <path className={part("[animation-delay:1.2s]")} d="M9.5 15.5a15 15 0 0 1 21 0" />
      <path className={part("[animation-delay:1.05s]")} d="M15.5 21.5a6.5 6.5 0 0 1 9 0" />
      <circle className={part("[animation-delay:0.9s]")} cx="20" cy="26.5" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

const SWATCHES = [
  "bg-[#5ce3df] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:1.6s]",
  "bg-[#19c3cc] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:1.75s]",
  "bg-[#0b2a3c] shadow-[inset_0_0_0_1px_rgb(156_220_226/0.35)] [animation-delay:1.9s]",
  "bg-[#edf4f6] shadow-[0_0_0_0.5em_rgb(255_255_255/0.04)] [animation-delay:2.05s]",
];

/** Brand: a mark constructed on its guides. */
function BrandScene() {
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
        <Sig className="w-full overflow-visible" draw />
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

/** Web: one layout reflowing from desktop to tablet to phone. */
function WebScene() {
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

const PRODUCT_TONES = ["bg-[#d6dedc]", "bg-[#c9d6c3]", "bg-[#e0d3c6]", "bg-[#bfd2d6]"];

/** Commerce: a carousel steps through products; each lands in the bag. */
function CommerceScene() {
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
function CampaignScene() {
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
            <Sig />
          </span>
        </div>
      ))}
    </div>
  );
}

const BUBBLE = `max-w-[72em] rounded-[3.4em] opacity-0 ${PLAY}`;

/** AI products: an assistant answering, with its sources. */
function ChatScene() {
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
          <Sig className="w-[60%]" />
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

const FEED_SHAPES = ["-m-[7em] size-[14em]", "-mx-[10em] -my-[6em] h-[12em] w-[20em]", "-mx-[5.5em] -my-[9em] h-[18em] w-[11em]"];

/** Content engines: raw material in, on-brand content out. */
function FeedScene() {
  return (
    <div data-scene className={SCENE}>
      <span className="absolute inset-x-0 top-1/2 h-px bg-[linear-gradient(90deg,transparent,rgb(92_227_223/0.4)_20%,rgb(92_227_223/0.4)_80%,transparent)]" />
      <span className="absolute top-1/2 left-1/2 z-2 grid size-[30em] -translate-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#0d4c5e,#04131f_75%)] shadow-[inset_0_0_0_1px_#5ce3df,0_0_6em_rgb(92_227_223/0.3)] before:absolute before:-inset-[5em] before:animate-turn before:rounded-full before:border before:border-dashed before:border-[rgb(92_227_223/0.4)]">
        <Sig className="w-[42%]" />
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

function Scene({ k }: { k: Kind }) {
  switch (k) {
    case "brand":
      return <BrandScene />;
    case "web":
      return <WebScene />;
    case "commerce":
      return <CommerceScene />;
    case "campaign":
      return <CampaignScene />;
    case "ai":
      return <ChatScene />;
    default:
      return <FeedScene />;
  }
}

/** Pinned on desktop: vertical scroll drives the rail sideways. Swipe rail on touch. */
export default function Deliverables() {
  const root = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      splitReveal(titleRef.current);
      /* Scenes only animate while the section is on screen */
      const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting));
      io.observe(el);
      if (reducedMotion()) return () => io.disconnect();
      const pin = pinRef.current!;
      const rail = railRef.current!;
      const cards = el.querySelectorAll<HTMLElement>("[data-card]");
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1001px)", () => {
        const dist = () => rail.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(rail).paddingLeft);
        const tween = gsap.to(rail, {
          x: () => -dist(), ease: "none",
          scrollTrigger: { trigger: pin, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        cards.forEach((c) => {
          const st = { trigger: c, containerAnimation: tween, start: "left 100%", end: "left 55%", scrub: true };
          gsap.fromTo(c, { y: 70, rotate: 2.5 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: st });
          gsap.fromTo(c.querySelector("[data-stage]"), { clipPath: "inset(18% 12% 18% 12% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", ease: "none", scrollTrigger: st });
          gsap.fromTo(c.querySelector("[data-scene]"), { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: st });
        });
        gsap.to(countRef.current, { scaleX: 1, ease: "none", scrollTrigger: { trigger: pin, start: "top top", end: () => `+=${dist()}`, scrub: true } });
      });
      /* Spotlight that follows the pointer across each card */
      const offs: Array<() => void> = [];
      cards.forEach((c) => {
        const inner = c.querySelector<HTMLElement>("[data-spotlight]")!;
        const move = (e: PointerEvent) => { const r = inner.getBoundingClientRect(); inner.style.setProperty("--mx", `${e.clientX - r.left}px`); inner.style.setProperty("--my", `${e.clientY - r.top}px`); };
        inner.addEventListener("pointermove", move);
        offs.push(() => inner.removeEventListener("pointermove", move));
      });
      return () => { io.disconnect(); mm.revert(); offs.forEach((f) => f()); };
    },
    { scope: root },
  );

  return (
    <section className="relative border-y border-line [--play:paused] data-live:[--play:running]" ref={root} aria-labelledby="dl-h">
      <div
        ref={pinRef}
        className="flex min-h-svh flex-col justify-center gap-[clamp(36px,5vh,64px)] overflow-hidden pt-[clamp(90px,10vh,120px)] pb-14 max-lg:min-h-0 max-lg:py-24"
      >
        <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] items-end gap-x-12 gap-y-4 max-lg:grid-cols-[minmax(0,1fr)]">
          <Eyebrow n="06" className="row-1">
            What we make
          </Eyebrow>
          <h2 ref={titleRef} className="type-h2 col-2 row-[1/span_2] max-lg:col-1 max-lg:row-auto" id="dl-h">
            From defining idea to every detail that ships.
          </h2>
          <div className="col-1 h-0.5 w-[140px] bg-line-2 max-lg:hidden" aria-hidden="true">
            <span ref={countRef} className="block h-full origin-left bg-accent [transform:scaleX(0)]" />
          </div>
        </div>
        <div
          ref={railRef}
          className="flex w-max gap-[18px] pr-(--gut) pl-[max(var(--gut),calc((100vw_-_var(--max))/2))] will-change-transform max-lg:w-auto max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:pb-3 max-lg:[scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden"
        >
          {deliverables.map((d, i) => (
            <article key={d.title} data-card className="w-[clamp(340px,33vw,500px)] flex-none max-lg:w-[min(84vw,400px)] max-lg:snap-start">
              <div
                data-spotlight
                className="relative isolate flex h-[clamp(520px,68vh,660px)] flex-col overflow-hidden rounded-panel bg-[linear-gradient(170deg,var(--surface-2),var(--surface)_55%)] p-3 theme-dark text-fg shadow-[inset_0_0_0_1px_var(--line)] transition-shadow duration-500 ease-[ease] [--mx:50%] [--my:0%] before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(380px_circle_at_var(--mx)_var(--my),rgb(92_227_223/0.14),transparent_65%)] before:opacity-0 before:transition-opacity before:duration-500 before:ease-[ease] hover:shadow-[inset_0_0_0_1px_var(--line-2)] hover:before:opacity-100 max-lg:h-[540px]"
              >
                <div
                  data-stage
                  className="relative min-h-0 flex-1 overflow-hidden rounded-[18px] bg-[#070f19] bg-[radial-gradient(70%_70%_at_50%_45%,rgb(25_195_204/0.16),transparent_70%),linear-gradient(rgb(92_227_223/0.045)_1px,transparent_1px),linear-gradient(90deg,rgb(92_227_223/0.045)_1px,transparent_1px)] [background-size:auto,28px_28px,28px_28px] shadow-[inset_0_0_0_1px_var(--line)] [container-type:size]"
                  aria-hidden="true"
                >
                  <Scene k={d.icon} />
                </div>
                <div className="px-3.5 pt-6 pb-3.5">
                  <div className="flex justify-between type-label tracking-[0.18em] text-muted">
                    <span className="text-accent">0{i + 1}</span>
                    <span>{KIND[d.icon]}</span>
                  </div>
                  <h3 className="mt-[18px] font-display text-[clamp(26px,2.2vw,36px)] leading-[1.02] font-bold tracking-[-0.04em]">{d.title}</h3>
                  <p className="mt-3 max-w-[26em] text-[15px] leading-normal text-fg-2">{d.text}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
