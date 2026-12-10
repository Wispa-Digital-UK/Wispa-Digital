import type Link from "next/link";
import type { ComponentProps, ReactNode, Ref } from "react";
import type { ChildrenProps, ClassNameProps } from "@/types/common";
import type { ImageRef } from "@/types/content";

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
  priority?: boolean;
  /** Override the stored alt, e.g. "" for decorative use. */
  alt?: string;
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
