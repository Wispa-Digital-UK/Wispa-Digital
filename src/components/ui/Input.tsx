import { controlClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { InputProps } from "@/types/ui";

export function Input({ className, ...props }: InputProps) {
  return <input className={cn(controlClasses, "h-10", className)} {...props} />;
}
