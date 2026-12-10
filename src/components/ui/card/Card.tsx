import { cn } from "@/lib/utils";
import type { CardProps } from "@/types/ui";

export function Card({ className, ...props }: CardProps) {
  return <div className={cn("rounded-card border border-line bg-card shadow-soft", className)} {...props} />;
}
