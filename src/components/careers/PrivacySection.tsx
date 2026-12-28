import type { PrivacySectionProps } from "@/types/site";
import { jobHeading } from "./jobClasses";

/** One heading of the candidate privacy notice with its text. */
export function PrivacySection({ title, paragraphs }: PrivacySectionProps) {
  return (
    <section>
      <h2 className={jobHeading}>{title}</h2>
      <div className="mt-5 grid gap-4 text-[clamp(16px,1.15vw,18px)] leading-[1.65] text-fg-2">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
