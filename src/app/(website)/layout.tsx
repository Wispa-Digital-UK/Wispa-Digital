import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./site.css";
import Cursor from "@/components/Cursor";
import Nav from "@/components/Nav";
import RouteSync from "@/components/RouteSync";
import SmoothScroll from "@/components/SmoothScroll";
import Footer from "@/components/sections/Footer";
import { siteFontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Wispa Digital — Strategy, design, technology and AI", template: "%s — Wispa Digital" },
  description: "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.",
};

export const viewport: Viewport = {
  themeColor: "#04070c",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={siteFontVariables}>
      <body>
        <a
          href="#main"
          className="fixed -top-20 left-4 z-300 rounded-[10px] bg-accent px-4 py-3 font-semibold text-accent-ink focus:top-4"
        >
          Skip to content
        </a>
        <SmoothScroll />
        <Cursor />
        <Nav />
        {children}
        <Footer />
        <RouteSync />
      </body>
    </html>
  );
}
