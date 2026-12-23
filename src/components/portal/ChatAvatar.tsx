import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";
import type { ChatAvatarProps } from "@/types/portal";

/** Someone in a conversation: their photo or initials, and for the Wispa team a small teal "W" on the corner. */
export function ChatAvatar({ name, photo, staff, className }: ChatAvatarProps) {
  return (
    <span className="relative shrink-0">
      <UserAvatar name={name} photo={photo} className={cn("ring-2 ring-card", className)} />
      {staff ? (
        <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-night font-display text-[9px] font-bold text-teal-300 ring-2 ring-card" aria-hidden="true">
          W
        </span>
      ) : null}
    </span>
  );
}
