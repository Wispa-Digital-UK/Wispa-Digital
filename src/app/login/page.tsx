import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/LoginForm";
import { Logo } from "@/components/ui/Logo";
import { getAdminSession } from "@/lib/session";
import { firstParam } from "@/lib/utils";

const notices: Record<string, string> = {
  expired: "Your session has ended. Please sign in again.",
  signedOut: "You've been signed out.",
};

async function LoginPanel({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  if (await getAdminSession()) redirect("/admin");

  const notice = firstParam(params.signedOut) ? notices.signedOut : firstParam(params.session) ? notices.expired : null;
  return (
    <>
      {notice ? (
        <p className="mb-5 rounded-lg border border-accent-200 bg-accent-50 px-3 py-2.5 text-sm text-accent-700" role="status">
          {notice}
        </p>
      ) : null}
      <LoginForm next={firstParam(params.next)} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <section className="bg-grid relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="absolute -top-40 -left-40 size-[520px] rounded-full bg-accent-500/20 blur-3xl" />
        <Logo tone="light" className="relative" />
        <div className="relative max-w-md">
          <h2 className="text-3xl leading-tight text-white">Every word and image on the site, in one place.</h2>
          <p className="mt-3 text-ink-300">Edit pages, publish work and posts, and answer enquiries. Changes go live as soon as you save.</p>
        </div>
        <p className="relative text-xs text-ink-500">Restricted area. Access is logged.</p>
      </section>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="text-2xl">Sign in to the admin</h1>
          <p className="mt-1.5 mb-8 text-sm text-ink-500">Accounts are created by an owner. Ask them if you need access.</p>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-ink-100" aria-hidden="true" />}>
            <LoginPanel searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
