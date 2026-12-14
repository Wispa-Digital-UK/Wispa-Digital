import type { ComponentProps, ReactNode } from "react";
import type { CaseKind } from "@/types/canvas";
import type { ClassNameProps } from "@/types/common";
import type { ImageRef, Metric, RichTextDoc } from "@/types/content";
import type { BlogPost, TeamMember, Technology, Testimonial } from "@/types/models/content";
import type { SectionContent, SectionType } from "@/types/page-builder";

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
  /** The newest post: wider, with a larger title and its excerpt. */
  featured?: boolean;
}

export interface PostMetaProps extends ClassNameProps {
  post: BlogPost;
}

/** A detail page's article, given the route's `[slug]` param. */
export interface SlugArticleProps {
  params: Promise<{ slug: string }>;
}

export type PostArticleProps = SlugArticleProps;

/** The top of a detail page: breadcrumb, a line above the title, the title, its lead and anything under it. */
export interface DetailHeaderProps {
  parent: { href: string; label: string };
  title: string;
  titleId: string;
  meta?: ReactNode;
  lead?: string;
  children?: ReactNode;
}

export interface DetailCoverProps {
  image: ImageRef;
}

export interface TagPillsProps extends ClassNameProps {
  tags: string[];
}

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

export type RevealSectionProps = Omit<ComponentProps<"section">, "ref">;
