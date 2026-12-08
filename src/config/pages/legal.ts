import { definePage, f, seoGroup } from "@/lib/page-fields";
import { rt } from "@/lib/rich-text";

// DRAFT: placeholder legal text. Have it reviewed before launch.

const legalGroups = {
  content: {
    title: "Content",
    fields: {
      heading: f.text("Heading", { max: 80 }),
      lastUpdated: f.text("Last updated", { max: 40, help: "Shown under the heading, e.g. 7 December 2026." }),
      body: f.richtext("Body"),
    },
  },
  seo: seoGroup,
};

export const privacyPage = definePage({
  key: "privacy",
  title: "Privacy Policy",
  path: "/privacy",
  description: "The full privacy policy text.",
  groups: legalGroups,
  defaults: {
    content: {
      heading: "Privacy Policy",
      lastUpdated: "7 December 2026",
      body: rt.doc(
        rt.p("This policy explains what personal data Wispa Digital collects through this website and how we use it."),
        rt.h2("What we collect"),
        rt.ul([
          "Details you send us through the contact or job application forms (name, email, message, CV).",
          "Basic technical data such as browser type, used to keep the site secure.",
        ]),
        rt.h2("How we use it"),
        rt.p("We use your details only to reply to your enquiry or assess your application. We never sell your data."),
        rt.h2("How long we keep it"),
        rt.p("Enquiries are kept for up to 24 months. Applications are kept for up to 12 months unless you ask us to delete them sooner."),
        rt.h2("Your rights"),
        rt.p("You can ask to see, correct or delete your data at any time by contacting us."),
      ),
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});

export const termsPage = definePage({
  key: "terms",
  title: "Terms of Service",
  path: "/terms",
  description: "The full terms of service text.",
  groups: legalGroups,
  defaults: {
    content: {
      heading: "Terms of Service",
      lastUpdated: "7 December 2026",
      body: rt.doc(
        rt.p("These terms apply to your use of the Wispa Digital website."),
        rt.h2("Use of this site"),
        rt.p("You may browse and share content from this site for personal, non-commercial use."),
        rt.h2("Intellectual property"),
        rt.p("Unless stated otherwise, all content on this site belongs to Wispa Digital or our clients and is shown with permission."),
        rt.h2("Liability"),
        rt.p("We work hard to keep information accurate, but the site is provided as is, without warranties."),
        rt.h2("Contact"),
        rt.p("Questions about these terms? Get in touch through our contact page."),
      ),
    },
    seo: { metaTitle: "", metaDescription: "", ogImage: null },
  },
});
