import type { SignalMarkProps } from "@/types/sections";
import { PLAY } from "./sceneClasses";

const ARC = `opacity-0 animate-arc drop-shadow-[0_0_1.4em_rgb(92_227_223/0.6)] ${PLAY}`;

/** The Wispa signal. With `draw`, it builds itself from the dot outwards. */
export default function SignalMark({ className, draw = false }: SignalMarkProps) {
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
