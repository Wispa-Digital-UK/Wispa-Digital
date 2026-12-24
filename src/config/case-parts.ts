import { caseVisuals } from "@/config/options";
import { ACCENT_HELP, f } from "@/lib/page-fields";
import type { CasePartDefinition } from "@/types/case-editor";
import type { FieldMap } from "@/types/pages";

/*
 * The parts every case study page has around its chapters, described with the page-builder field builders so the
 * customizer draws and validates them like any page section. Field names are the case study's own properties.
 * A list with a single field edits a plain list of those values: `scope` is stored as ["…"], not [{ text: "…" }].
 */
export const casePartDefinitions = {
  hero: {
    label: "Hero",
    description: "The headline, summary, film and project facts at the top of the page.",
    icon: "hero",
    fields: {
      engagement: f.text("Label", { max: 60, optional: true, help: "The kind of work, e.g. “Website redesign”. Also shown on cards." }),
      title: f.text("Headline", { max: 160, help: ACCENT_HELP }),
      summary: f.textarea("Summary", { max: 400, rows: 4, help: "Beside the button, and on cards." }),
      ctaLabel: f.text("Button label", { max: 40, optional: true, help: "“Start a project” when empty. Also used under “What we made”." }),
      heroVideo: f.video("Film", { help: "Plays muted on a loop. Without one, the cover image is shown." }),
      cover: f.image("Cover image", { help: "Used on cards, and here when there is no film." }),
      heroFigure: f.text("Figure label", { max: 60, optional: true, help: "e.g. “Fig. 01 — Homepage”." }),
      heroCaption: f.textarea("Figure caption", { max: 300, rows: 3, optional: true }),
      clientName: f.text("Client", { max: 120 }),
      facts: f.list("Facts", "Fact", { label: f.text("Label", { max: 30, help: "e.g. Sector" }), value: f.text("Value", { max: 120 }) }, { max: 6 }),
      projectUrl: f.text("Live site", { max: 500, optional: true, help: "The full address, starting with https://" }),
    },
  },
  story: {
    label: "The story",
    description: "Results in numbers, the challenge, what you did, the results and a gallery. Only the filled parts show.",
    icon: "story",
    fields: {
      metrics: f.list("Results in numbers", "Metric", { value: f.text("Value", { max: 20, help: "e.g. +38%" }), label: f.text("Label", { max: 60 }) }, { max: 6 }),
      challenge: f.richtext("The challenge"),
      solution: f.richtext("What we did"),
      results: f.richtext("The results"),
      gallery: f.list("Gallery", "Image", { image: f.image("Image") }, { max: 24 }),
    },
  },
  deliverables: {
    label: "What we made",
    description: "The numbered deliverables, beside the departments and the button. Shows once it has an item.",
    icon: "deliverables",
    fields: {
      scope: f.list("Deliverables", "Deliverable", { text: f.text("Text", { max: 40 }) }, { max: 8 }),
    },
  },
} satisfies Record<string, CasePartDefinition<FieldMap>>;

/** Settings of the case study itself, edited beside its Published and Featured switches. */
export const caseSettingsFields = {
  slug: f.text("Web address", { max: 120, help: "The end of the page's link: /case-studies/…" }),
  tags: f.list("Departments", "Department", { label: f.text("Name", { max: 40 }) }, {
    max: 20,
    help: "Design, Development, Content, SEO or AI: places it under that filter and on that service page.",
  }),
  year: f.text("Year", { max: 4, optional: true }),
  art: f.select("Animated visual", [{ value: "", label: "None, use the cover image" }, ...caseVisuals], { help: "Shown on cards in place of the cover image." }),
  seoTitle: f.text("Meta title", { max: 70, optional: true }),
  seoDescription: f.textarea("Meta description", { max: 170, rows: 3, optional: true }),
} satisfies FieldMap;
