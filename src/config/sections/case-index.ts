import { ISF_HOMEPAGE_VIDEO } from "@/lib/case-pages";
import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const caseIndexSection = defineSection({
  label: "Case study index",
  description: "Featured case studies, each with its film, then a note inviting visitors to ask for more examples.",
  icon: "work",
  numbers: 1,
  tone: "dark",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    lead: f.textarea("Intro", { max: 240, rows: 3, optional: true }),
    cases: f.list(
      "Case studies",
      "Case study",
      {
        video: f.video("Video", {
          help: "Upload a film: it plays muted on a loop and fills the card, so a wide one (about 2:1) crops least. A YouTube link shows its thumbnail only. Without a video, the client's published cover is shown.",
        }),
        client: f.text("Client", { max: 40 }),
        kind: f.text("Engagement", { max: 60 }),
        title: f.textarea("Title", { max: 120, rows: 2, help: ACCENT_HELP }),
        tags: f.list("Departments", "Department", { label: f.text("Department", { max: 40 }) }, { max: 4 }),
        href: f.link("Link", { optional: true, help: "Used until this client has a published case study; then the card opens that. Empty goes to the contact page." }),
      },
      { min: 1, max: 8, help: "Double-click a card in the preview to customize that case study's own page." },
    ),
    noteTitle: f.text("Note heading", { max: 80 }),
    noteText: f.textarea("Note text", { max: 200, rows: 3 }),
    noteLabel: f.text("Note button label", { max: 30 }),
    noteHref: f.link("Note button link"),
  },
  defaults: {
    label: "Case studies",
    title: "One story, *told in full.*",
    lead: "Shown screen by screen: the system behind the work, the pages, the social kit and the motion.",
    cases: [
      {
        video: ISF_HOMEPAGE_VIDEO,
        client: "Interior Shop Fitters",
        kind: "Website, social & motion design",
        title: "A fit-out brand, designed like *a fit-out drawing.*",
        tags: [{ label: "Design" }],
        href: "/contact",
      },
    ],
    noteTitle: "Looking for something closer to your project?",
    noteText: "We are writing up more of our client work. Ask and we will walk you through relevant examples on a call.",
    noteLabel: "Ask for examples",
    noteHref: "/contact",
  },
  // Saved when the section held a single case study with a fixed film: it becomes the first in the list.
  upgrade: ({ client, kind, caseTitle, tags, caseHref, ...settings }) =>
    settings.cases || !client ? settings : { ...settings, cases: [{ video: ISF_HOMEPAGE_VIDEO, client, kind, title: caseTitle, tags, href: caseHref }] },
});
