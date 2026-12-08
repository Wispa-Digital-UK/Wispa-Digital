import { definePage, f, seoGroup } from "@/lib/page-fields";

// DRAFT: all copy below is placeholder for Wispa to confirm before launch.
export const homePage = definePage({
  key: "home",
  title: "Home",
  path: "/",
  description: "Hero, section headings, process steps and the closing call to action.",
  groups: {
    hero: {
      title: "Hero",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 60 }),
        heading: f.textarea("Heading", { max: 120, rows: 2 }),
        subheading: f.textarea("Subheading", { max: 280, rows: 3 }),
        primaryCtaLabel: f.text("Primary button label", { max: 30 }),
        primaryCtaHref: f.link("Primary button link"),
        secondaryCtaLabel: f.text("Secondary button label", { max: 30 }),
        secondaryCtaHref: f.link("Secondary button link"),
        trustLabel: f.text("Logo strip label", { max: 60 }),
        clients: f.list(
          "Client logos",
          "Client",
          { name: f.text("Client name", { max: 60 }), logo: f.image("Logo", { help: "SVG or transparent PNG. Name shows if empty." }) },
          { max: 12 },
        ),
      },
    },
    services: {
      title: "Services overview",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 300, rows: 2 }),
        linkLabel: f.text("Link label", { max: 40 }),
      },
    },
    work: {
      title: "Featured work",
      description: "Case studies marked “featured” appear here.",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 300, rows: 2 }),
        linkLabel: f.text("Link label", { max: 40 }),
      },
    },
    stack: {
      title: "Tech stack",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 300, rows: 2 }),
      },
    },
    testimonials: {
      title: "Testimonials",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
      },
    },
    process: {
      title: "Process",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 300, rows: 2 }),
        steps: f.list(
          "Steps",
          "Step",
          { title: f.text("Title", { max: 50 }), description: f.textarea("Description", { max: 240, rows: 2 }) },
          { min: 2, max: 6 },
        ),
      },
    },
    cta: {
      title: "Closing call to action",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        body: f.textarea("Body", { max: 240, rows: 2 }),
        buttonLabel: f.text("Button label", { max: 30 }),
        buttonHref: f.link("Button link"),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Digital product studio",
      heading: "We design and build digital products that move your business forward.",
      subheading:
        "Wispa Digital is a senior team of designers, engineers and marketers helping startups and growing businesses launch websites, apps and campaigns that perform.",
      primaryCtaLabel: "Start a project",
      primaryCtaHref: "/contact",
      secondaryCtaLabel: "See our work",
      secondaryCtaHref: "/work",
      trustLabel: "Trusted by ambitious teams",
      clients: [
        { name: "Furniture Instore", logo: null },
        { name: "Sofa Direct", logo: null },
        { name: "Interior Shop Fitter", logo: null },
        { name: "Coventry MOT Centre", logo: null },
      ],
    },
    services: {
      eyebrow: "What we do",
      heading: "One team from first idea to growth.",
      intro: "Strategy, design, engineering and marketing under one roof, so nothing gets lost between handovers.",
      linkLabel: "All services",
    },
    work: {
      eyebrow: "Selected work",
      heading: "Results our clients can measure.",
      intro: "A few recent projects, and what changed for the businesses behind them.",
      linkLabel: "View all case studies",
    },
    stack: {
      eyebrow: "Technology",
      heading: "Modern tools, chosen for the job.",
      intro: "We pick proven technology that keeps your product fast, secure and easy to grow.",
    },
    testimonials: {
      eyebrow: "Client voices",
      heading: "What it is like to work with us.",
    },
    process: {
      eyebrow: "How we work",
      heading: "A clear process, with no surprises.",
      intro: "Short cycles, honest updates and working software early.",
      steps: [
        { title: "Discover", description: "We learn your business, your users and what success looks like, then agree a plan." },
        { title: "Design", description: "Wireframes and prototypes you can click through before a line of production code." },
        { title: "Build", description: "Weekly releases to a staging site, so you see progress and give feedback as we go." },
        { title: "Launch & grow", description: "We launch, measure and keep improving with SEO, campaigns and new features." },
      ],
    },
    cta: {
      heading: "Have a project in mind?",
      body: "Tell us where you are and where you want to be. We reply within one working day.",
      buttonLabel: "Start a conversation",
      buttonHref: "/contact",
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});
