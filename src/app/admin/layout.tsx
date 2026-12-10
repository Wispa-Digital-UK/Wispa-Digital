import type { Metadata, Viewport } from "next";
import "../theme.css";
import { SIDEBAR_STORAGE_KEY, THEME_STORAGE_KEY } from "@/config/admin-nav";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Wispa Admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#04070c" };

/* Runs before the first paint, so a collapsed sidebar renders collapsed and dark mode renders dark, with no flash.
   Without a saved theme, the system setting decides. */
const PREFERENCES_SCRIPT =
  `try{var d=document.documentElement,t=localStorage.getItem("${THEME_STORAGE_KEY}");` +
  `if(localStorage.getItem("${SIDEBAR_STORAGE_KEY}")==="collapsed")d.dataset.sidebar="collapsed";` +
  `if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))d.dataset.theme="dark"}catch(e){}`;

/** Root layout for /admin: the document only. The sidebar shell is (shell)/layout; the page editor is full screen. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en-GB" className={fontVariables} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
