import { extractRawText } from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import type { CvText } from "@/types/screening";

/** Less text than this is a scan, a picture or an empty file. */
const MIN_CHARACTERS = 200;
/** More than this isn't a CV anyone would send; it goes to a person rather than being cut short. */
const MAX_CHARACTERS = 100_000;
const MAX_PAGES = 60;
/** A Word file is a zip. One that unpacks to more than this is refused unopened. */
const MAX_UNPACKED_BYTES = 50 * 1024 * 1024;

const unreadable = (reason: string): CvText => ({ ok: false, reason });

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

async function pdfText(file: Buffer): Promise<string | CvText> {
  const pdf = await getDocumentProxy(new Uint8Array(file), { verbosity: 0 });
  try {
    if (pdf.numPages > MAX_PAGES) return unreadable(`The PDF has ${pdf.numPages} pages, so it isn’t read automatically. Open it and check it by hand.`);
    return (await extractText(pdf, { mergePages: false })).text.join("\n\n");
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
    if (file.subarray(0, 1024).includes("%PDF-")) {
      const read = await pdfText(file);
      if (typeof read !== "string") return read;
      text = read;
    } else if (file.subarray(0, 4).toString("latin1") === "PK\u0003\u0004") {
      const size = unpackedSize(file);
      if (size === null || size > MAX_UNPACKED_BYTES) return unreadable("The Word file is damaged or too large to open. Ask the candidate for a PDF.");
      text = (await extractRawText({ buffer: file })).value;
    } else if (file.readUInt32BE(0) === 0xd0cf11e0) {
      return unreadable("This is an old .doc or a password-protected Word file, which can’t be read automatically. Open it by hand, or ask for a PDF.");
    } else {
      return unreadable("The file isn’t a PDF or Word document. Open it by hand, or ask the candidate for a PDF.");
    }
    text = tidy(text);
    if (weight(text) < MIN_CHARACTERS) return unreadable("There is hardly any text in the file. It is probably a scan or a picture, so read it by hand.");
    if (text.length > MAX_CHARACTERS) return unreadable("The CV is far longer than usual, so it isn’t read automatically. Check it by hand.");
    return { ok: true, text };
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") return unreadable("The PDF is password-protected. Ask the candidate for an open copy.");
    return unreadable("The file is damaged and can’t be opened. Ask the candidate to send it again.");
  }
}
