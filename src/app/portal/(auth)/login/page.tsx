import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PortalLoginPanel } from "./PortalLoginPanel";

export const metadata: Metadata = { title: "Sign in" };

export default function PortalLoginPage({ searchParams }: PageProps<"/portal/login">) {
  return (
    <>
      <h1 className="font-brand text-[26px] leading-tight font-bold tracking-[-0.02em]">Sign in to your portal</h1>
      <p className="mt-2 mb-7 text-[15px] leading-relaxed text-[#34424c]">Follow your projects, see invoices and pick up what needs you.</p>
      <Suspense fallback={<div className="h-80" />}>
        <PortalLoginPanel searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-center text-sm text-[#687681]">
        <Link href="/portal/forgot-password" className="font-medium text-[#087c82] underline-offset-3 hover:underline">
          Forgot your password?
        </Link>
      </p>
    </>
  );
}
