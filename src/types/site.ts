import type { ComponentProps, ComponentType, ReactNode } from "react";
import type { CaseKind } from "@/types/canvas";
import type { CaseSection, CaseSectionHead, CaseSectionOf, CaseSectionType } from "@/types/case-sections";
import type { ChildrenProps, ClassNameProps } from "@/types/common";
import type { ImageRef, Metric, RichTextDoc, RichTextHeading, VideoRef } from "@/types/content";
import type { BlogPost, CaseStudy, JobOpening, Service, TeamMember, Technology, Testimonial } from "@/types/models/content";
import type { SectionContent, SectionProps, SectionType } from "@/types/page-builder";

export type SiteButtonVariant = "solid" | "ghost";

export type SiteButtonSize = "sm" | "md" | "lg";

export interface SiteButtonStyle {
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
}

/** An anchor whose href is required: internal paths navigate client-side. */
export type SiteLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
};

export type ButtonLinkProps = SiteButtonStyle &
  Omit<ComponentProps<"a">, "href" | "children"> & {
    href: string;
    label: string;
    /** Drift toward the pointer (MotionKit). */
    magnetic?: boolean;
  };

export type SiteButtonProps = SiteButtonStyle & Omit<ComponentProps<"button">, "children"> & { label: string; magnetic?: boolean };

export interface ButtonInnerProps extends SiteButtonStyle {
  label: string;
}

export interface SuccessPopupProps {
  title: string;
  message: string;
  onDone: () => void;
}

export interface RollProps {
  text: string;
}

export type EyebrowProps = Omit<ComponentProps<"p">, "children"> & {
  /** The section number, or an icon, shown in the outlined pill. */
  n: ReactNode;
  children: string;
};

export interface SectionHeadProps extends ClassNameProps {
  n: ReactNode;
  label: string;
  title: ReactNode;
  titleId?: string;
  /** Right-hand column: usually a lead paragraph, sometimes controls. */
  children?: ReactNode;
}

export type ArrowDir = "ne" | "e" | "s" | "w";

export interface ServiceMenuItem {
  slug: string;
  title: string;
  text: string;
  /** Shown as the speciality instead of a numbered department. */
  speciality?: boolean;
}

export interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

export interface ServiceMenuCardProps {
  item: ServiceMenuItem;
  n: number;
}

export interface ArrowProps {
  dir?: ArrowDir;
}

export type TextLinkProps = Omit<ComponentProps<"a">, "href" | "children"> & {
  href: string;
  label: string;
  /** Direction of the trailing arrow, or false for none. */
  arrow?: ArrowDir | false;
  /** Roll the letters on hover. Off for long plain-text links such as email addresses in copy. */
  roll?: boolean;
};

export interface MarqueeProps extends ClassNameProps {
  items: string[];
  speed?: number;
  render?: (s: string) => ReactNode;
}

export type MarqueeSetProps = Pick<MarqueeProps, "items" | "render"> & {
  /** Which copy of the strip this is. Only the first, "a", is read out. */
  copy: string;
};

export interface CaseArtProps {
  kind: CaseKind;
  active: boolean;
}

export interface AccentProps {
  /** Text in which `*words*` take the accent colour. */
  text: string;
}

/** One word of an accent-marked heading, for headings that animate word by word. */
export interface AccentWord {
  word: string;
  accent: boolean;
}

// --- Blog ----------------------------------------------------------------------

export interface RichTextProps extends ClassNameProps {
  doc: RichTextDoc;
}

export interface PostCardProps {
  post: BlogPost;
  /** The department it files under (or its first tag): the word on its artwork and the first item of its meta line. */
  category: string | null;
  /** The newest post on the blog hub: the full width, artwork beside the copy, with an h2 title. */
  feature?: boolean;
}

export type BlogIndexGridProps = SectionProps<"blogIndex"> & {
  posts: BlogPost[];
  /** The departments under Services, which the posts are filtered by. */
  departments: CaseFilter[];
};

/** A post page's body: "On this page" and sharing beside the article, then a link to its department. */
export interface PostBodyProps {
  post: BlogPost;
  headings: RichTextHeading[];
  /** The service the post files under, when its category names one. */
  department: CaseFilter | null;
}

/** The foot of a post: related posts, or a way back to the blog when there are none. */
export interface PostMoreProps {
  n: string;
  posts: BlogPost[];
  departments: CaseFilter[];
}

/** A detail page's article, given the route's `[slug]` param. */
export interface SlugArticleProps {
  params: Promise<{ slug: string }>;
}

export type PostArticleProps = SlugArticleProps;

/** A numbered section of a service page, built from the service itself. */
export interface ServiceSectionProps {
  n: string;
  service: Service;
}

export interface ServiceWorkProps extends ServiceSectionProps {
  cases: CaseStudy[];
}

export interface ServiceLinksProps extends ServiceSectionProps {
  /** Every published service, in menu order. */
  services: Service[];
}

