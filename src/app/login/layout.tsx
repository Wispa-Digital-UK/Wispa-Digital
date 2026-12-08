import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../theme.css";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Sign in · Wispa Admin",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b1220" };

export default function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
