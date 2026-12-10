import type { ImageRef, SocialLink } from "@/types/content";

/**
 * Fallback site settings, used until an admin saves Site Settings and as the
 * seed values. DRAFT: contact details are placeholders.
 */
export const siteDefaults = {
  siteName: "Wispa Digital",
  logo: null as ImageRef | null,
  favicon: null as ImageRef | null,
  contactEmail: "hello@wispadigital.com",
  contactPhone: "",
  address: "",
  socialLinks: [] as SocialLink[],
  seoTitle: "Wispa Digital — Strategy, design, technology and AI",
  seoDescription:
    "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.",
  ogImage: null as ImageRef | null,
  /** Page titles are shown as this, with %s replaced by the page's own title. */
  titleTemplate: "%s — Wispa Digital",
  robotsIndex: true,
  twitterHandle: "",
  googleSiteVerification: "",
  announcementEnabled: false,
  announcementText: "",
  announcementHref: "",
};

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