/** A case study as a card linking to its page, on the case-studies hub and the service pages. */
export interface CaseCardProps {
  item: CaseStudy;
  /** Media beside the copy, with a larger h2 title: the "next case study" card. */
  wide?: boolean;
}

/** A card's visual: its animated art, the Interior Shop Fitters poster or the cover image. */
export interface CaseMediaProps {
  item: Pick<CaseStudy, "art" | "cover">;
  /** Animate the art (while the card is hovered or focused). */
  active: boolean;
  /** Play Interior Shop Fitters' film rather than show its still: the case study's own hero. */
  film?: boolean;
}

/** A department a case study involved, linked to its service page when one has that name. */
export interface CaseDepartment {
  label: string;
  href: string | null;
}

/** One written part of a case study's story (challenge, solution, results). */
export interface CaseChapter {
  title: string;
  doc: RichTextDoc;
}

/** The parts of a case study's written story: numbers, challenge / solution / results and gallery. */
export interface CaseExtrasProps {
  item: CaseStudy;
  chapters: CaseChapter[];
}

/** The top of a case study page: headline, lead and actions, then the hero film beside its caption and facts. */
export interface CaseHeroProps {
  item: CaseStudy;
  departments: CaseDepartment[];
  /** The first band below the hero, for "See the work"; none when the page has no bands. */
  workHref: string | null;
}

export interface CaseHeroMediaProps {
  item: CaseStudy;
}

export interface CaseFactsProps extends ClassNameProps {
  item: CaseStudy;
  departments: CaseDepartment[];
}

export interface CaseDepartmentTagsProps extends ClassNameProps {
  departments: CaseDepartment[];
}

/** A small accent label led by a short rule, e.g. "— Fig. 01 — Homepage". */
export interface CaseRuleLabelProps extends ChildrenProps, ClassNameProps {
  as?: "p" | "span";
}

/** One numbered band of a case study page: its head, then its chapters. */
export interface CaseBandProps extends ChildrenProps {
  id: string;
  n: string;
  head: CaseSectionHead;
}

/** The head of a panel beside media: rule label, heading, text. */
export interface CaseAsideHeadProps {
  label: string;
  title: string;
  text: string;
}

export interface CaseNumberedListProps extends ClassNameProps {
  items: string[];
  /** `lg` for the deliverables list. */
  size?: "md" | "lg";
  /** Defaults to two columns when there are more than five items. */
  columns?: 1 | 2;
  label?: string;
}

/** A rounded media frame of a set shape: the image, given children (a film), or a placeholder of the same shape. */
export interface CaseFrameProps extends ClassNameProps, Partial<ChildrenProps> {
  image?: ImageRef | null;
  /** A CSS aspect ratio, e.g. "16/9". */
  ratio: string;
  sizes: string;
  preload?: boolean;
  /** What the placeholder says it is waiting for, e.g. "Image" or "Showreel". */
  placeholder?: string;
  /** Open as it scrolls in (CaseMotion). Off for frames inside a larger animated frame. Defaults to on. */
  reveal?: boolean;
}

export interface CaseCaptionProps extends ChildrenProps, ClassNameProps {}

export interface CaseSectionBodyProps {
  section: CaseSection;
}

/** A chapter component receives its own type's values. */
export interface CaseSectionComponentProps<T extends CaseSectionType> {
  settings: CaseSectionOf<T>["settings"];
}

export type CaseSwatch = CaseSectionOf<"split">["settings"]["swatches"][number];

export type CaseTypeface = CaseSectionOf<"split">["settings"]["typefaces"][number];

export interface CaseSwatchesProps {
  swatches: CaseSwatch[];
}

export interface CaseTypefacesProps {
  typefaces: CaseTypeface[];
}

export interface CaseCompareSliderProps {
  before: ImageRef | null;
  after: ImageRef | null;
  beforeLabel: string;
  afterLabel: string;
}

export interface CaseShowreelProps {
  video: VideoRef | null;
}

/** A case study page laid out from data already fetched: the view half of CaseStudyArticle. */
export interface CaseStudyLayoutProps {
  item: CaseStudy;
  departments: CaseDepartment[];
  /** The case study after this one, or null when it is the only one. */
  next: CaseStudy | null;
  /** The Case studies page's contact band. */
  contact: SectionContent<"contact">;
  /** Wraps each section; the customizer's preview uses it to outline and select sections. */
  frame?: ComponentType<{ id: string; children: ReactNode }>;
}

/** "What we made": the deliverables beside the departments and a call to action. */
export interface CaseDeliverablesProps {
  n: string;
  item: CaseStudy;
  departments: CaseDepartment[];
}

export interface CaseNextProps {
  n: string;
  item: CaseStudy;
}

/** A department the case-studies hub and the blog filter by, with its service page. */
export interface CaseFilter {
  label: string;
  href: string;
}

/** One filter pill: its name and how many items it shows. */
export interface FilterOption {
  label: string;
  count: number;
}

