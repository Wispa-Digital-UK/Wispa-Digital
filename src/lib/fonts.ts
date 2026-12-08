import { DM_Sans, Geist, Inter, Manrope } from "next/font/google";

export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const fontVariables = `${geist.variable} ${inter.variable}`;

/* The public website's typefaces, for admin screens that carry the site's brand (the sign-in page). */
export const siteDisplay = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-site-display",
  display: "swap",
});

export const siteBody = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-site-body",
  display: "swap",
});

export const siteFontVariables = `${siteDisplay.variable} ${siteBody.variable}`;
