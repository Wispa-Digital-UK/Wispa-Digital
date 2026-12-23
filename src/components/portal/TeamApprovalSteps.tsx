import { MailCheck, ShieldCheck, UserRoundPlus } from "lucide-react";

const steps = [
  { icon: UserRoundPlus, title: "You ask", text: "Tell us who they are and what they should be able to use." },
  { icon: ShieldCheck, title: "We check", text: "The Wispa team looks at every request, usually within one working day." },
  { icon: MailCheck, title: "They're in", text: "They get an email to set a password, and you hear from us either way." },
];

/** How adding a colleague works, in three numbered steps joined by a line. */
export function TeamApprovalSteps() {
  return (
    <ol className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-soft sm:grid-cols-3 sm:gap-6">
      {steps.map(({ icon: Icon, title, text }, index) => (
        <li key={title} className="relative flex gap-3.5 sm:flex-col">
          {index < steps.length - 1 ? (
            <span className="absolute top-5 left-14 hidden h-px w-[calc(100%-3rem)] bg-linear-to-r from-accent-400/50 to-transparent sm:block" aria-hidden="true" />
          ) : null}
          <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-accent-400/10 text-accent-600 ring-1 ring-accent-400/25 ring-inset" aria-hidden="true">
            <Icon className="size-5" strokeWidth={1.75} />
            <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-accent-400 text-[10px] font-bold text-on-accent ring-2 ring-card">
              {index + 1}
            </span>
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-950">{title}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-ink-500">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
