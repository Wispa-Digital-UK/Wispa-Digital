import type { Metadata, Viewport } from "next";
import "../theme.css";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f1f5f9" };

/** Root layout for the links customers open: a proposal or an invoice, light and printable. */
export default function DocumentsLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={fontVariables}>
      <body className="bg-slate-100 text-slate-900 print:bg-white">{children}</body>
    </html>
  );
}
