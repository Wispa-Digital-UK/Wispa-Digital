import { alsoShows, broadWords, fillerWords, needsCapital, sameThing, weakWords } from "@/config/cv-words";
import type { CvTerm } from "@/types/screening";

/** A word, with the endings that are part of a skill's name: C++, C#, Node.js, .NET. */
const WORD = /\.net\b|[\p{L}\p{N}]+(?:\.(?:js|net)\b)?(?:['’]\p{L}+)?(?:\+\+|#)?/giu;
const ENDINGS = /(?:izations?|izing|izers?|ized|izes?|ations?|ating|ated|ates?|ments?|ships?|ants?|ings?|ers?|ors?|ed|es|(?<!s)s)$/;
const SHORTEST_STEM = 4;
const LONGEST_NAME = 4;

/** A word without its ending, so "designing", "designer" and "designs" are one. Short words stay as they are. */
export function stem(word: string): string {
  let out = word.toLowerCase().replace(/’/g, "'").replace(/'s$/, "");
  if (!/^\p{L}{5,}$/u.test(out)) return out;
  out = out.replace(/is(?=(?:e|ed|er|ers|es|ing|ation|ations)$)/, "iz");
  for (;;) {
    const shorter = out.replace(ENDINGS, "");
    if (shorter === out || shorter.length < SHORTEST_STEM) break;
    out = shorter;
  }
  return out.length > SHORTEST_STEM ? out.replace(/e$/, "") : out;
}

const stemsOf = (text: string) => [...text.matchAll(WORD)].map(([word]) => stem(word));
const nameOf = (text: string) => stemsOf(text).join(" ");
const stemSet = (words: readonly string[]) => new Set(words.map(stem));

const NAMES = new Map(sameThing.flatMap(([main, ...others]) => [main, ...others].map((name) => [nameOf(name), nameOf(main)] as const)));
const SHOWS = new Map(Object.entries(alsoShows).map(([name, shown]) => [nameOf(name), shown.map(nameOf)]));
const CAPITAL = new Set(needsCapital);
const FILLER = new Set(fillerWords);
const WEAK = stemSet(weakWords);
const BROAD = stemSet(broadWords);

/** A text's words in order, each under the one name used for everything that means the same. */
export function termsOf(text: string, isCv: boolean): CvTerm[] {
  const words = [...text.matchAll(WORD)].map((match) => ({ raw: match[0], stem: stem(match[0]), start: match.index, end: match.index + match[0].length }));
  const terms: CvTerm[] = [];
  for (let at = 0; at < words.length; ) {
    let length = Math.min(LONGEST_NAME, words.length - at);
    let name: string | undefined;
    for (; length > 0; length -= 1) {
      name = NAMES.get(
        words
          .slice(at, at + length)
          .map((word) => word.stem)
          .join(" "),
      );
      if (name) break;
    }
    const first = words[at];
    const size = Math.max(length, 1);
    const plainWord = isCv && size === 1 && CAPITAL.has(first.raw.toLowerCase()) && !/^\p{Lu}/u.test(first.raw);
    terms.push({ name: plainWord ? "" : (name ?? first.stem), raw: text.slice(first.start, words[at + size - 1].end), start: first.start, end: words[at + size - 1].end });
    at += size;
  }
  return terms;
}

/** Every name a term counts for. */
export const shownBy = (term: CvTerm): string[] => (term.name ? [term.name, ...(SHOWS.get(term.name) ?? [])] : []);

/** What to look for in a requirement, without the words around it. */
export function soughtIn(text: string): string[] {
  const all = termsOf(text, false);
  const telling = all.filter((term) => !FILLER.has(term.raw.toLowerCase()) && !/^\d+$/.test(term.raw));
  const named = telling.filter((term) => !WEAK.has(term.name));
  const chosen = named.some((term) => !BROAD.has(term.name)) ? named : telling;
  return [...new Set((chosen.length ? chosen : all).map((term) => term.name))];
}
