import { MapPin, Phone, Video } from "lucide-react";
import { modeOf } from "@/lib/interviews";
import type { InterviewPlaceIconProps } from "@/types/hiring";

const icons = { video: Video, phone: Phone, on_site: MapPin };

/** A camera, a phone or a pin, for how an interview happens. */
export function InterviewPlaceIcon({ provider, className }: InterviewPlaceIconProps) {
  const Icon = icons[modeOf(provider)];
  return <Icon className={className} aria-hidden="true" />;
}
