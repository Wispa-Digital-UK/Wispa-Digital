"use client";

import { Button } from "@/components/ui/Button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-card border border-danger-600/20 bg-white p-8 shadow-soft" role="alert">
      <h1 className="text-lg">Something went wrong</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-600">
        This page couldn&apos;t load. If it keeps happening, check that the database and environment variables are set up
        (see docs/architecture.md).
      </p>
      {error.digest ? <p className="mt-2 font-mono text-xs text-ink-400">Reference: {error.digest}</p> : null}
      <Button className="mt-5" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
