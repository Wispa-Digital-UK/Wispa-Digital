import { rt } from "@/lib/rich-text";
import type { EmploymentType, SeedCaseStudy, TechnologyCategory, WorkMode } from "@/types/config";
import type { RichTextDoc } from "@/types/content";

/*
 * Starter content loaded by `npm run db:seed` into empty tables.
 * DRAFT: every item is placeholder copy for Wispa to edit or replace in the admin.
 */

export const seedCaseStudies: SeedCaseStudy[] = [
  {
    slug: "furniture-instore-commerce",
    title: "A faster storefront for a large furniture catalogue",
    clientName: "Furniture Instore",
    summary: "Rebuilding product discovery and checkout for a retailer with thousands of products.",
    challenge: rt.doc(rt.p("Shoppers struggled to find products across a large, growing catalogue, and slow pages were costing sales.")),
    solution: rt.doc(rt.p("We redesigned navigation and filtering, rebuilt product pages for speed and simplified checkout.")),
    results: rt.doc(rt.p("Pages load in under two seconds and more visitors reach checkout.")),
    metrics: [
      { value: "+38%", label: "Conversion rate" },
      { value: "1.8s", label: "Average load time" },
      { value: "-22%", label: "Bounce rate" },
    ],
    tags: ["E-commerce", "Web development", "UX"],
    year: 2025,
    isFeatured: true,
  },
  {
    slug: "sofa-direct-brand-site",
    title: "A confident new digital home for a value sofa brand",
    clientName: "Sofa Direct",
    summary: "A redesign that balances price-led messaging with a premium feel.",
    challenge: rt.doc(rt.p("The old site felt cluttered and didn't reflect the quality of the product.")),
    solution: rt.doc(rt.p("A new visual system, clearer collection pages and a homepage built around best sellers.")),
    results: rt.doc(rt.p("Higher average order value and a site the in-house team can update daily.")),
    metrics: [
      { value: "+24%", label: "Average order value" },
      { value: "2x", label: "Organic traffic" },
    ],
    tags: ["UI/UX design", "Web development"],
    year: 2025,
    isFeatured: true,
  },
  {
    slug: "coventry-mot-centre-bookings",
    title: "Online booking for a busy local garage",
    clientName: "Coventry MOT Centre",
    summary: "Replacing phone-only bookings with a simple online flow and local SEO.",
    challenge: rt.doc(rt.p("Staff spent hours on the phone taking bookings, and the garage was hard to find online.")),
    solution: rt.doc(rt.p("A mobile-first booking flow, automated reminders and a local search campaign.")),
    results: rt.doc(rt.p("Most bookings now arrive online, and the garage ranks in the local map pack.")),
    metrics: [
      { value: "70%", label: "Bookings made online" },
      { value: "Top 3", label: "Local search ranking" },
    ],
    tags: ["Digital marketing", "Web development"],
    year: 2024,
    isFeatured: true,
  },
];

export const seedTeam = [
  { name: "Team member", role: "Founder & Creative Director", bio: "DRAFT: replace with a real bio and photo." },
  { name: "Team member", role: "Lead Engineer", bio: "DRAFT: replace with a real bio and photo." },
  { name: "Team member", role: "Product Designer", bio: "DRAFT: replace with a real bio and photo." },
  { name: "Team member", role: "Growth Marketer", bio: "DRAFT: replace with a real bio and photo." },
];

export const seedTestimonials = [
  {
    quote: "Wispa took the time to understand our business and delivered a site that genuinely moved our numbers.",
    authorName: "DRAFT name",
    authorRole: "Head of E-commerce",
    company: "Furniture Instore",
  },
  {
    quote: "Clear communication, honest advice and a team that cares about the details. We'd hire them again.",
    authorName: "DRAFT name",
    authorRole: "Managing Director",
    company: "Sofa Direct",
  },
  {
    quote: "Online bookings changed how we run the garage. Simple to use and our customers love it.",
    authorName: "DRAFT name",
    authorRole: "Owner",
    company: "Coventry MOT Centre",
  },
];

