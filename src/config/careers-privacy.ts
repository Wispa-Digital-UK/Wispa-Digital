import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * The candidate privacy notice. DRAFT: have the wording checked by whoever answers for data protection before it is
 * relied on, and keep it true when a service that handles applications is added or changed.
 */
export const candidatePrivacy = [
  {
    title: "What we collect",
    paragraphs: [
      "Your name, email, CV and, if you give them, your phone number, portfolio link, cover letter and answers to questions about the role. If we interview you, we also keep the interview details and our notes.",
      "We keep a scrambled form of your internet address for a check that stops the form being misused.",
      "Please leave out anything we don’t need, such as your photo, age, religion, health or marital status. We don’t use these to choose between candidates.",
    ],
  },
  {
    title: "Why we use it",
    paragraphs: ["To consider you for the role, contact you about it, arrange interviews and make an offer. We rely on our legitimate interest in hiring the right people, and on the steps needed before a contract if we make you an offer."],
  },
  {
    title: "How software helps us read CVs",
    paragraphs: [
      "For some roles we may use artificial intelligence to compare your CV and answers with the role’s requirements. Its result helps our team decide what to read first. The application form tells you when a role may use it.",
      "It never rejects anyone. A person makes every decision, and can see and overrule the result. Your name and contact details are removed from the text of your CV before it is compared, as far as we can detect them, and your CV isn’t used to train the software.",
      `You can ask us to review your application without it, ask how a result was reached, or question it. It won’t count against you. Email ${CONTACT_EMAIL}.`,
    ],
  },
  {
    title: "Who sees it",
    paragraphs: [
      "Our hiring team and the people who interview you. We don’t sell your details.",
      "Companies that run our systems handle it for us: website hosting (Vercel), database and file storage (Supabase), email (Resend), interview booking (Cal.com) and, for roles that use it, CV comparison (Anthropic). Some of them hold or handle data outside the UK, including in Japan and the United States.",
    ],
  },
  {
    title: "How long we keep it",
    paragraphs: ["Only for as long as we need it for hiring. You can ask us to delete your application at any time."],
  },
  {
    title: "Your rights",
    paragraphs: [
      "You can ask for a copy of your details, have them corrected or deleted, or object to how we use them. If you need a change to the process because of a disability, tell us and we’ll arrange it.",
      `Email ${CONTACT_EMAIL}. If you’re unhappy with our answer, you can complain to the Information Commissioner’s Office at ico.org.uk.`,
    ],
  },
] as const;
