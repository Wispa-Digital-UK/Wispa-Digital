import type Link from "next/link";
import type { ComponentProps, ReactNode, Ref } from "react";
import type { ChildrenProps, ClassNameProps, DateInput, DateStyle } from "@/types/common";
import type { ImageRef, VideoRef } from "@/types/content";
import type { LivePulse } from "@/types/services";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps extends ClassNameProps, ChildrenProps {
  tone?: BadgeTone;
  /** Leading status dot in the tone's colour. */
  dot?: boolean;
}

/** Colour scheme of the brand marks: "dark" sits on dark backgrounds, "light" on light ones. */
export type BrandTone = "dark" | "light";

export interface LogoProps extends ClassNameProps {
  name?: string;
  tone?: BrandTone;
  /** Classes for the name beside the mark, e.g. to hide it in a narrow sidebar. */
  labelClassName?: string;
}

export interface WordmarkProps extends ClassNameProps {
  tone?: BrandTone;
}

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "dark";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export interface LinkButtonProps extends ComponentProps<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** Card and CardBody: plain divs with the card styling. */
export type CardProps = ComponentProps<"div">;

export interface CardHeaderProps extends ClassNameProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export interface CmsImageProps extends ClassNameProps {
  image: ImageRef;
  /** Fill the parent (which must be `relative`) instead of using intrinsic size. */
  fill?: boolean;
  sizes?: string;
  /** Above-the-fold images only (the LCP image): loads eagerly with high priority. */
  preload?: boolean;
  /** Override the stored alt, e.g. "" for decorative use. */
  alt?: string;
}

/** `player` shows controls and loads nothing until played; `ambient` is a muted loop that plays only while on screen. */
export type VideoMode = "player" | "ambient";

export interface CmsVideoProps extends ClassNameProps {
  video: VideoRef;
  mode?: VideoMode;
}

export interface AmbientVideoProps extends ClassNameProps {
  src: string;
  type: string;
  poster?: string;
  title: string;
  /** How much to download before it scrolls into view. Defaults to "none"; "auto" buffers it with the page so it plays at once. */
  preload?: "none" | "metadata" | "auto";
}

export interface LoopVideoProps extends ClassNameProps {
  video: VideoRef;
  /** How much to download before it scrolls into view; "auto" for a film above the fold. */
  preload?: "none" | "metadata" | "auto";
}

export interface YouTubeFacadeProps extends ClassNameProps {
  id: string;
  title: string;
  /** A poster picked in the CMS; YouTube's own thumbnail otherwise. */
  poster?: string;
}

export interface ImagePropsOptions extends ClassNameProps {
  src: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  fill?: boolean;
  sizes?: string;
  preload?: boolean;
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export interface FormFieldProps extends ClassNameProps, ChildrenProps {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
}

export type InputProps = ComponentProps<"input">;

export type TextareaProps = ComponentProps<"textarea">;

export type SelectProps = ComponentProps<"select">;

/** Checkbox and Switch: an input whose type is always "checkbox". */
export type CheckboxProps = Omit<InputProps, "type">;

export interface ModalProps extends ChildrenProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl";
  footer?: ReactNode;
  /** Optional icon tile beside the title. */
  icon?: ReactNode;
  /** Optional small caps line above the title, e.g. "Enquiry details". */
  eyebrow?: string;
}

/** A piece of a message: plain text, or a web address when it has somewhere to lead. */
export interface TextPart {
  text: string;
  href?: string;
}

export interface LinkedTextProps {
  text: string;
}

export interface ChatPictureProps {
  /** The signed-in route that serves the file. */
  href: string;
  filename: string;
  size: number;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** Builds the href for a page number, keeping other filters. */
  hrefFor: (page: number) => string;
}

/** One slot in a pager: a page number, or a gap ("…") between distant pages. */
export type PageItem = number | "gap";

export interface TableProps extends ComponentProps<"table"> {
  /** Ref to the sideways-scrolling box around the table. */
  wrapperRef?: Ref<HTMLDivElement>;
}

export type THeadProps = ComponentProps<"thead">;

export type THProps = ComponentProps<"th">;

export type TRProps = ComponentProps<"tr">;

export type TDProps = ComponentProps<"td">;

/** "message" is something new from someone (a message, a booking…), shown with its title and a link to open it. */
export type ToastTone = "success" | "error" | "info" | "message";

/** A toast's optional heading and where clicking it goes. */
/** Something to do about a toast: a link to open, or a function to run. */
export type ToastAction = { label: string; href: string } | { label: string; onSelect: () => void };

export interface ToastExtra {
  title?: string;
  href?: string;
  actions?: ToastAction[];
}

export interface Toast extends ToastExtra {
  id: number;
  tone: ToastTone;
  message: string;
  /** Milliseconds it stays, counted while nobody points at it. */
  stay: number;
}

/** Shows a short message in the corner; errors and news stay a little longer. */
export type ShowToast = (message: string, tone?: ToastTone, extra?: ToastExtra) => void;

export interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: number) => void;
}

/** A shell's live updates: `pulse` answers a short fingerprint of what's new, which changes when something arrives. */
export interface LiveUpdatesProps {
  pulse: () => Promise<LivePulse>;
}

export interface UserAvatarProps extends ClassNameProps {
  name: string;
  /** The photo's address; without one, their initials show instead. */
  photo: string | null;
}

export interface LocalTimeProps extends ClassNameProps {
  value: DateInput | null | undefined;
  /** How it reads; "relative" is "5 minutes ago", and the date and time after a week. */
  format?: DateStyle | "relative";
  /** Adds the zone's name, "(PKT)": meeting times always do. */
  withZone?: boolean;
}

export interface ShowMoreListProps extends ClassNameProps {
  /** The rows, rendered on the server, newest first; each keeps its own key. */
  items: ReactNode[];
  /** How many show before the button. */
  initial?: number;
  /** What the rows are, for the button: "Show 12 more emails". */
  noun: string;
  /** The list's element: ol for a timeline. */
  as?: "ol" | "ul";
  /** Classes for the strip holding the button, e.g. the card's padding when the list sits flush in a card. */
  footerClassName?: string;
}
