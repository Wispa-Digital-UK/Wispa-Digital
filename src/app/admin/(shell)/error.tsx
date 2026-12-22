"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useStaleReload } from "@/hooks/useStaleReload";
import type { AdminErrorProps } from "@/types/admin";

export default function AdminError({ error, retry }: AdminErrorProps) {
  // A page left open while a new version went live reloads by itself.
  const stale = useStaleReload(error);
  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-card p-8 text-center shadow-soft" role="alert">
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-danger-50 text-danger-600 ring-1 ring-danger-600/15 ring-inset" aria-hidden="true">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-5 text-lg">{stale ? "The admin was just updated" : "Something went wrong"}</h1>
      <p className="mt-2 text-sm leading-6 text-ink-600">
        {stale
          ? "Reloading the page so you have the new version. If it doesn’t, press Try again."
          : "This page couldn’t load. If it keeps happening, check that the database and environment variables are set up (see docs/architecture.md)."}
      </p>
      {error.digest ? <p className="mt-3 font-mono text-xs text-ink-400">Reference: {error.digest}</p> : null}
      <Button className="mt-6" onClick={() => (stale ? window.location.reload() : retry())}>
        Try again
      </Button>
    </div>
  );
}
