import type { ReactNode } from "react";

export interface ClassNameProps {
  className?: string;
}

export interface ChildrenProps {
  children: ReactNode;
}

export interface SelectOption {
  value: string;
  label: string;
}

export type MoveDirection = "up" | "down";
