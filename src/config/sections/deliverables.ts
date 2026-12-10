import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const deliverablesSection = defineSection({
  label: "Deliverables",
  description: "Horizontal scroll of animated deliverable scenes.",
  icon: "deliverables",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 100, rows: 2, help: ACCENT_HELP }),
    cards: f.list(
      "Cards",
      "Card",
      {
        tag: f.text("Tag", { max: 20 }),
        title: f.text("Title", { max: 40 }),
        text: f.textarea("Text", { max: 160, rows: 3 }),
        scene: f.select("Scene", [
          { value: "brand", label: "Brand system" },
          { value: "web", label: "Website" },
          { value: "commerce", label: "Product page" },
          { value: "campaign", label: "Campaign" },
          { value: "ai", label: "AI chat" },
          { value: "content", label: "Content feed" },
        ]),
      },
      { min: 2, max: 8 },
    ),
  },
  defaults: {
    label: "What we make",
    title: "From defining idea to every detail that ships.",
    cards: [
      { tag: "Identity", title: "Brand systems", text: "Positioning, identity, voice and practical guidelines built for the real world.", scene: "brand" },
      { tag: "Experience", title: "Web experiences", text: "Distinctive, responsive websites designed around a clear commercial journey.", scene: "web" },
      { tag: "Commerce", title: "Commerce platforms", text: "Product discovery, PDPs, configurators and checkout journeys that reduce friction.", scene: "commerce" },
      { tag: "Campaigns", title: "Campaign worlds", text: "Big ideas and modular creative systems for paid, owned and social channels.", scene: "campaign" },
      { tag: "Intelligence", title: "AI products", text: "Agents, copilots, knowledge tools and generative experiences people can trust.", scene: "ai" },
      { tag: "Production", title: "Content engines", text: "Repeatable systems for producing relevant, on-brand content at useful speed.", scene: "content" },
    ],
  },
});
