import type { Metadata, Viewport } from "next";
import "../../theme.css";
import { Logo } from "@/components/ui/Logo";
import { CONTACT_EMAIL } from "@/lib/contact";
import { fontVariables, siteFontVariables } from "@/lib/fonts";
import type { ChildrenProps } from "@/types/common";

export const metadata: Metadata = {
  title: { default: "Client portal", template: "%s · Wispa client portal" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#04070c" };

/**
 * Root layout for the portal's sign-in and forgot-password pages: a light card on the dark brand background.
 * A root of its own because the signed-in portal (../(app)) runs the admin's dark theme on <html>.
 */
export default function PortalAuthLayout({ children }: ChildrenProps) {
  return (
    <html lang="en-GB" className={`${fontVariables} ${siteFontVariables}`}>
      <body>
        <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#04070c] px-5 py-12 font-brand-body">
          <div aria-hidden="true" className="absolute top-1/3 left-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5ce3df]/[0.12] blur-[120px]" />
          <div className="relative w-full max-w-md">
            <div className="mb-8 flex flex-col items-center gap-4 text-center">
              <Logo tone="light" className="text-lg" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(156_220_226/0.2)] bg-[#0b121c]/70 px-3 py-1 text-xs font-medium text-[#c2ced6]">
                <span className="size-1.5 rounded-full bg-[#5ce3df] shadow-[0_0_10px_#5ce3df]" aria-hidden="true" />
                Client portal
              </span>
            </div>
            <main className="rounded-[28px] bg-[#f3f6f6] p-7 text-[#060b10] shadow-[0_30px_80px_-30px_rgb(0_0_0/0.7)] sm:p-9">{children}</main>
            <p className="mt-6 text-center text-xs text-[#7e8f9d]">
              Need help? Email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#c2ced6] underline underline-offset-3">
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
