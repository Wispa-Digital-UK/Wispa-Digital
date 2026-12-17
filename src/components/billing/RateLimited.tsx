/** Shown instead of a document when one address opens too many links too fast. */
export function RateLimited() {
  return (
    <p className="rounded-2xl bg-white p-8 text-center text-[15px] text-slate-700 ring-1 ring-slate-200" role="alert">
      Too many requests from your connection. Please wait a minute and refresh the page.
    </p>
  );
}
