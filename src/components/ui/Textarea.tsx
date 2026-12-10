import { controlClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { TextareaProps } from "@/types/ui";

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  return <textarea rows={rows} className={cn(controlClasses, "py-2 leading-6", className)} {...props} />;
}
