import { externalHref } from "@/lib/url";
import type { TextPart } from "@/types/ui";

/** Only http(s) and www. addresses, so typed text can never become another kind of link. */
const ADDRESS = /\b(?:https?:\/\/|www\.)[^\s<>"“”]+/gi;

const count = (text: string, char: string) => text.split(char).length - 1;

/** Leaves off what belongs to the sentence: a full stop, or a bracket that was opened before the address. */
function trimAddress(found: string): string {
  let address = found;
  for (;;) {
    const last = address.at(-1) ?? "";
    const loose = (last === ")" && count(address, ")") > count(address, "(")) || (last === "]" && count(address, "]") > count(address, "["));
    if (!loose && !/[.,!?:;'’…]/.test(last)) return address;
    address = address.slice(0, -1);
  }
}

function isAddress(address: string): boolean {
  if (!URL.canParse(externalHref(address))) return false;
  const { hostname } = new URL(externalHref(address));
  return hostname === "localhost" || /[^.]\.[^.]/.test(hostname.replace(/^www\./i, ""));
}

/** A message in pieces: plain text, and the web addresses in it with where they lead. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let from = 0;
  for (const match of text.matchAll(ADDRESS)) {
    const address = trimAddress(match[0]);
    if (!isAddress(address)) continue;
    if (match.index > from) parts.push({ text: text.slice(from, match.index) });
    parts.push({ text: address, href: externalHref(address) });
    from = match.index + address.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}
