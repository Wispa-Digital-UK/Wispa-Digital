import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { UserAvatarProps } from "@/types/ui";

/**
 * A person's profile photo, or their initials on the brand gradient when they haven't added one. The caller's classes
 * set its size and the initials' type size. Decorative: their name is always beside it.
 */
export function UserAvatar({ name, photo, className }: UserAvatarProps) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- a private photo behind a signed-in route, already a small square WebP
    return <img src={photo} alt="" className={cn("shrink-0 rounded-full bg-ink-100 object-cover", className)} />;
  }
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-linear-to-br from-sun-400 to-accent-400 font-semibold text-on-accent", className)} aria-hidden="true">
      {initials(name) || "?"}
    </span>
  );
}
