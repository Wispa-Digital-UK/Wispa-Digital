import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PortalForgotPasswordForm } from "@/components/portal/PortalForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password" };

export default function PortalForgotPasswordPage() {
  return (
    <>
      <h1 className="font-brand text-[26px] leading-tight font-bold tracking-[-0.02em]">Forgot your password?</h1>
      <p className="mt-2 mb-7 text-[15px] leading-relaxed text-[#34424c]">
        Enter the email you sign in with and we&rsquo;ll send you a new password.
      </p>
      <PortalForgotPasswordForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/portal/login" className="inline-flex items-center gap-1.5 font-medium text-[#087c82] underline-offset-3 hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
        </Link>
      </p>
    </>
  );
}