export interface FilterPillsProps {
  /** Names the group for screen readers, e.g. "Filter articles by department". */
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}

/** A featured card's place on the hub: the full-width first one, one of a pair, or a last one left without a pair. */
export type CaseFeatureLayout = "lead" | "half" | "split";

/** One of the case-studies hub's featured case studies: its film over the client, engagement, title and departments. */
export interface CaseFeatureProps {
  item: SectionContent<"caseIndex">["cases"][number];
  /** The client's published case study, which the card opens. */
  study: CaseStudy | null;
  layout: CaseFeatureLayout;
}

/** The case-studies hub with the published case studies it links to. */
export interface CaseIndexViewProps {
  n: string;
  content: SectionContent<"caseIndex">;
  cases: CaseStudy[];
}

/** The hub's case studies: the published one behind each featured card, in card order, and the others shown as cards. */
export interface CaseIndexEntries {
  featured: Array<CaseStudy | null>;
  others: CaseStudy[];
}

/** The outlined note under the featured case study, with its button. */
export type CaseNoteProps = Pick<SectionContent<"caseIndex">, "noteTitle" | "noteText" | "noteLabel" | "noteHref">;

/** A boxed "nothing here yet" message with an outlined mark behind it and actions under it. */
export interface EmptyStateProps {
  title: ReactNode;
  text: string;
  /** The large outlined character in the corner. */
  mark?: string;
  /** The whole section is empty: the title becomes the section's h2, at a larger size. */
  wide?: boolean;
  titleId?: string;
  children?: ReactNode;
}

/** A button styled as an underlined text link. */
export type TextButtonProps = Omit<ComponentProps<"button">, "children"> & {
  label: string;
};

export interface ServiceRelatedCardProps {
  service: Service;
  n: string;
}

export interface ServiceNeighbours {
  prev: Service;
  next: Service;
}

export interface LightProps extends ChildrenProps {
  /** The band opens the page, so the nav starts on its light palette before any script runs. */
  top?: boolean;
}

export interface CrumbLink {
  href: string;
  label: string;
}

export type BreadcrumbProps = ComponentProps<"nav"> & {
  /** A page between home and this one, e.g. Careers above a job. */
  parent?: CrumbLink;
  current: string;
};

export type PageHeroProps = SectionProps<"pageHero"> & {
  /** A page between home and this one in the breadcrumb, e.g. Services above a service. */
  parent?: CrumbLink;
  /** The number in the label's pill. */
  index?: string;
  /** Shown in place of the page's generative canvas, e.g. a case study's artwork. */
  visual?: ReactNode;
  /** A smaller headline, for long titles. */
  compact?: boolean;
};

export interface CaseStudyChapterProps {
  n: string;
  title: string;
  doc: RichTextDoc;
}

export interface CaseStudyMetricsProps {
  metrics: Metric[];
}

export interface CaseStudyGalleryProps {
  images: ImageRef[];
}

export interface StructuredDataProps {
  /** "site" for the entries every page carries (plus the WebSite entry), or "page:<key>". */
  target: string;
}

/** The list inside a team, testimonial or tech-stack section, once there is something to show. */
interface CollectionSectionProps<T extends SectionType> {
  n: string;
  content: SectionContent<T>;
}

export interface TeamGridProps extends CollectionSectionProps<"team"> {
  members: TeamMember[];
}

export interface TestimonialGridProps extends CollectionSectionProps<"testimonials"> {
  items: Testimonial[];
}

export interface TechStackListProps extends CollectionSectionProps<"techStack"> {
  items: Technology[];
}

export type RevealSectionProps = Omit<ComponentProps<"section">, "ref"> & {
  /** Split the first h2 into lines as it reveals. Off when that h2 is inside a card. */
  split?: boolean;
};

// --- Careers -------------------------------------------------------------------

/** What a job's card needs; the Careers page sends only this much of each opening to the browser. */
export type JobListing = Pick<JobOpening, "id" | "slug" | "title" | "department" | "location" | "employmentType" | "workMode" | "salaryRange" | "summary">;

export interface JobCardProps {
  job: JobListing;
}

export interface JobBadgeProps {
  label: string;
  /** Colour classes: a department's tone, or one of `jobBadgeTones`. */
  tone: string;
}

export type OpeningsGridProps = SectionProps<"openings"> & {
  jobs: JobListing[];
};

export interface JobProps {
  job: JobOpening;
}

/** A job page's body and its sidebar, which shares the page's full address. */
export interface JobOverviewProps extends JobProps {
  url: string;
}

export interface PrivacySectionProps {
  title: string;
  paragraphs: readonly string[];
}

export interface JobListProps {
  title: string;
  items: string[];
}

export interface JobShareProps {
  url: string;
  title: string;
}

/** The foot of a job page: other openings, those in the same department first. */
export interface JobRelatedProps extends JobProps {
  n: string;
  jobs: JobOpening[];
}
