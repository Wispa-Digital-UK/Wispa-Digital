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
  seoTitle: "Wispa Digital | Web, mobile, design and digital marketing",
  seoDescription:
    "Wispa Digital designs and builds websites, mobile apps and campaigns for startups and growing businesses.",
  ogImage: null as ImageRef | null,
  announcementEnabled: false,
  announcementText: "",
  announcementHref: "",
};

export type SiteSettingsValues = typeof siteDefaults;

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
