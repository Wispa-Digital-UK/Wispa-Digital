/* The site's main navigation, shared by the nav bar and the footer. Page copy lives in the page
   editor (src/config/sections holds each section's default text). */

import type { ServiceMenuItem } from "@/types/site";

export const nav = [
  { href: "/services", label: "Services" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/about", label: "About" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

/** The footer lists everything in the main nav, plus pages that don't need a place in the header. */
export const footerNav = [...nav, { href: "/blog", label: "Blog" }];

/** The services mega menu: the five departments, then the speciality. */
export const serviceMenu: ServiceMenuItem[] = [
  { slug: "design", title: "Design", text: "Social, product, video and AI-assisted creative." },
  { slug: "development", title: "Development", text: "Custom builds and Shopify commerce." },
  { slug: "content", title: "Content", text: "Copy, campaigns and always-on content." },
  { slug: "seo", title: "SEO", text: "Technical, content and local search." },
  { slug: "ai", title: "AI", text: "Agents, automation and creative AI." },
  { slug: "shopify", title: "Shopify", text: "Custom themes and apps, built as one system.", speciality: true },
];
