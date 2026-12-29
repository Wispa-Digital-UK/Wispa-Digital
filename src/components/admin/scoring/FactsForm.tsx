"use client";

import { useRouter } from "next/navigation";
import { correctFactsAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { FactField } from "@/components/admin/scoring/FactField";
import { useToast } from "@/hooks/useToast";
import { factsInUse, factValue } from "@/lib/cv-score";
import { CV_FACTS } from "@/types/models/scoring";
import type { FactsFormProps } from "@/types/scoring";

/** The facts a score uses, for HR to correct. The ones the CV leaves unclear come first. */
export function FactsForm({ applicationId, result, setup }: FactsFormProps) {
  const router = useRouter();
  const toast = useToast();
  const used = factsInUse(setup);
  const first = (fact: (typeof used)[number]) => (result.unclear.includes(fact) ? 0 : 1);
  return (
    <AdminForm<undefined>
      action={correctFactsAction.bind(null, applicationId)}
      submitLabel="Save facts"
      layout="inline"
      onSuccess={(saved) => {
        toast(saved.message ?? "Saved.", "success");
        router.refresh();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {used
          .toSorted((a, b) => first(a) - first(b))
          .map((fact) => (
            <FactField key={fact} fact={fact} value={result.facts[fact]} unclear={result.unclear.includes(fact)} quote={result.quotes[fact]} max={fact === "work" ? setup.evidence.workPoints : undefined} />
          ))}
        {/* What this job doesn't use is sent as it is, so saving never changes it. */}
        {CV_FACTS.filter((fact) => !used.includes(fact)).map((fact) => (
          <input key={fact} type="hidden" name={fact} value={factValue(result.facts[fact])} />
        ))}
      </div>
    </AdminForm>
  );
}
