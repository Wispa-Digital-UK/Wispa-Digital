"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setApplicationRatingAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { cn } from "@/lib/utils";
import type { RatingStarsProps } from "@/types/admin";

const STARS = [1, 2, 3, 4, 5];

/** A 1–5 rating for the team's own shortlisting. Picking the current rating again clears it. */
export function RatingStars({ applicationId, rating }: RatingStarsProps) {
  const router = useRouter();
  const [current, setCurrent] = useOptimistic(rating);
  const [hover, setHover] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = hover ?? current ?? 0;

  const pick = (value: number) =>
    startTransition(async () => {
      const next = value === current ? null : value;
      setCurrent(next);
      await setApplicationRatingAction(applicationId, next);
      router.refresh();
    });

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-ink-500" id={`rating-${applicationId}`}>
        Rating
      </p>
      <div role="group" aria-labelledby={`rating-${applicationId}`} className="flex items-center gap-0.5" onPointerLeave={() => setHover(null)}>
        {STARS.map((value) => (
          <button
            key={value}
            type="button"
            disabled={pending}
            aria-pressed={current === value}
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            onPointerEnter={() => setHover(value)}
            onClick={() => pick(value)}
            className="grid size-8 place-items-center rounded-lg transition-transform duration-150 hover:scale-110 focus-visible:outline-offset-0"
          >
            <Star
              className={cn("size-5 transition-colors duration-150", value <= shown ? "fill-sun-400 text-sun-500" : "text-ink-200")}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        ))}
        <span className="ml-2 text-xs text-ink-500 tabular-nums">{current ? `${current} / 5` : "Not rated"}</span>
      </div>
    </div>
  );
}
