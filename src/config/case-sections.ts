import { ACCENT_HELP, f } from "@/lib/page-fields";
import type { CaseSectionDefinition } from "@/types/case-sections";
import type { FieldMap } from "@/types/pages";

/*
 * The chapters a case study page is built from. Each type is described once with the page-builder field
 * builders: the same spec drives the admin editor, the server validator and the component props.
 * Every chapter opens with the same head; a chapter whose heading is left empty continues the one above it
 * (same band, no new number), so one numbered chapter can hold several blocks.
 */

/** How images are cropped. "Natural" keeps each image's own shape; placeholders use the shape too. */
export const caseFrameRatios = [
  { value: "auto", label: "Natural (the image's own shape)" },
  { value: "16/9", label: "Landscape 16:9" },
  { value: "3/2", label: "Photo 3:2" },
  { value: "4/3", label: "Standard 4:3" },
  { value: "1/1", label: "Square 1:1" },
  { value: "4/5", label: "Portrait 4:5 (posts)" },
  { value: "9/16", label: "Tall 9:16 (stories)" },
  { value: "1/2", label: "Tall sheet 1:2 (style guides)" },
] as const;

/** Type styles a typeface sample can be shown in; the font named in the CMS is tried first, these are the fallbacks. */
export const caseTypefaceStyles = [
  { value: "display", label: "Condensed display" },
  { value: "sans", label: "Sans serif" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Monospace" },
] as const;

/** The head every chapter opens with. */
export const caseSectionHead = {
  label: f.text("Label", { max: 40, optional: true, help: "Short line beside the chapter number, e.g. “The system”." }),
  title: f.text("Heading", {
    max: 140,
    optional: true,
    help: `${ACCENT_HELP} Leave empty to continue the chapter above (same band, no new number).`,
  }),
  lead: f.textarea("Intro", { max: 500, rows: 3, optional: true, help: "Sits beside the heading." }),
} satisfies FieldMap;

const frame = f.select("Frame shape", caseFrameRatios, { help: "Images are cropped to this shape. Empty slots show a placeholder of the same shape." });

export const caseSectionDefinitions = {
  principles: {
    label: "Numbered points",
    icon: "principles",
    description: "Up to six short principles in columns, e.g. the rules of a design system.",
    fields: {
      items: f.list("Points", "Point", { title: f.text("Title", { max: 80 }), text: f.textarea("Text", { max: 260, rows: 2 }) }, { max: 6 }),
    },
  },
  split: {
    label: "Media and text",
    icon: "media",
    description: "An image, film or row of screens beside a panel: heading, text, numbered list, colours or typefaces.",
    fields: {
      media: f.list("Images", "Image", { image: f.image("Image") }, { max: 3, help: "One image, or up to three shown side by side (e.g. story screens)." }),
      video: f.video("Film", { help: "Optional. Plays muted on a loop in place of the images." }),
      ratio: frame,
      mediaSide: f.select("Media position", [
        { value: "left", label: "Media on the left" },
        { value: "right", label: "Media on the right" },
      ]),
      mediaWidth: f.select("Media width", [
        { value: "wide", label: "Wide (screens, films)" },
        { value: "narrow", label: "Narrow (a portrait sheet)" },
      ]),
      caption: f.text("Caption", { max: 200, optional: true }),
      asideLabel: f.text("Panel label", { max: 40, optional: true, help: "e.g. “Twelve sections”." }),
      asideTitle: f.text("Panel heading", { max: 120, optional: true, help: ACCENT_HELP }),
      asideText: f.textarea("Panel text", { max: 500, rows: 3, optional: true }),
      points: f.list("Numbered list", "Item", { text: f.text("Text", { max: 80 }) }, { max: 20, help: "More than five items sit in two columns." }),
      swatches: f.list("Colour swatches", "Swatch", { name: f.text("Name", { max: 30 }), hex: f.text("Hex", { max: 9, help: "e.g. #FF5B1F" }) }, { max: 8 }),
      typefaces: f.list(
        "Typefaces",
        "Typeface",
        {
          role: f.text("Role", { max: 30, help: "e.g. Display, Body, Label." }),
          name: f.text("Font name", { max: 40 }),
          sample: f.text("Sample text", { max: 80 }),
          style: f.select("Style", caseTypefaceStyles),
        },
        { max: 4 },
      ),
    },
  },
  gallery: {
    label: "Image gallery",
    icon: "gallery",
    description: "One image, a feature image with a pair below it, pairs, or a three-column grid (social posts).",
    fields: {
      layout: f.select("Layout", [
        { value: "single", label: "One image, full width" },
        { value: "feature", label: "First image full width, the rest in pairs" },
        { value: "pair", label: "Two per row" },
        { value: "grid", label: "Three per row" },
      ]),
      ratio: frame,
      items: f.list("Images", "Image", { image: f.image("Image"), caption: f.text("Caption", { max: 160, optional: true }) }, { max: 12 }),
      caption: f.text("Caption", { max: 200, optional: true, help: "Under the whole gallery." }),
    },
  },
  compare: {
    label: "Before / after",
    icon: "compare",
    description: "Two images with a slider between them.",
    fields: {
      before: f.image("Before"),
      after: f.image("After"),
      beforeLabel: f.text("Before label", { max: 20, optional: true, help: "“Before” when empty." }),
      afterLabel: f.text("After label", { max: 20, optional: true, help: "“After” when empty." }),
      caption: f.text("Caption", { max: 200, optional: true }),
    },
  },
  film: {
    label: "Films",
    icon: "film",
    description: "A showreel that plays on click, then up to four looping films in pairs.",
    fields: {
      showreel: f.video("Showreel", { help: "An upload or a YouTube link. Plays with sound controls on click." }),
      showreelCaption: f.text("Showreel caption", { max: 200, optional: true }),
      loops: f.list("Loops", "Loop", { video: f.video("Film") }, { max: 4, help: "Muted, looping, two per row." }),
      loopsCaption: f.text("Loops caption", { max: 200, optional: true }),
    },
  },
} satisfies Record<string, CaseSectionDefinition<FieldMap>>;

/** The most chapters (blocks) one case study can hold. */
export const MAX_CASE_SECTIONS = 20;
