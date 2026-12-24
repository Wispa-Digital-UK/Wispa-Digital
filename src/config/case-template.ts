import { caseSection } from "@/lib/case-sections";
import type { CaseSection } from "@/types/case-sections";

/*
 * The standard case study layout: the chapters of Interior Shop Fitters, in the same order with the same frames,
 * holding sample text that says what goes where. New case studies start with it, and any other can take it in its
 * customizer; from there chapters are edited, moved, added and removed as usual.
 */

const none = { image: null };
const points = (...texts: string[]) => texts.map((text) => ({ text }));

export const standardFigure = "Fig. 01 — Homepage";

export const standardFacts = (scope: string) => [
  { label: "Sector", value: "The client's industry" },
  { label: "Scope", value: scope || "What you delivered" },
  { label: "Status", value: "Where the project stands" },
];

export const standardDeliverables = ["Design system", "Homepage", "Inner pages", "Before / after compare", "Social posts and stories", "Showreel and web loops"];

export const standardChapters: CaseSection[] = [
  caseSection("principles", "system", {
    label: "The system",
    title: "One idea, *four rules.*",
    lead: "Introduce the design idea in two or three sentences: what the brand needed, and the thought every page is built on.",
    items: [
      { title: "First rule", text: "What it is, and what it does for the reader." },
      { title: "Second rule", text: "What it is, and what it does for the reader." },
      { title: "Third rule", text: "What it is, and what it does for the reader." },
      { title: "Fourth rule", text: "What it is, and what it does for the reader." },
    ],
  }),
  caseSection("split", "tokens", {
    media: [none],
    ratio: "1/2",
    mediaSide: "left",
    mediaWidth: "narrow",
    caption: "The style guide, from the design file.",
    asideLabel: "Tokens",
    asideTitle: "The colours and typefaces.",
    asideText: "Say how the palette and the type work together, and where each one is used.",
    swatches: [
      { name: "Ink", hex: "#0D0D0D" },
      { name: "Dark", hex: "#1F2A37" },
      { name: "Neutral", hex: "#E5E7EB" },
      { name: "Paper", hex: "#FFFFFF" },
      { name: "Accent", hex: "#19C3CC" },
      { name: "Muted", hex: "#6B7280" },
    ],
    typefaces: [
      { role: "Display", name: "Display font", sample: "A headline in this font", style: "display" },
      { role: "Body", name: "Body font", sample: "A sentence of body text in this font.", style: "sans" },
      { role: "Label", name: "Label font", sample: "[01] — A label", style: "mono" },
    ],
  }),
  caseSection("split", "homepage", {
    label: "The homepage",
    title: "One long page, *section by section.*",
    lead: "Describe how the homepage leads a visitor from the first screen to getting in touch.",
    media: [none],
    ratio: "1/1",
    mediaSide: "left",
    mediaWidth: "wide",
    asideLabel: "The sections",
    asideTitle: "How the page reads.",
    asideText: "Say what the order of the sections does for the visitor.",
    points: points("Hero", "About", "Services", "Our work", "Process", "Reviews", "FAQ", "Contact"),
  }),
  caseSection("gallery", "heroes", {
    label: "Hero directions",
    title: "Three ways *to say it.*",
    lead: "Say what the first screen had to do, and how the three directions answer it.",
    layout: "feature",
    ratio: "3/2",
    items: [
      { image: null, caption: "A — First direction." },
      { image: null, caption: "B — Second direction." },
      { image: null, caption: "C — Third direction." },
    ],
  }),
  caseSection("compare", "compare", {
    label: "Before / after",
    title: "From before *to after.*",
    lead: "Say what changed, and what to look for while dragging the slider.",
    caption: "Drag to compare before and after.",
  }),
  caseSection("split", "services", {
    label: "Services",
    title: "The full offer, *at a glance.*",
    lead: "Say how the site presents what the client sells.",
    media: [none],
    ratio: "16/9",
    mediaSide: "left",
    mediaWidth: "wide",
    asideLabel: "What they offer",
    asideTitle: "The full offer, one list.",
    points: points("First service", "Second service", "Third service", "Fourth service", "Fifth service", "Sixth service"),
  }),
  caseSection("gallery", "inner-pages", {
    label: "Inner pages",
    title: "Every page, *one system.*",
    lead: "Say how the inner pages carry the same design.",
    layout: "single",
    ratio: "16/9",
    items: [{ image: null, caption: "" }],
    caption: "The inner pages, side by side.",
  }),
  caseSection("gallery", "posts", {
    label: "Social kit",
    title: "Built for *the feed too.*",
    lead: "Say how posts and stories carry the design into the feed.",
    layout: "grid",
    ratio: "4/5",
    items: Array.from({ length: 9 }, () => ({ image: null, caption: "" })),
    caption: "Nine Instagram posts.",
  }),
  caseSection("split", "stories", {
    media: [none, none, none],
    ratio: "9/16",
    mediaSide: "right",
    mediaWidth: "wide",
    asideLabel: "Stories",
    asideTitle: "The same design, stood upright.",
    asideText: "Say what the vertical versions keep, and what they are used for.",
    points: points("First story", "Second story", "Third story"),
  }),
  caseSection("film", "motion", {
    label: "Motion set",
    title: "The design, *in motion.*",
    lead: "Say what was animated, and where the films are used.",
    showreelCaption: "The showreel.",
    loops: [{ video: null }, { video: null }],
    loopsCaption: "Two of the web loops.",
  }),
];
