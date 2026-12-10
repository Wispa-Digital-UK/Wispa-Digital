import { Fragment } from "react";
import type { AccentProps } from "@/types/site";

/** Editable heading text: words wrapped in *asterisks* render in the accent colour (`<em>`). */
export function Accent({ text }: AccentProps) {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}
