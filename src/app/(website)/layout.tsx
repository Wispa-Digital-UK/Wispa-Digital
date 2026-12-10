import type { Metadata, Viewport } from "next";
import "./site.css";
import Cursor from "@/components/Cursor";
import Nav from "@/components/Nav";
import RouteSync from "@/components/RouteSync";
import SmoothScroll from "@/components/SmoothScroll";
import Footer from "@/components/sections/Footer";
import { StructuredData } from "@/components/site/StructuredData";
import { siteFontVariables } from "@/lib/fonts";
import { siteMetadata } from "@/lib/seo";
import { getSeoSettings } from "@/services/seo";

/** Site-wide SEO from the admin's SEO page; cached, so pages stay static until it's saved. */
export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata(await getSeoSettings());
}

export const viewport: Viewport = {
  themeColor: "#04070c",
};

/*
 * Runs while the HTML is parsed, before the first paint. The home page's loader plays once per session,
 * on a first load of the home page; anywhere else, or with reduced motion, it is skipped. After it has
 * played the flag is set too, so coming back to the home page in the same visit doesn't replay it.
 * Inside the admin editor's preview it also sets data-preview, which turns motion, smooth scroll and the cursor off.
 */
const INTRO_SCRIPT = `try{var d=document.documentElement,s=sessionStorage;if(location.pathname.indexOf("/preview/")===0)d.dataset.preview="";if(s.getItem("wispa-intro")||location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.intro="skip";else{s.setItem("wispa-intro","1");setTimeout(function(){d.dataset.intro="skip"},4000)}}catch(e){document.documentElement.dataset.intro="skip"}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={siteFontVariables} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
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
        <StructuredData target="site" />
      </body>
    </html>
  );
}
