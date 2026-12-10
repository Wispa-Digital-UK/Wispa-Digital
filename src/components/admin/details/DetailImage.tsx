"use client";

import { EmptyValue } from "@/components/admin/details/EmptyValue";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { cn } from "@/lib/utils";
import type { DetailImageProps } from "@/types/admin";

/** A larger preview of a record's image in the details view. */
export function DetailImage({ src, shape = "square" }: DetailImageProps) {
  if (!src) return <EmptyValue />;
  return <MediaThumb src={src} alt="" sizes="96px" className={cn("size-24", shape === "circle" ? "rounded-full" : "rounded-xl")} />;
}
