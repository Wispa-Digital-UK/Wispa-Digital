import { caseSection } from "@/lib/case-sections";
import type { SeedCaseStudyPage } from "@/types/config";

/*
 * Case studies seeded with the full page template, added by `npm run db:seed` when their slug is free.
 * They arrive unpublished: every image and film is an empty slot (shown as a placeholder of the right shape)
 * until the real media is picked in the admin. Interior Shop Fitters' hero film is already in /public.
 */

const none = { image: null };

export const seedCaseStudyPages: SeedCaseStudyPage[] = [
  {
    slug: "interior-shop-fitters",
    title: "A fit-out brand, designed like *a fit-out drawing.*",
    clientName: "Interior Shop Fitters",
    engagement: "Website, social & motion design",
    summary:
      "A complete website and social system for a UK commercial fit-out company, in a visual language we called “site-spec brutalism”: ink rules on a hard grid, hi-vis orange and spec-sheet labels. Then a motion set that brings the static design to life.",
    art: "isf",
    tags: ["Design"],
    year: 2026,
    isFeatured: false,
    scope: [
      "Design system",
      "Homepage + 15 inner pages",
      "Three hero directions",
      "Before / after compare",
      "Instagram posts and stories",
      "Showreel, social cuts and web loops",
    ],
    heroVideo: {
      src: "/work/isf/homepage.mp4",
      title: "Interior Shop Fitters homepage, scrolling inside its drawing sheet",
      poster: null,
      width: 1200,
      height: 840,
      mediaId: null,
    },
    heroFigure: "Fig. 01 — Homepage",
    heroCaption: "The homepage design at 1920 px, scrolling inside its own drawing sheet: the frame the whole project is presented in.",
    ctaLabel: "Discuss a website redesign",
    facts: [
      { label: "Sector", value: "Commercial fit-out, UK" },
      { label: "Scope", value: "Design system, website, social, motion" },
      { label: "Status", value: "Website designed, ready for build" },
    ],
    sections: [
      caseSection("principles", "isf-system", {
        label: "The system",
        title: "Site-spec *brutalism.*",
        lead: "Fit-out is a trade of drawings, specs and deadlines, so the brand borrows their language. Every page is built like a technical sheet: hard grid, ink rules, mono labels and one signal colour.",
        items: [
          { title: "Ink rules on a hard grid", text: "Sections sit on visible rules, like a drawing sheet, so long pages stay ordered." },
          { title: "Hi-vis signal orange", text: "One loud colour, reserved for highlights and the actions that matter." },
          { title: "Spec-sheet labels", text: "Mono labels number every section and image, the way a contractor reads a drawing." },
          { title: "Square corners, solid shadows", text: "No rounding and no blur: offset shadows give depth without softening the look." },
        ],
      }),
      caseSection("split", "isf-tokens", {
        media: [none],
        ratio: "1/2",
        mediaSide: "left",
        mediaWidth: "narrow",
        caption: "The style guide, from the design file.",
        asideLabel: "Tokens",
        asideTitle: "One signal colour, three typefaces.",
        asideText:
          "The style guide from the design file, beside the core tokens it sets: hi-vis orange against ink, concrete and paper, with navy for the dark bands.",
        swatches: [
          { name: "Ink", hex: "#0D0D0D" },
          { name: "Navy", hex: "#0E2250" },
          { name: "Concrete", hex: "#EDEAE4" },
          { name: "Paper", hex: "#FFFFFF" },
          { name: "Signal", hex: "#FF5B1F" },
          { name: "Muted", hex: "#6F6B65" },
        ],
        typefaces: [
          { role: "Display", name: "Anton", sample: "Open for business", style: "display" },
          { role: "Body", name: "Space Grotesk", sample: "From bare shell to open for business.", style: "sans" },
          { role: "Label", name: "JetBrains Mono", sample: "[02] — Scope: full fit-out", style: "mono" },
        ],
      }),
      caseSection("split", "isf-homepage", {
        label: "The homepage",
        title: "One long page, *section by section.*",
        lead: "The homepage walks a prospect through the whole job: what ISF builds, who for, how a fit-out runs and how to start. Each section is numbered like a drawing, so a long scroll never feels lost.",
        media: [none],
        ratio: "1/1",
        mediaSide: "left",
        mediaWidth: "wide",
        asideLabel: "Twelve sections",
        asideTitle: "Read like a drawing set.",
        asideText: "Every section carries a number and a label, so a prospect always knows where they are and what comes next.",
        points: ["Hero", "Live build", "About", "Services", "Sectors", "Process", "Walkthrough", "Why ISF", "Nationwide", "Get started", "FAQ", "Contact"].map(
          (text) => ({ text }),
        ),
      }),
      caseSection("gallery", "isf-heroes", {
        label: "Hero directions",
        title: "Three ways *to say it.*",
        lead: "The first screen had one job: turn a visitor into an enquiry. We designed three directions around the same line, “From bare shell to open for business”, each pairing the headline with a different quote form.",
        layout: "feature",
        ratio: "3/2",
        items: [
          { image: null, caption: "A — Photo + quote card." },
          { image: null, caption: "B — Editorial + navy form." },
          { image: null, caption: "C — Blueprint enquiry sheet." },
        ],
      }),
      caseSection("compare", "isf-compare", {
        label: "Before / after",
        title: "Bare shell *to open.*",
        lead: "Fit-out work is easiest to judge side by side, so the design gives projects a compare slider. Drag it to see how the homepage presents a space before and after.",
        caption: "The compare slider, with the illustrative imagery from ISF’s design file.",
      }),
      caseSection("split", "isf-services", {
        label: "Services",
        title: "Ten services. *One contractor.*",
        lead: "The middle of the site answers the first question every buyer asks: what do you build? Ten services, one line each, each with its own photo, so the whole offer reads in one glance.",
        media: [none],
        ratio: "16/9",
        mediaSide: "left",
        mediaWidth: "wide",
        asideLabel: "What we build",
        asideTitle: "The full offer, one list.",
        points: [
          "Commercial fit outs",
          "Restaurant & takeaway",
          "Franchise rollouts",
          "Shop refurbishments",
          "Bespoke joinery",
          "Suspended ceilings",
          "Partition systems",
          "Signage & branding",
          "Project management",
          "Design & build",
        ].map((text) => ({ text })),
      }),
      caseSection("gallery", "isf-inner-pages", {
        label: "Inner pages",
        title: "Fifteen pages, *one system.*",
        lead: "Inner pages reuse the same sheet, rules and labels, so a franchise page and a restaurant page feel like parts of one set of drawings.",
        layout: "single",
        ratio: "16/9",
        items: [{ image: null, caption: "" }],
        caption: "The inner pages, side by side.",
      }),
      caseSection("gallery", "isf-posts", {
        label: "Social kit",
        title: "Built for *the feed too.*",
        lead: "Posts and stories carry the same system into the feed: the drawing-sheet grid, spec labels, hazard tape and one orange highlight. Swap the photo and the line, and a post is ready.",
        layout: "grid",
        ratio: "4/5",
        items: Array.from({ length: 9 }, () => ({ image: null, caption: "" })),
        caption: "Nine Instagram posts. Photos are the illustrative images from ISF’s design file.",
      }),
      caseSection("split", "isf-stories", {
        media: [none, none, none],
        ratio: "9/16",
        mediaSide: "right",
        mediaWidth: "wide",
        asideLabel: "Stories",
        asideTitle: "Same sheet, stood upright.",
        asideText: "Vertical versions for stories keep the grid, the labels and the footer bar, so every format is unmistakably ISF.",
        points: ["Project walkthrough", "Who we are", "How to start"].map((text) => ({ text })),
      }),
      caseSection("film", "isf-motion", {
        label: "Motion set",
        title: "The design, *in motion.*",
        lead: "To present the design before it is built, we animated it in ISF’s own language: a showreel, square and vertical cuts for social, and seamless loops for the web, every shot framed as a drawing sheet.",
        showreelCaption: "Showreel, about 68 seconds. No sound.",
        loops: [{ video: null }, { video: null }],
        loopsCaption: "Two of the web loops.",
      }),
    ],
  },
];
