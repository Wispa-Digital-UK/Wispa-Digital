import type { SendResult } from "@/types/services";

/** The toast after sending a proposal or invoice: where it went, or what to do with the link. */
export function sentMessage({ emailed, to }: SendResult, what: string): string {
  if (emailed) return `${what} emailed to ${to}.`;
  if (!to) return `${what} marked as sent. There’s no email address for them, so copy the link and send it yourself.`;
  return `${what} marked as sent. Email isn’t set up yet, so copy the link and send it yourself.`;
}
