import type { PageKey } from "@/types/page-builder";

/** Thumbnails for the admin Pages list. Placeholders for now: swap each file in public/images/pages for the real image. */
export const pageThumbnails: Record<PageKey, string> = {
  home: "/images/pages/home.webp",
  about: "/images/pages/about.webp",
  services: "/images/pages/services.webp",
  work: "/images/pages/work.webp",
  blog: "/images/pages/blog.webp",
  careers: "/images/pages/careers.webp",
  contact: "/images/pages/contact.webp",
};
