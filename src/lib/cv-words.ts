import type { CleanWord, TextMatch } from "@/types/scoring";

/** A word with the signs that belong to a skill's name: C++, C#, .NET. */
const WORD = /\.net\b|[\p{L}\p{N}]+[+#]*/giu;

/**
 * A text's words, all in small letters and without the marks between them. CVs and the words HR types go through
 * this alike, so "Node.js", "CI/CD" and "Scikit-learn" are found however they are written, and "Java" isn't found in
 * "JavaScript".
 */
export const cleanWords = (text: string): CleanWord[] =>
  [...text.matchAll(WORD)].map((match) => ({ word: match[0].toLowerCase(), start: match.index, end: match.index + match[0].length }));

/** Every place a word or phrase stands in a text, as whole words. */
export function findPhrase(text: CleanWord[], phrase: string): TextMatch[] {
  const sought = cleanWords(phrase.normalize("NFKC"));
  if (sought.length === 0) return [];
  const found: TextMatch[] = [];
  for (let at = 0; at + sought.length <= text.length; at += 1) {
    if (sought.every((item, index) => text[at + index].word === item.word)) found.push({ start: text[at].start, end: text[at + sought.length - 1].end });
  }
  return found;
}

/** The first of several phrases a text has, or null. */
export function findAny(text: CleanWord[], phrases: readonly string[]): TextMatch | null {
  for (const phrase of phrases) {
    const [match] = findPhrase(text, phrase);
    if (match) return match;
  }
  return null;
}
