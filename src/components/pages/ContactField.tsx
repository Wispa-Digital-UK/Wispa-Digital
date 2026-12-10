import type { ContactFieldProps } from "@/types/sections";
import { caption } from "./contactFormClasses";

/** A labelled control in the contact form. */
export default function ContactField({ label, children }: ContactFieldProps) {
  return (
    <label className="grid gap-2.5">
      <span className={caption}>{label}</span>
      {children}
    </label>
  );
}
