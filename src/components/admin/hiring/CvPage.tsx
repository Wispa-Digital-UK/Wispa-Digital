import type { CvPageProps } from "@/types/hiring";

/** The CV itself, inside its dialog. */
export function CvPage({ view, name }: CvPageProps) {
  if (!view) return <div className="h-[65vh] animate-pulse rounded-xl bg-ink-950/[0.05]" aria-busy="true" aria-label="Opening the CV" />;
  if (view.kind === "none") return <p className="py-10 text-center text-sm text-ink-600">This file can’t be shown here. Download it to read it.</p>;
  if (view.kind === "pdf") return <iframe src={view.url} title={`CV of ${name}`} className="h-[65vh] w-full rounded-xl bg-white ring-1 ring-line" />;
  return (
    <>
      <p className="mb-3 text-[13px] text-ink-500">This is a Word file, so only its words are shown. Download it to see its layout.</p>
      <div tabIndex={0} role="region" aria-label={`CV of ${name}`} className="h-[60vh] overflow-y-auto rounded-xl bg-ink-950/[0.03] p-5 text-sm leading-6 break-words whitespace-pre-wrap text-ink-800 ring-1 ring-line">
        {view.text}
      </div>
    </>
  );
}
