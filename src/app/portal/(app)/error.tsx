"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/lib/ui-classes";
import type { AdminErrorProps } from "@/types/admin";

/** A portal page that failed to load: says so plainly, without technical detail, and offers a retry. */
export default function PortalError({ error, retry }: AdminErrorProps) {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-card p-8 text-center shadow-soft" role="alert">
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-danger-50 text-danger-600 ring-1 ring-danger-600/15 ring-inset" aria-hidden="true">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-5 text-lg font-semibold text-ink-950">This page didn’t load</h1>
      <p className="mt-2 text-sm leading-6 text-ink-600">Something went wrong on our side. Try again in a moment; if it keeps happening, send us a message.</p>
      {error.digest ? <p className="mt-3 font-mono text-xs text-ink-400">Reference: {error.digest}</p> : null}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/portal" className={buttonClasses("secondary")}>
          Back to overview
        </Link>
      </div>
    </div>
  );
}
