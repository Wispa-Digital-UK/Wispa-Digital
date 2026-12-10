import { robotsText } from "@/lib/robots";
import type { RobotsPreviewProps } from "@/types/admin";

/** The saved robots.txt, as crawlers read it. */
export function RobotsPreview({ seo }: RobotsPreviewProps) {
  return (
    <pre className="max-h-72 overflow-auto bg-night px-5 py-4 font-mono text-[12px] leading-relaxed whitespace-pre text-white/85">
      {robotsText(seo)}
    </pre>
  );
}
