import "server-only";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/text";
import type { EmailMessage } from "@/types/services";

/** True when Resend is set up, so the admin can say whether an email went or a link needs sharing. */
export function canSendEmail(): boolean {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  return Boolean(RESEND_API_KEY && EMAIL_FROM);
}

/**
 * Sends one email through Resend's API. Returns false (and logs) when email isn't set up or the
 * send fails, so callers can fall back to showing a link instead of failing the whole action.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY || !EMAIL_FROM) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error("[email] send failed", response.status, await response.text());
    return response.ok;
  } catch (error) {
    console.error("[email] send failed", error);
    return false;
  }
}

/** The invite email: who asked, the role, and the link to set a password. */
export function inviteEmail(to: string, name: string, invitedBy: string, roleLabel: string, link: string): EmailMessage {
  const text = [
    `Hi ${name},`,
    "",
    `${invitedBy} has invited you to the Wispa Digital admin as ${roleLabel}.`,
    `Set your password to get started: ${link}`,
    "",
    "The link works for 7 days. If you weren't expecting this, you can ignore it.",
  ].join("\n");
  const html = `<p>Hi ${escapeHtml(name)},</p>
<p>${escapeHtml(invitedBy)} has invited you to the Wispa Digital admin as <strong>${escapeHtml(roleLabel)}</strong>.</p>
<p><a href="${escapeHtml(link)}">Set your password</a> to get started.</p>
<p>The link works for 7 days. If you weren't expecting this, you can ignore it.</p>`;
  return { to, subject: "You're invited to the Wispa Digital admin", text, html };
}