export const seedTechnologies: Array<{ name: string; category: TechnologyCategory }> = [
  { name: "React", category: "frontend" },
  { name: "Next.js", category: "frontend" },
  { name: "TypeScript", category: "frontend" },
  { name: "Tailwind CSS", category: "frontend" },
  { name: "Node.js", category: "backend" },
  { name: "PostgreSQL", category: "backend" },
  { name: "Supabase", category: "backend" },
  { name: "React Native", category: "mobile" },
  { name: "Expo", category: "mobile" },
  { name: "Swift", category: "mobile" },
  { name: "Vercel", category: "cloud" },
  { name: "AWS", category: "cloud" },
  { name: "Docker", category: "cloud" },
  { name: "Figma", category: "design" },
  { name: "Google Analytics", category: "marketing" },
  { name: "Google Ads", category: "marketing" },
  { name: "Meta Ads", category: "marketing" },
  { name: "Shopify", category: "frontend" },
];

export const seedJobs: Array<{
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  summary: string;
  body: RichTextDoc;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  benefits: string[];
}> = [
  {
    slug: "senior-frontend-engineer",
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "United Kingdom",
    employmentType: "full-time",
    workMode: "remote",
    summary: "Build fast, accessible interfaces with React and Next.js for clients across retail, services and SaaS.",
    body: rt.doc(rt.p("You'll lead the front end of client builds, from the first prototype to launch day, in a small senior team.")),
    responsibilities: ["Lead front-end builds from kickoff to launch", "Work closely with designers on interaction details", "Mentor other engineers"],
    requirements: ["5+ years with React and TypeScript", "Strong eye for performance and accessibility", "Clear written communication"],
    niceToHave: ["Shopify theme or Hydrogen experience", "GSAP or other animation work"],
    benefits: ["Remote-first across the UK", "£1,000 yearly learning budget", "Private health cover"],
  },
  {
    slug: "product-designer",
    title: "Product Designer",
    department: "Design",
    location: "United Kingdom",
    employmentType: "full-time",
    workMode: "hybrid",
    summary: "Shape products end to end, from research and flows to polished UI and design systems.",
    body: rt.doc(rt.p("You'll shape client products end to end, from research and flows to polished UI and design systems.")),
    responsibilities: ["Run discovery and user research", "Design flows, prototypes and UI", "Maintain client design systems in Figma"],
    requirements: ["A portfolio of shipped product work", "Fluent in Figma and design systems", "Comfortable presenting to clients"],
    niceToHave: ["Motion design skills", "E-commerce or Shopify experience"],
    benefits: ["Hybrid working from our UK studio", "£1,000 yearly learning budget", "Private health cover"],
  },
];

export const seedPosts = [
  {
    slug: "how-we-scope-a-website-project",
    title: "How we scope a website project",
    excerpt: "The questions we ask before writing a proposal, and why they save you time and money.",
    tags: ["Process", "Web development"],
    body: rt.doc(
      rt.p("Good projects start with good questions. Here is the checklist we use in every discovery call."),
      rt.h2("1. What does success look like?"),
      rt.p("We agree on measurable goals before we talk about features."),
      rt.h2("2. Who is it for?"),
      rt.p("Knowing your audience shapes every design and content decision."),
    ),
  },
  {
    slug: "core-web-vitals-for-founders",
    title: "Core Web Vitals, explained for founders",
    excerpt: "What Google's speed metrics mean for your business, in plain English.",
    tags: ["Performance", "SEO"],
    body: rt.doc(
      rt.p("Site speed affects both your search ranking and your conversion rate. Here is what to watch."),
      rt.h2("Largest Contentful Paint"),
      rt.p("How quickly the main content appears. Aim for under 2.5 seconds."),
    ),
  },
];
