import { strFromU8, unzipSync } from "fflate";

const plain = (xml: string) =>
  [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map((match) => match[1])
    .join("")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const columnIndex = (letters: string) => Array.from(letters).reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;

/**
 * The first sheet of an Excel file as rows of text, for reading the candidate list back. Reads the files this app writes, and
 * the same ones after someone saved them in Excel.
 */
export function readFirstSheet(file: Uint8Array): string[][] {
  const parts = unzipSync(file);
  const text = (name: string) => (parts[name] ? strFromU8(parts[name]) : "");
  const shared = [...text("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => plain(match[1]));
  return [...text("xl/worksheets/sheet1.xml").matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((row) => {
    const cells: string[] = [];
    for (const [, attributes, inside] of row[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = columnIndex(/r="([A-Z]+)/.exec(attributes)?.[1] ?? "A");
      const value = /<v>([\s\S]*?)<\/v>/.exec(inside ?? "")?.[1] ?? "";
      cells[at] = attributes.includes('t="s"') ? (shared[Number(value)] ?? "") : inside?.includes("<is>") ? plain(inside) : value;
    }
    return Array.from(cells, (cell) => cell ?? "");
  });
}
