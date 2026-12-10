import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const faqSection = defineSection({
  label: "FAQ",
  description: "Questions and answers.",
  icon: "faq",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 100, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 220, rows: 3 }),
    faqs: f.list(
      "Questions",
      "Question",
      {
        q: f.text("Question", { max: 100 }),
        a: f.textarea("Answer", { max: 500, rows: 4 }),
      },
      { min: 1, max: 12 },
    ),
  },
  defaults: {
    label: "Common questions",
    title: "Before we start building.",
    lead: "Clear answers to the things ambitious teams usually want to know first.",
    faqs: [
      {
        q: "What kind of projects are the best fit?",
        a: "Projects where strategy, experience and delivery need to connect: a brand and website transformation, a commerce redesign, a new digital product, an AI opportunity or an ongoing creative and growth partnership.",
      },
      {
        q: "Can Wispa work with our internal team?",
        a: "Yes. We can lead the full engagement, fill specific capability gaps or operate as an embedded senior studio alongside your marketing, product and technology teams.",
      },
      {
        q: "Do you design and develop?",
        a: "Yes. Strategy, design, content and engineering work together from the beginning. That protects the idea through delivery and produces a system that is considered, documented and buildable.",
      },
      {
        q: "Where does AI fit into a typical engagement?",
        a: "Only where it creates genuine leverage: an agent in the customer journey, a knowledge tool, workflow automation or a governed content-production system.",
      },
      {
        q: "How quickly can we start?",
        a: "For the right brief, we can usually begin with a focused discovery or strategy sprint, then shape the wider engagement once the direction and team are clear.",
      },
    ],
  },
});
