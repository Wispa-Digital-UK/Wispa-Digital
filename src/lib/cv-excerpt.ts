const BULLET_LINE = /\n(?=\s*[•▪●◦‣∙·*–-]\s)/;
/** After a full stop, unless it is a number's ("1. Chatbot") or the next word goes on in small letters. */
const SENTENCE = /(?<=[\p{L}\p{N})"”%][.!?])(?<!(?:^|\s)\d{1,2}\.)\s+(?=[\p{Lu}\p{N}"“(•])/u;

/** A text's bullets and sentences, each on one line: a PDF breaks lines in the middle of them. */
export const sentencesOf = (text: string): string[] =>
  text
    .split(BULLET_LINE)
    .flatMap((part) => part.replace(/\s+/g, " ").trim().split(SENTENCE))
    .filter(Boolean);

/** As many whole pieces as fit. A first one that is too long by itself ends at a word, with "…". */
export function fitting(items: string[], limit: number, between: string): string {
  const [first = "", ...rest] = items;
  if (first.length > limit) return `${first.slice(0, first.lastIndexOf(" ", limit - 1) > 0 ? first.lastIndexOf(" ", limit - 1) : limit - 1)}…`;
  let out = first;
  for (const item of rest) {
    if (out.length + between.length + item.length > limit) break;
    out += between + item;
  }
  return out;
}
