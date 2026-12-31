import { strengthAt } from "@/lib/cv-compare";
import { toTenth } from "@/lib/cv-score";
import { cleanWords, findPhrase } from "@/lib/cv-words";
import type { ScoringSetup } from "@/types/models/scoring";
import type { SkillCounts, SkillTerm } from "@/types/second-check";

/*
 * A second look at how close a CV is to a job, apart from its score: how often each skill comes up, where a skill few
 * others have counts for more. It is only a comparison of words. It gives no points and moves nobody.
 */

/** Every skill of the live jobs once. Jobs that name a skill alike share it, with the words of both. */
export function skillTerms(setups: Pick<ScoringSetup, "categories">[]): SkillTerm[] {
  const terms = new Map<string, Set<string>>();
  for (const skill of setups.flatMap((setup) => setup.categories.flatMap((category) => category.skills))) {
    const key = plain(skill.name);
    if (!key) continue;
    const words = terms.get(key) ?? new Set<string>();
    for (const word of skill.words.length ? skill.words : [skill.name]) words.add(plain(word));
    terms.set(key, words);
  }
  return [...terms].map(([key, words]) => ({ key, words: [...words].filter(Boolean).sort() })).sort((a, b) => (a.key < b.key ? -1 : 1));
}

const plain = (text: string) =>
  cleanWords(text.normalize("NFKC"))
    .map((item) => item.word)
    .join(" ");

/** How often each skill comes up, leaving out "no experience with X". Words that overlap count once. */
export function countSkills(text: string, terms: SkillTerm[]): SkillCounts {
  const source = text.normalize("NFKC");
  const words = cleanWords(source);
  const counts: SkillCounts = {};
  for (const term of terms) {
    const places = term.words
      .flatMap((word) => findPhrase(words, word))
      .filter(({ start, end }) => strengthAt(source, start, end) !== "denied")
      .sort((a, b) => a.start - b.start || b.end - a.end);
    let count = 0;
    let reached = 0;
    for (const place of places) {
      if (place.start < reached) continue;
      count += 1;
      reached = place.end;
    }
    if (count) counts[term.key] = count;
  }
  return counts;
}

/** What each skill weighs: the fewer texts have it, the more. */
export function skillWeights(texts: SkillCounts[]): Map<string, number> {
  const having = new Map<string, number>();
  for (const counts of texts) for (const key of Object.keys(counts)) having.set(key, (having.get(key) ?? 0) + 1);
  return new Map([...having].map(([key, number]) => [key, Math.log((1 + texts.length) / (1 + number)) + 1]));
}

/** How alike two texts are in their skills, from 0 to 100. */
export function matchOf(a: SkillCounts, b: SkillCounts, weights: Map<string, number>): number {
  const weigh = (counts: SkillCounts, key: string) => (counts[key] ?? 0) * (weights.get(key) ?? 0);
  const length = (counts: SkillCounts) => Math.sqrt(Object.keys(counts).reduce((sum, key) => sum + weigh(counts, key) ** 2, 0));
  const both = length(a) * length(b);
  if (!both) return 0;
  const shared = Object.keys(a).reduce((sum, key) => sum + weigh(a, key) * weigh(b, key), 0);
  return toTenth((100 * shared) / both);
}
