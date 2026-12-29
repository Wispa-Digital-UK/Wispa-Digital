import { Badge } from "@/components/ui/Badge";
import { suggestions } from "@/config/scoring";
import { suggestionText } from "@/lib/cv-match";
import type { SuggestionBadgeProps } from "@/types/scoring";

/** What the score suggests, in words and colour. Nothing when nothing is suggested. */
export function SuggestionBadge({ suggestion, className }: SuggestionBadgeProps) {
  if (!suggestion) return null;
  return (
    <Badge tone={suggestions[suggestion].tone} className={className}>
      {suggestionText(suggestion)}
    </Badge>
  );
}
