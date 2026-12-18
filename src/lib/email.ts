import "server-only";
import { siteUrl } from "@/config/site";
import { formatPounds, lineAmount } from "@/lib/billing";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/text";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { Invoice, LineItem, Proposal } from "@/types/models/billing";
import type { BillingSender, EmailMessage, EmailSendResult, NewEnquiry, ReceivedEnquiry } from "@/types/services";

/** True when Resend is set up, so the admin can say whether an email went or a link needs sharing. */
export function canSendEmail(): boolean {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  return Boolean(RESEND_API_KEY && EMAIL_FROM);
}

/**
 * Sends one email through Resend's API. Never throws: a failure comes back with its reason, so
 * callers can log it and fall back to showing a link instead of failing the whole action.
 */
export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY || !EMAIL_FROM) return { ok: false, id: null, error: "Email isn’t set up." };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    const body = await response.text();
    if (!response.ok) {
      console.error("[email] send failed", response.status, body);
      return { ok: false, id: null, error: `Resend answered ${response.status}: ${body.slice(0, 300)}` };
    }
    const id = (JSON.parse(body) as { id?: string }).id ?? null;
    return { ok: true, id, error: null };
  } catch (error) {
    console.error("[email] send failed", error);
    return { ok: false, id: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

// --- Layout --------------------------------------------------------------------

const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const muted = "color:#5b6b76;";

const paragraph = (text: string) =>
  `<p style="margin:0 0 16px;${font}font-size:15px;line-height:1.65;color:#1d2a33;">${escapeHtml(text).replace(/\n/g, "<br>")}</p>`;

const button = (label: string, href: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:999px;background:#0e7c86;">` +
  `<a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;${font}font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(label)} &rarr;</a>` +
  `</td></tr></table>`;

/** Label/value rows, e.g. total and due date, in a soft panel. */
const facts = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;background:#f3f7f8;border-radius:14px;">` +
  rows
    .map(
      ([label, value], i) =>
        `<tr><td style="padding:${i ? "0" : "16px"} 18px ${i === rows.length - 1 ? "16px" : "10px"};${font}font-size:13px;${muted}">${escapeHtml(label)}</td>` +
        `<td align="right" style="padding:${i ? "0" : "16px"} 18px ${i === rows.length - 1 ? "16px" : "10px"};${font}font-size:15px;font-weight:600;color:#0b1a22;">${escapeHtml(value)}</td></tr>`,
    )
    .join("") +
  `</table>`;

/** What the document covers: up to eight lines with their amounts, then a total line. */
const itemsTable = (items: LineItem[], totalLabel: string, total: number) => {
  const shown = items.slice(0, 8);
  const more = items.length - shown.length;
  const cell = `${font}font-size:14px;color:#1d2a33;padding:10px 0;border-bottom:1px solid #e3eaed;`;
  return (
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">` +
    shown
      .map((item) => `<tr><td style="${cell}">${escapeHtml(item.description)}${item.quantity !== 1 ? ` <span style="${muted}">× ${item.quantity}</span>` : ""}</td><td align="right" style="${cell}white-space:nowrap;">${formatPounds(lineAmount(item))}</td></tr>`)
      .join("") +
    (more > 0 ? `<tr><td colspan="2" style="${cell}${muted}">and ${more} more ${more === 1 ? "line" : "lines"}</td></tr>` : "") +
    `<tr><td style="${font}font-size:15px;font-weight:700;color:#0b1a22;padding:14px 0 0;">${escapeHtml(totalLabel)}</td><td align="right" style="${font}font-size:18px;font-weight:700;color:#0b1a22;padding:14px 0 0;white-space:nowrap;">${formatPounds(total)}</td></tr>` +
    `</table>`
  );
};

/** The branded frame every email shares: dark header with the name, white card, contact footer. */
function layout(sender: BillingSender, preheader: string, heading: string, body: string): string {
  const contact = [sender.email, sender.phone].filter(Boolean).map((value) => escapeHtml(value!)).join(" &middot; ");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#eef2f3;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f3;padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="background:#06101b;border-radius:20px 20px 0 0;padding:26px 32px;">
<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#5ce3df;margin-right:10px;vertical-align:middle;"></span>
<span style="${font}font-size:17px;font-weight:700;letter-spacing:-0.01em;color:#ffffff;vertical-align:middle;">${escapeHtml(sender.name)}</span>
</td></tr>
<tr><td style="background:#ffffff;padding:36px 32px 20px;border-radius:0 0 20px 20px;">
<h1 style="margin:0 0 22px;${font}font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:#0b1a22;">${escapeHtml(heading)}</h1>
${body}
</td></tr>
<tr><td style="padding:22px 32px;${font}font-size:12.5px;line-height:1.6;${muted}text-align:center;">
<strong style="color:#33434d;">${escapeHtml(sender.name)}</strong>${contact ? `<br>${contact}` : ""}${sender.address ? `<br>${escapeHtml(sender.address)}` : ""}
</td></tr>
</table></td></tr></table></body></html>`;
}

const signOff = (name: string) => paragraph(`Thanks,\n${name}`);

// --- Emails ----------------------------------------------------------------------

/** The invite email: who asked, the role, and the link to set a password. */
export function inviteEmail(to: string, name: string, invitedBy: string, roleLabel: string, link: string): EmailMessage {
  const sender: BillingSender = { name: "Wispa Digital", email: "", phone: null, address: null };
  const lines = [`Hi ${name},`, `${invitedBy} has invited you to the Wispa Digital admin as ${roleLabel}.`];
  const after = "The link works for 7 days. If you weren't expecting this, you can ignore it.";
  return {
    to,
    subject: "You're invited to the Wispa Digital admin",
    text: [...lines, `Set your password to get started: ${link}`, "", after].join("\n\n"),
    html: layout(sender, `${invitedBy} invited you as ${roleLabel}.`, "You’re invited", lines.map(paragraph).join("") + button("Set your password", link) + paragraph(after)),
  };
}

/**
 * A client's invite to their portal: what it's for, a one-time link to choose a password, and where to sign in
 * afterwards. No password is ever sent; they set their own.
 */
export function portalInviteEmail(to: string, name: string, clientName: string, invitedBy: string, link: string, sender: BillingSender, reset = false): EmailMessage {
  const portal = new URL("/portal/login", siteUrl).toString();
  const first = name.trim().split(/\s+/)[0] || name;
  const lines = reset
    ? [`Hi ${first},`, `${invitedBy} at ${sender.name} sent you a link to choose a new password for your client portal.`, "Your login is still this email address."]
    : [
        `Hi ${first},`,
        `${invitedBy} at ${sender.name} has set up a client portal for ${clientName}. It's where you can follow your projects, see invoices and pick up anything that needs you.`,
        "Choose a password to get started. Your login is this email address.",
      ];
  const after = [`The link works once, for 7 days. After that, sign in any time at ${portal}`, "If you weren't expecting this, you can ignore it."];
  const heading = reset ? "Choose a new password" : "Your client portal is ready";
  return {
    to,
    subject: reset ? `A new password for your client portal at ${sender.name}` : `Your client portal at ${sender.name}`,
    replyTo: sender.email || undefined,
    text: [...lines, `Set your password: ${link}`, ...after, `Thanks,\n${sender.name}`].join("\n\n"),
    html: layout(sender, lines[1], heading, lines.map(paragraph).join("") + button("Set your password", link) + after.map(paragraph).join("") + signOff(sender.name)),
  };
}

/** A written reply from someone on the team. Answers go to the company inbox, not the writer's own. */
export function replyEmail(to: string, name: string, subject: string, message: string, signature: string, sender: BillingSender): EmailMessage {
  return {
    to,
    subject,
    replyTo: sender.email || undefined,
    text: [`Hi ${name},`, message, `Thanks,\n${signature}\n${sender.name}`].join("\n\n"),
    html: layout(sender, message.slice(0, 120), subject, paragraph(`Hi ${name},`) + message.split(/\n{2,}/).map(paragraph).join("") + signOff(`${signature}, ${sender.name}`)),
  };
}

/**
 * The automatic answer to a real enquiry: it arrived, its reference, and when to expect a reply. It repeats
 * nothing the sender typed beyond a cleaned first name, so the form can't be used to send someone else a message.
 */
export function enquiryReceivedEmail(enquiry: NewEnquiry, received: ReceivedEnquiry, sender: BillingSender): EmailMessage {
  const first = enquiry.name.trim().split(/\s+/)[0]?.replace(/[^\p{L}'’-]/gu, "").slice(0, 30) || "there";
  const quote = enquiry.source === "quote";
  const what = quote ? "quote request" : "message";
  const lines = [
    `Hi ${first},`,
    `Thanks for your ${what}. It’s with the team now, and one of us will reply within one working day (Monday to Friday, UK time).`,
    quote
      ? "We’ll read through what you need and any files you attached, then come back with a few questions or a proposal."
      : "We’ll read it properly and get back to you with an answer, or a couple of questions if we need more detail.",
  ];
  const summary: [string, string][] = [
    ["Reference", received.reference],
    ["Received", formatDateTime(received.createdAt)],
    ...(enquiry.attachments.length ? [["Files attached", String(enquiry.attachments.length)] as [string, string]] : []),
  ];
  const after = `This is an automatic message. Reply to it to reach us, and quote ${received.reference} if you write separately.`;
  return {
    to: enquiry.email,
    subject: `We received your ${quote ? "quote request" : "enquiry"} · ${sender.name} (${received.reference})`,
    replyTo: sender.email || undefined,
    text: [...lines, summary.map(([label, value]) => `${label}: ${value}`).join("\n"), `Thanks,\n${sender.name}\n${siteUrl}`, after].join("\n\n"),
    html: layout(
      sender,
      `Thanks for your ${what}. Your reference is ${received.reference}.`,
      `Thanks, ${first}. We’ve got it.`,
      lines.map(paragraph).join("") + facts(summary) + signOff(sender.name) + paragraph(after),
    ),
  };
}

/**
 * Tells the team a real enquiry came in: everything the sender wrote, and a link to it in the admin.
 * Replying goes straight to the sender. Sent to the team only, so repeating what they typed is fine.
 */
export function enquiryAlertEmail(to: string, enquiry: NewEnquiry, received: ReceivedEnquiry, sender: BillingSender): EmailMessage {
  const quote = enquiry.source === "quote";
  const link = new URL(`/admin/enquiries/${received.id}`, siteUrl).toString();
  const rows: [string, string | null | undefined][] = [
    ["Reference", received.reference],
    ["Name", enquiry.name],
    ["Email", enquiry.email],
    ["Company", enquiry.company],
    ["Website", enquiry.website],
    ["Looking for", enquiry.needs.join(", ")],
    ["Timing", enquiry.timing],
    ["Budget", enquiry.budget],
    ["Files", enquiry.attachments.length ? String(enquiry.attachments.length) : null],
    ["Source", quote ? "Quote request (home page)" : "Contact form"],
    ["Received", formatDateTime(received.createdAt)],
  ];
  const shown = rows.filter((row): row is [string, string] => Boolean(row[1]));
  const what = quote ? "quote request" : "enquiry";
  return {
    to,
    subject: `🔔 New ${what} from ${enquiry.name} · ${enquiry.company || enquiry.email}`,
    replyTo: enquiry.email,
    text: [shown.map(([label, value]) => `${label}: ${value}`).join("\n"), enquiry.message, `View in the dashboard: ${link}`].join("\n\n"),
    html: layout(
      sender,
      `${enquiry.name}: ${enquiry.message.slice(0, 100)}`,
      `New ${what} from ${enquiry.name}`,
      facts(shown) + enquiry.message.split(/\n{2,}/).map(paragraph).join("") + button("View in dashboard", link) +
        `<p style="margin:0 0 16px;${font}font-size:13px;line-height:1.6;${muted}">Reply to this email to answer ${escapeHtml(enquiry.name)} directly.</p>`,
    ),
  };
}

export function proposalEmail(to: string, proposal: Proposal, sender: BillingSender, link: string): EmailMessage {
  const total = formatPounds(proposal.totals.total);
  const validUntil = formatDate(proposal.validUntil);
  const intro = `Thanks for talking to us. Here is our proposal for ${proposal.title}. You can read it in full, and accept or decline it, online.`;
  return {
    to,
    subject: `Proposal ${proposal.number}: ${proposal.title}`,
    text: [`Hi ${proposal.customer.name},`, intro, `Total: ${total}\nOpen until: ${validUntil}`, `View the proposal: ${link}`, `Thanks,\n${sender.name}`].join("\n\n"),
    html: layout(
      sender,
      `${proposal.title}: ${total}, open until ${validUntil}.`,
      `Proposal ${proposal.number}`,
      paragraph(`Hi ${proposal.customer.name},`) +
        paragraph(intro) +
        itemsTable(proposal.items, "Total investment", proposal.totals.total) +
        facts([
          ["Proposal", proposal.number],
          ["Open until", validUntil],
        ]) +
        button("View the proposal", link) +
        signOff(sender.name),
    ),
  };
}

export function invoiceEmail(to: string, invoice: Invoice, sender: BillingSender, link: string): EmailMessage {
  const total = formatPounds(invoice.totals.total);
  const due = formatDate(invoice.dueDate);
  const intro = `Please find invoice ${invoice.number} below. The full invoice, with payment details, is online, and you can print or save it as a PDF there.`;
  return {
    to,
    subject: `Invoice ${invoice.number} from ${sender.name}`,
    text: [`Hi ${invoice.customer.name},`, intro, `Total due: ${total}\nDue on: ${due}`, `View the invoice: ${link}`, `Thanks,\n${sender.name}`].join("\n\n"),
    html: layout(
      sender,
      `Invoice ${invoice.number}: ${total}, due ${due}.`,
      `Invoice ${invoice.number}`,
      paragraph(`Hi ${invoice.customer.name},`) +
        paragraph(intro) +
        itemsTable(invoice.items, "Total due", invoice.totals.total) +
        facts([
          ["Invoice", invoice.number],
          ["Due on", due],
        ]) +
        button("View and pay the invoice", link) +
        signOff(sender.name),
    ),
  };
}

export function reminderEmail(to: string, invoice: Invoice, sender: BillingSender, link: string): EmailMessage {
  const balance = formatPounds(invoice.balance);
  const due = formatDate(invoice.dueDate);
  const lines = [`A friendly reminder that ${balance} on invoice ${invoice.number} was due on ${due}.`, "If you have already paid, thank you, and please ignore this email."];
  return {
    to,
    subject: `Reminder: invoice ${invoice.number} is due`,
    text: [`Hi ${invoice.customer.name},`, ...lines, `View the invoice: ${link}`, `Thanks,\n${sender.name}`].join("\n\n"),
    html: layout(
      sender,
      `${balance} on invoice ${invoice.number} was due on ${due}.`,
      "A friendly reminder",
      paragraph(`Hi ${invoice.customer.name},`) +
        paragraph(lines[0]) +
        facts([
          ["Still to pay", balance],
          ["Was due on", due],
        ]) +
        paragraph(lines[1]) +
        button("View the invoice", link) +
        signOff(sender.name),
    ),
  };
}
