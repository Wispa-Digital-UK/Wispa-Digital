import { definePage, f, seoGroup } from "@/lib/page-fields";

// DRAFT: placeholder copy for Wispa to confirm.

const heroGroup = {
  title: "Hero",
  fields: {
    eyebrow: f.text("Eyebrow", { max: 40 }),
    heading: f.textarea("Heading", { max: 120, rows: 2 }),
    intro: f.textarea("Intro", { max: 320, rows: 3 }),
  },
};

export const servicesPage = definePage({
  key: "services",
  title: "Services",
  path: "/services",
  description: "Services list page and the shared headings on each service page.",
  groups: {
    hero: heroGroup,
    detail: {
      title: "Service detail pages",
      fields: {
        deliverablesHeading: f.text("Deliverables heading", { max: 60 }),
        relatedWorkHeading: f.text("Related work heading", { max: 60 }),
        ctaHeading: f.text("Call to action heading", { max: 100 }),
        ctaBody: f.textarea("Call to action body", { max: 240, rows: 2 }),
        ctaLabel: f.text("Call to action button", { max: 30 }),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Services",
      heading: "Everything you need to launch and grow online.",
      intro: "Pick one service or bring us in end to end. Either way you work with the same senior team.",
    },
    detail: {
      deliverablesHeading: "What you get",
      relatedWorkHeading: "Related work",
      ctaHeading: "Let's talk about your project",
      ctaBody: "Share a few details and we'll come back with ideas, a rough timeline and a budget range.",
      ctaLabel: "Get in touch",
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const workPage = definePage({
  key: "work",
  title: "Work",
  path: "/work",
  description: "Case studies grid and the section headings on each case study.",
  groups: {
    hero: heroGroup,
    detail: {
      title: "Case study pages",
      fields: {
        challengeHeading: f.text("Challenge heading", { max: 40 }),
        solutionHeading: f.text("Solution heading", { max: 40 }),
        resultsHeading: f.text("Results heading", { max: 40 }),
        galleryHeading: f.text("Gallery heading", { max: 40 }),
        nextLabel: f.text("Next case study label", { max: 40 }),
      },
    },
    empty: {
      title: "Empty state",
      fields: { text: f.text("Shown when no case studies match", { max: 120 }) },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Our work",
      heading: "Products and campaigns we are proud of.",
      intro: "Every project starts with a business problem. Here is how we solved a few of them.",
    },
    detail: {
      challengeHeading: "The challenge",
      solutionHeading: "Our approach",
      resultsHeading: "The results",
      galleryHeading: "Gallery",
      nextLabel: "Next case study",
    },
    empty: { text: "No case studies match that filter yet." },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const technologiesPage = definePage({
  key: "technologies",
  title: "Technologies",
  path: "/technologies",
  description: "Intro copy for the technology stack page.",
  groups: {
    hero: heroGroup,
    note: {
      title: "Closing note",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        body: f.textarea("Body", { max: 300, rows: 2 }),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Technologies",
      heading: "The stack behind our work.",
      intro: "Proven, well-supported tools that keep your product fast, secure and easy to maintain.",
    },
    note: {
      heading: "Already have a stack?",
      body: "We are happy to work with your existing technology and team. Tell us what you use.",
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const careersPage = definePage({
  key: "careers",
  title: "Careers",
  path: "/careers",
  description: "Careers intro, perks, open roles heading and application form copy.",
  groups: {
    hero: heroGroup,
    perks: {
      title: "Perks",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        items: f.list(
          "Perks",
          "Perk",
          { title: f.text("Title", { max: 50 }), description: f.textarea("Description", { max: 200, rows: 2 }) },
          { max: 8 },
        ),
      },
    },
    roles: {
      title: "Open roles",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        emptyText: f.textarea("Shown when no roles are open", { max: 240, rows: 2 }),
      },
    },
    application: {
      title: "Application form",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        intro: f.textarea("Intro", { max: 240, rows: 2 }),
        successMessage: f.textarea("Success message", { max: 240, rows: 2 }),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Careers",
      heading: "Do the best work of your career with us.",
      intro: "We are a small team that values craft, kindness and shipping things that matter.",
    },
    perks: {
      heading: "Why Wispa",
      items: [
        { title: "Flexible hours", description: "Work when you do your best thinking, with a few shared core hours." },
        { title: "Remote friendly", description: "Work from home, our studio, or a mix of both." },
        { title: "Learning budget", description: "An annual budget for courses, books and conferences." },
        { title: "Real ownership", description: "Small teams mean your decisions ship." },
      ],
    },
    roles: {
      heading: "Open roles",
      emptyText: "No open roles right now. Send your CV to our contact address and we'll keep it on file.",
    },
    application: {
      heading: "Apply for this role",
      intro: "Tell us a little about yourself. We read every application.",
      successMessage: "Thanks for applying. We'll be in touch within a week.",
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const blogPage = definePage({
  key: "blog",
  title: "Blog",
  path: "/blog",
  description: "Blog list intro and empty state.",
  groups: {
    hero: heroGroup,
    empty: {
      title: "Empty state",
      fields: { text: f.text("Shown when there are no posts", { max: 120 }) },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Insights",
      heading: "Notes on design, engineering and growth.",
      intro: "Practical lessons from the projects we ship.",
    },
    empty: { text: "No posts yet. Check back soon." },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const contactPage = definePage({
  key: "contact",
  title: "Contact",
  path: "/contact",
  description: "Contact page intro, form copy and details panel.",
  groups: {
    hero: heroGroup,
    form: {
      title: "Enquiry form",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        serviceLabel: f.text("Service field label", { max: 60 }),
        submitLabel: f.text("Submit button label", { max: 30 }),
        successMessage: f.textarea("Success message", { max: 240, rows: 2 }),
      },
    },
    details: {
      title: "Details panel",
      description: "Email, phone and address come from Site Settings.",
      fields: {
        heading: f.text("Heading", { max: 100 }),
        availability: f.text("Availability line", { max: 120 }),
      },
    },
    seo: seoGroup,
  },
  defaults: {
    hero: {
      eyebrow: "Contact",
      heading: "Let's build something great together.",
      intro: "Tell us about your project. We reply within one working day.",
    },
    form: {
      heading: "Project enquiry",
      serviceLabel: "What can we help with?",
      submitLabel: "Send enquiry",
      successMessage: "Thanks, your message is on its way. We'll reply within one working day.",
    },
    details: {
      heading: "Prefer to talk?",
      availability: "Monday to Friday, 9:00–17:30 (UK time)",
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});
