import { cn } from "@/lib/utils";
import type { CardProps } from "@/types/ui";

export function CardBody({ className, ...props }: CardProps) {
  return <div className={cn("p-5", className)} {...props} />;
}
