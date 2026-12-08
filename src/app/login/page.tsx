import { FileText, Inbox, LayoutTemplate, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/LoginForm";
import { Wordmark } from "@/components/ui/Wordmark";
import { getAdminSession } from "@/lib/session";
import { firstParam } from "@/lib/utils";

/*
 * Colours are the public website's tokens (src/app/(website)/globals.css):
 * dark  — bg #04070c, fg #edf4f6, fg-2 #c2ced6, muted #7e8f9d, accent #5ce3df / #19c3cc, accent-ink #02171a
 * light — bg #f3f6f6, fg #060b10, fg-2 #34424c, muted #687681, accent #087c82 / #14b3bb
 */

const notices: Record<string, string> = {
  expired: "Your session has ended. Please sign in again.",
  signedOut: "You've been signed out.",
};

const features = [
  { icon: LayoutTemplate, label: "Pages and copy" },
  { icon: FileText, label: "Work and posts" },
  { icon: Inbox, label: "Enquiries" },
];

async function LoginPanel({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  if (await getAdminSession()) redirect("/admin");

  const notice = firstParam(params.signedOut) ? notices.signedOut : firstParam(params.session) ? notices.expired : null;
  return (
    <>
      {notice ? (
        <p className="mb-6 rounded-xl border border-[#14b3bb]/25 bg-[#14b3bb]/[0.08] px-4 py-3 text-sm text-[#087c82]" role="status">
          {notice}
        </p>
      ) : null}
      <LoginForm next={firstParam(params.next)} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid min-h-dvh bg-[#f3f6f6] font-brand-body text-[#060b10] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden bg-[#04070c] text-[#edf4f6] lg:flex lg:flex-col">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,rgb(156_220_226/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(156_220_226/0.05)_1px,transparent_1px)] bg-size-[56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        />
        <div aria-hidden="true" className="absolute top-1/2 left-1/2 size-[620px] -translate-x-1/2 -translate-y-[60%] rounded-full bg-[#5ce3df]/[0.13] blur-[120px]" />
        <div aria-hidden="true" className="absolute -bottom-56 -left-40 size-[460px] rounded-full bg-[#19c3cc]/[0.08] blur-[110px]" />

        <div className="relative flex flex-1 flex-col items-center justify-center px-12 text-center">
          <Wordmark className="text-[72px]" />
          <h2 className="mt-14 max-w-md font-brand text-[30px] leading-[1.15] font-bold tracking-[-0.02em] text-[#edf4f6]">
            Every word and image on the site, in <em className="text-[#5ce3df] not-italic">one place.</em>
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#c2ced6]">
            Edit pages, publish work and posts, and answer enquiries. Changes go live as soon as you save.
          </p>
          <ul className="mt-10 flex flex-wrap justify-center gap-2.5">
            {features.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-[rgb(156_220_226/0.2)] bg-[#0b121c]/70 px-4 py-2 text-[13px] text-[#c2ced6]"
              >
                <Icon className="size-3.5 text-[#5ce3df]" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between px-12 pb-10 text-xs text-[#7e8f9d]">
          <span>© Wispa Digital</span>
          <span className="inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-[#5ce3df] shadow-[0_0_10px_#5ce3df]" aria-hidden="true" />
            Restricted area. Access is logged.
          </span>
        </div>
      </section>

      <main className="relative flex flex-col px-6 py-10 sm:px-10">
        <div className="flex items-center justify-between">
          <Wordmark tone="light" className="text-[26px] lg:invisible" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(6_24_32/0.1)] bg-white px-3 py-1 text-xs font-medium text-[#34424c]">
            <span className="size-1.5 rounded-full bg-[#14b3bb]" aria-hidden="true" />
            Admin console
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[420px] rounded-[28px] border border-[rgb(6_24_32/0.08)] bg-white p-8 shadow-[0_30px_70px_-40px_rgb(6_24_32/0.35)] sm:p-10">
            <div className="mb-8">
              <div className="mb-6 grid size-12 place-items-center rounded-2xl bg-[#14b3bb]/10 text-[#087c82] ring-1 ring-[#14b3bb]/20">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </div>
              <h1 className="font-brand text-[30px] leading-tight font-bold tracking-[-0.02em] text-[#060b10]">Welcome back</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#687681]">Sign in to manage the Wispa Digital website.</p>
            </div>
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#e9eeee]" aria-hidden="true" />}>
              <LoginPanel searchParams={searchParams} />
            </Suspense>
          </div>
        </div>

        <p className="text-center text-xs text-[#687681]">Accounts are created by a site owner. Ask them if you need access.</p>
      </main>
    </div>
  );
}
