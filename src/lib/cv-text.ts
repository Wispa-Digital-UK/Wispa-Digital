import { extractRawText } from "mammoth";
import { strFromU8, unzipSync } from "fflate";
import { extractText, getDocumentProxy } from "unpdf";
import type { CvText } from "@/types/screening";

/** Less text than this is a scan, a picture or an empty file. */
const MIN_CHARACTERS = 200;
/** More than this isn't a CV anyone would send; it goes to a person rather than being cut short. */
const MAX_CHARACTERS = 100_000;
const MAX_PAGES = 60;
/** A Word file is a zip. One that unpacks to more than this is refused unopened. */
const MAX_UNPACKED_BYTES = 50 * 1024 * 1024;

/** Nothing can be read from it, by anyone. */
const unreadable = (reason: string): CvText => ({ ok: false, reason, opens: false });
/** It isn’t read automatically, but a person can open it. */
const byHand = (reason: string): CvText => ({ ok: false, reason, opens: true });

/** Letters and digits only count towards having something to read. */
const weight = (text: string) => (text.match(/[\p{L}\p{N}]/gu) ?? []).length;

/** Text as it can be stored and sent: no control characters or broken pairs, and blank runs shortened. */
const tidy = (text: string) =>
  text
    .toWellFormed()
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The size a zip says it unpacks to, from its directory; null when that can't be read. */
export function unpackedSize(zip: Buffer): number | null {
  const end = zip.lastIndexOf("PK\u0005\u0006", undefined, "latin1");
  if (end < 0 || end + 20 > zip.length) return null;
  const entries = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  let total = 0;
  for (let i = 0; i < entries; i += 1) {
    if (at + 46 > zip.length || zip.readUInt32LE(at) !== 0x02014b50) return null;
    total += zip.readUInt32LE(at + 24);
    at += 46 + zip.readUInt16LE(at + 28) + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return total;
}

const PROFILE_LINK = /^https?:\/\/(?:\w+\.)?(?:linkedin|github)\.com\/\S+$/i;
const profileLinks = (links: string[]) => [...new Set(links.filter((link) => PROFILE_LINK.test(link)))];

async function pdfLinks(pdf: Awaited<ReturnType<typeof getDocumentProxy>>): Promise<string[]> {
  const pages = await Promise.all(Array.from({ length: pdf.numPages }, async (_, index) => (await pdf.getPage(index + 1)).getAnnotations()));
  return pages.flat().flatMap((note: { url?: string }) => (note.url ? [note.url] : []));
}

/** The addresses a Word file links to: they are kept beside its text. */
const wordLinks = (file: Buffer): string[] =>
  Object.values(unzipSync(file, { filter: ({ name }) => /^word\/_rels\/[^/]+\.rels$/.test(name) })).flatMap((part) =>
    [...strFromU8(part).matchAll(/Target="([^"]+)"/g)].map(([, link]) => link.replaceAll("&amp;", "&")),
  );

async function readPdf(file: Buffer): Promise<{ text: string; links: string[] } | CvText> {
  const pdf = await getDocumentProxy(new Uint8Array(file), { verbosity: 0 });
  try {
    if (pdf.numPages > MAX_PAGES) return byHand(`The PDF has ${pdf.numPages} pages, so it isn’t read automatically. Open it and check it by hand.`);
    const text = (await extractText(pdf, { mergePages: false })).text.join("\n\n");
    // A link that can't be read is no reason to turn the CV away.
    return { text, links: await pdfLinks(pdf).catch(() => []) };
  } finally {
    await pdf.cleanup();
  }
}

/**
 * A CV's text from its PDF or Word file. The type comes from the file itself, not its name. Anything that can't be
 * read in full says why, for a person to look at: a CV is never judged on a part of it.
 */
export async function readCv(file: Buffer): Promise<CvText> {
  if (file.length === 0) return unreadable("The CV file is empty. Ask the candidate to send it again.");
  try {
    let text: string;
    let links: string[] = [];
    if (file.subarray(0, 1024).includes("%PDF-")) {
      const read = await readPdf(file);
      if ("ok" in read) return read;
      ({ text, links } = read);
    } else if (file.subarray(0, 4).toString("latin1") === "PK\u0003\u0004") {
      const size = unpackedSize(file);
      if (size === null || size > MAX_UNPACKED_BYTES) return unreadable("The Word file is damaged or too large to open. Ask the candidate for a PDF.");
      text = (await extractRawText({ buffer: file })).value;
      links = wordLinks(file);
    } else if (file.readUInt32BE(0) === 0xd0cf11e0) {
      return byHand("This is an old .doc or a password-protected Word file, which can’t be read automatically. Open it by hand, or ask for a PDF.");
    } else {
      return byHand("The file isn’t a PDF or Word document. Open it by hand, or ask the candidate for a PDF.");
    }
    text = tidy(text);
    if (weight(text) < MIN_CHARACTERS) return unreadable("There is hardly any text in the file. It is probably a scan or a picture, so read it by hand.");
    if (text.length > MAX_CHARACTERS) return byHand("The CV is far longer than usual, so it isn’t read automatically. Check it by hand.");
    return { ok: true, text, links: profileLinks(links) };
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") return unreadable("The PDF is password-protected. Ask the candidate for an open copy.");
    return unreadable("The file is damaged and can’t be opened. Ask the candidate to send it again.");
  }
}
