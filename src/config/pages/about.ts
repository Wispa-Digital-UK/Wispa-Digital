import { definePage, f, seoGroup } from "@/lib/page-fields";
import { rt } from "@/lib/rich-text";

// DRAFT: placeholder copy for Wispa to confirm.
export const aboutPage = definePage({
  key: "about",
  title: "About",
  path: "/about",
  description: "Story, numbers, values, team intro and timeline.",
  groups: {
    hero: {
      title: "Hero",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.textarea("Heading", { max: 120, rows: 2 }),
        intro: f.textarea("Intro", { max: 320, rows: 3 }),
      },
    },
    story: {
      title: "Our story",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        body: f.richtext("Story"),
        image: f.image("Image"),
      },
    },
    stats: {
      title: "Numbers",
      fields: {
        items: f.list("Stats", "Stat", { value: f.text("Value", { max: 12 }), label: f.text("Label", { max: 50 }) }, { max: 4 }),
      },
    },
    values: {
      title: "Values",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        items: f.list(
          "Values",
          "Value",
          { title: f.text("Title", { max: 50 }), description: f.textarea("Description", { max: 240, rows: 2 }) },
          { max: 6 },
        ),
      },
    },
    team: {
      title: "Team",
      description: "Team members are managed under Team.",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 300, rows: 2 }),
      },
    },
    timeline: {
      title: "Timeline",
      fields: {
        eyebrow: f.text("Eyebrow", { max: 40 }),
        heading: f.text("Heading", { max: 100 }),
        items: f.list(
          "Milestones",
          "Milestone",
          {
            year: f.text("Year", { max: 10 }),
            title: f.text("Title", { max: 80 }),
            description: f.textarea("Description", { max: 240, rows: 2 }),
          },
          { max: 12 },
        ),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "About Wispa",
      heading: "A small senior team that cares about the details.",
      intro:
        "We started Wispa Digital to give startups and SMEs the kind of design and engineering usually reserved for big budgets, without the agency overhead.",
    },
    story: {
      heading: "How we got here",
      body: rt.doc(
        rt.p("Wispa Digital began with a simple idea: growing businesses deserve digital products that are built properly, explained clearly and priced fairly."),
        rt.p("Today we work with founders and marketing teams across the UK and beyond, shipping websites, apps and campaigns that keep working long after launch."),
      ),
      image: null,
    },
    stats: {
      items: [
        { value: "120+", label: "Projects delivered" },
        { value: "8 yrs", label: "Average team experience" },
        { value: "94%", label: "Clients who come back" },
        { value: "24h", label: "Typical reply time" },
      ],
    },
    values: {
      eyebrow: "What we value",
      heading: "Principles we hold ourselves to.",
      items: [
        { title: "Clarity over jargon", description: "Plain language, honest estimates and decisions you understand." },
        { title: "Craft that lasts", description: "Clean code and considered design that are easy to build on." },
        { title: "Outcomes first", description: "We measure success by what changes for your business." },
        { title: "Partnership", description: "We work as an extension of your team, not a vendor." },
      ],
    },
    team: {
      eyebrow: "The team",
      heading: "The people behind the work.",
      intro: "Designers, engineers and marketers who have shipped products for startups and established brands.",
    },
    timeline: {
      eyebrow: "Milestones",
      heading: "Our journey so far.",
      items: [
        { year: "2018", title: "Wispa is founded", description: "Two founders, one laptop each and a first client in retail." },
        { year: "2020", title: "Mobile practice", description: "We add iOS and Android development to the studio." },
        { year: "2023", title: "Growth marketing", description: "SEO and performance marketing join design and engineering." },
        { year: "2025", title: "100th project", description: "A milestone shared with clients who have grown alongside us." },
      ],
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});
