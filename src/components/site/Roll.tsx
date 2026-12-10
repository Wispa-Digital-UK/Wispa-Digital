import type { RollProps } from "@/types/site";

/**
 * A label whose letters roll up, one after another, while its link or button is hovered.
 * Screen readers get the plain text. Set `--roll` on an ancestor to colour the incoming letters.
 */
export function Roll({ text }: RollProps) {
  return (
    <span className="inline-flex">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="-my-[0.125em] inline-flex h-[1.25em] overflow-hidden leading-[1.25em]">
        {Array.from(text).map((char, i) => (
          <span
            key={i}
            data-char={char}
            style={{ transitionDelay: `${i * 11}ms` }}
            className="relative inline-block whitespace-pre transition-transform duration-[620ms] ease-out-expo after:absolute after:top-full after:left-0 after:text-[var(--roll,currentColor)] after:content-[attr(data-char)] in-[a:focus-visible]:-translate-y-full in-[a:hover]:-translate-y-full in-[button:focus-visible]:-translate-y-full in-[button:hover]:-translate-y-full"
          >
            {char}
          </span>
        ))}
      </span>
    </span>
  );
}
