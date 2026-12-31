import { splitLinks } from "@/lib/text-links";
import type { LinkedTextProps } from "@/types/ui";

/** Text someone typed, with its web addresses as links that open in a new tab. */
export function LinkedText({ text }: LinkedTextProps) {
  return splitLinks(text).map((part, index) =>
    part.href ? (
      <a key={index} href={part.href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-800">
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}
