"use client";

import "./theme.css";
import type { AdminErrorProps } from "@/types/admin";

/**
 * The last safety net: a root layout itself failed (e.g. the portal's top bar couldn't read the database). It replaces
 * the whole document, so it brings its own <html> and the shared theme, and keeps to plain words and a retry.
 */
export default function GlobalError({ error, retry }: AdminErrorProps) {
  return (
    <html lang="en-GB">
      <body className="grid min-h-dvh place-items-center bg-[#04070c] px-5 text-[#edf4f6]">
        <main className="max-w-md text-center" role="alert">
          <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-3 text-sm leading-6 text-[#c2ced6]">The page couldn’t load. Try again in a moment.</p>
          {error.digest ? <p className="mt-3 font-mono text-xs text-[#7e8f9d]">Reference: {error.digest}</p> : null}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="h-10 rounded-full bg-[#5ce3df] px-5 text-sm font-semibold text-[#02171a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5ce3df]"
            >
              Try again
            </button>
            {/* A full reload, not a client navigation: the app's own router is what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="inline-flex h-10 items-center rounded-full border border-white/15 px-5 text-sm font-medium text-[#edf4f6] hover:bg-white/5">
              Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
