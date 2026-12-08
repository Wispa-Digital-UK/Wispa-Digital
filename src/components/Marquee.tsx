"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP, reducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Star } from "./Icons";

interface MarqueeProps {
  items: string[];
  speed?: number;
  className?: string;
  render?: (s: string) => ReactNode;
}

/** Endless strip that speeds up and reverses with scroll velocity. */
export default function Marquee({ items, speed = 60, className, render }: MarqueeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const track = trackRef.current!;
    if (reducedMotion()) return;
    let x = 0, dir = 1, boost = 0, half = track.scrollWidth / 2;
    const measure = () => { half = track.scrollWidth / 2; };
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        const v = self.getVelocity();
        dir = v < 0 ? -1 : 1;
        boost = Math.min(Math.abs(v) / 240, 6);
      },
    });
    const tick = (_t: number, dt: number) => {
      boost *= 0.94;
      x -= (speed * (1 + boost) * dir * dt) / 1000;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      gsap.set(track, { x, skewX: -boost * dir * 1.2 });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); st.kill(); };
  });

  const set = (key: string) => (
    <div className="inline-flex items-center gap-[clamp(28px,3vw,56px)] pr-[clamp(28px,3vw,56px)] whitespace-nowrap" aria-hidden={key !== "a"}>
      {items.map((s, i) => (
        <span key={key + i} className="inline-flex items-center gap-[clamp(28px,3vw,56px)]">
          {render ? render(s) : s}
          <Star className="size-3.5 flex-none text-accent" />
        </span>
      ))}
    </div>
  );

  return (
    <div ref={ref} className={cn("flex overflow-hidden [mask:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]", className)}>
      <div ref={trackRef} className="flex flex-none items-center will-change-transform">
        {set("a")}
        {set("b")}
        {set("c")}
        {set("d")}
      </div>
    </div>
  );
}
