import { LocalTime } from "@/components/ui/LocalTime";
import type { DriveNumbersProps } from "@/types/drive";

/** When it last worked, and how many CVs and HR documents have a copy. */
export function DriveNumbers({ status }: DriveNumbersProps) {
  const items = [
    { label: "Last successful backup", value: status.lastGoodAt ? <LocalTime value={status.lastGoodAt} /> : "None yet" },
    { label: "CVs copied", value: status.copied.toLocaleString("en-GB") },
    { label: "CVs waiting", value: status.waiting.toLocaleString("en-GB") },
    ...(status.documents
      ? [
          { label: "HR documents copied", value: status.documents.copied.toLocaleString("en-GB") },
          { label: "HR documents waiting", value: status.documents.waiting.toLocaleString("en-GB") },
        ]
      : []),
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {items.map(({ label, value }) => (
        <div key={label} className="rounded-xl bg-ink-950/[0.03] px-4 py-3">
          <dt className="text-[13px] text-ink-500">{label}</dt>
          <dd className="mt-0.5 font-medium text-ink-950 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
