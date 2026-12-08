import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../theme.css";
import { fontVariables, siteFontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Sign in · Wispa Admin",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#04070c" };

export default function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={`${fontVariables} ${siteFontVariables}`}>
      <body>{children}</body>
    </html>
  );
}
