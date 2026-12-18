import type { OutreachRule } from "@/types/services";

/**
 * An enquiry scoring this much is filed as a pitch. One strong sign is enough; weaker ones only count
 * together, so a client who "came across your website" or "offers accounting services" still gets through.
 */
export const OUTREACH_THRESHOLD = 3;

/**
 * Signs that the sender is selling to us, not asking us for work. Matched against the name, company and message.
 * The last one counts the other way: someone asking us for something is more likely a client.
 */
export const outreachRules: OutreachRule[] = [
  {
    label: "Introduces a freelancer",
    pattern:
      /\b(i am|i'm|i’m|we are|we're|we’re) (a |an )?(freelance|freelancer|full[- ]?stack developer|web developer|wordpress developer|shopify (developer|expert)|seo (expert|specialist|consultant)|digital marketer)\b/i,
    weight: 3,
  },
  // Agencies hire us too, so on its own this isn't enough.
  {
    label: "Introduces an agency",
    pattern: /\b(we are|we're|we’re) (a |an )?([\w-]+ )?(web|software|development|design|seo|marketing|digital|it) (agency|company|team|firm|consultancy)\b/i,
    weight: 2,
  },
  { label: "Offers white-label work", pattern: /\bwhite[- ]?label\b/i, weight: 3 },
  { label: "Sells links or guest posts", pattern: /\b(guest[- ]?posts?|guest posting|link[- ]?building|backlinks?|domain authority)\b/i, weight: 3 },
  { label: "Mentions a freelance marketplace", pattern: /\b(upwork|fiverr|freelancer\.com|toptal|peopleperhour)\b/i, weight: 3 },
  { label: "Reads like a bulk email", pattern: /\b(unsubscribe|opt[- ]?out|reply ["“]?stop)\b/i, weight: 2 },
  {
    label: "Offers to work on our site",
    pattern: /\b(i|we) (can|could|would love to|['’]d love to|will) (help|assist|build|design|develop|redesign|rebuild|improve|fix|optimi[sz]e|rank|grow|boost) (you|your)\b/i,
    weight: 2,
  },
  { label: "Promises Google rankings", pattern: /\b((first|1st|top) (page|position|spot)s? (of|on|in) google|rank(ing)? your (website|site|business))\b/i, weight: 2 },
  {
    label: "Has looked over our website",
    pattern: /\b(came across|visited|checked|reviewed|audited|looked at|went through|analy[sz]ed) your (website|site|business|company|profile)\b/i,
    weight: 2,
  },
  { label: "Points out problems with our site", pattern: /\byour (website|site) (has|have|is missing|isn['’]t|is not|needs|could use|lacks)\b/i, weight: 2 },
  { label: "Promises more traffic or sales", pattern: /\b(increase|boost|improve|double|grow) your (traffic|rankings?|sales|leads|conversions|revenue|visibility)\b/i, weight: 2 },
  { label: "Offers outsourcing", pattern: /\b(outsourc\w*|offshore|dedicated (developers?|resources?|team)|staff augmentation|hire (our|my) (team|developers?))\b/i, weight: 2 },
  { label: "Quotes rates in dollars", pattern: /(\$\s?\d+\s?(\/|per)\s?h(ou)?r\b|\busd\b)/i, weight: 2 },
  { label: "Proposes a partnership", pattern: /\b(partner(ship)?|collaborat(e|ion)) with (you|your)\b/i, weight: 1 },
  { label: "Asks if we're interested", pattern: /\b((would|are) you (be )?(interested|open to)|let me know if you['’]?(re| are) interested)\b/i, weight: 1 },
  { label: "Points to their portfolio", pattern: /\b((my|our) portfolio|\d+\+? years of experience)\b/i, weight: 1 },
  { label: "Asks for a call with them", pattern: /\b(schedule|book|hop on|jump on) a (quick |short |free )?(call|chat|meeting) with (me|us)\b/i, weight: 1 },
  {
    label: "Asks us for work",
    pattern: /\b((we|i)( are|['’]re| am|['’]m)? (looking for|in need of|need|want|would like)|looking for (a|an|someone|help)\b|(can|could) you (help|build|make|design|develop|quote|send)|(a|your) quote\b)/i,
    weight: -1,
  },
];
