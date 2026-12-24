"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { useFieldError } from "@/hooks/useFieldError";
import { cn } from "@/lib/utils";
import type { RatingInputProps } from "@/types/hiring";

/** Five stars as radio buttons named `rating`, so the keyboard and screen readers work as they do for any choice. */
export function RatingInput({ defaultValue }: RatingInputProps) {
  const [value, setValue] = useState(defaultValue);
  const error = useFieldError("rating");
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-ink-800">
        Rating
        <span className="ml-0.5 text-danger-600" aria-hidden="true">
          *
        </span>
      </legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className="cursor-pointer rounded-md p-1 has-focus-visible:outline-2 has-focus-visible:outline-accent-500">
            <input type="radio" name="rating" value={star} checked={value === star} onChange={() => setValue(star)} className="sr-only" />
            <Star className={cn("size-6", star <= value ? "fill-current text-sun-600" : "text-ink-300")} aria-hidden="true" />
            <span className="sr-only">{star} out of 5</span>
          </label>
        ))}
      </div>
      {error ? (
        <p className="mt-1 text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
