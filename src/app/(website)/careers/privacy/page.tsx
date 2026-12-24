import type { Metadata } from "next";
import { PrivacySection } from "@/components/careers/PrivacySection";
import Light from "@/components/Light";
import MotionKit from "@/components/MotionKit";
import { Breadcrumb } from "@/components/site/Breadcrumb";
import { candidatePrivacy } from "@/config/careers-privacy";
import { candidatePrivacyPath } from "@/lib/content-paths";

export const metadata: Metadata = {
  title: "Candidate privacy notice",
  description: "How Wispa Digital uses the details you send when you apply for a role.",
  alternates: { canonical: candidatePrivacyPath },
  robots: { index: false },
};

/** How applicants' details are used, linked from every application form. */
export default function CandidatePrivacyPage() {
  return (
    <main id="main">
      <Light top>
        <div className="wrap pt-[clamp(140px,17vh,190px)] pb-[clamp(70px,9vw,130px)] max-lg:pt-32.5">
          <Breadcrumb parent={{ label: "Careers", href: "/careers" }} current="Privacy" className="mb-7.5" />
          <h1 className="type-display max-w-[14ch] text-[clamp(38px,4.4vw,74px)] leading-[1.02] tracking-[-0.045em] text-balance">Candidate privacy notice</h1>
          <p className="type-lead mt-6 max-w-[38em]">What happens to the details you send when you apply to work at Wispa Digital.</p>
          <div className="mt-[clamp(44px,5vw,64px)] grid max-w-[780px] gap-[clamp(36px,3.6vw,52px)] border-t border-line pt-[clamp(44px,5vw,64px)]">
            {candidatePrivacy.map((section) => (
              <PrivacySection key={section.title} title={section.title} paragraphs={section.paragraphs} />
            ))}
          </div>
        </div>
      </Light>
      <MotionKit />
    </main>
  );
}
