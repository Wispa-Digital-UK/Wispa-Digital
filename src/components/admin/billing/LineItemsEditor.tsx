"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { MAX_LINE_ITEMS } from "@/config/billing";
import { useFieldError } from "@/hooks/useFieldError";
import { useFieldErrors } from "@/hooks/useFieldErrors";
import { formatPounds, lineAmount, priceLines } from "@/lib/billing";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { LineItemsEditorProps } from "@/types/billing";
import type { LineItem } from "@/types/models/billing";

/** A line as typed: numbers stay text until saved, so "1." or an empty box don't jump around. */
interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  unitPrice: string;
}

const toNumber = (value: string) => {
  const number = Number(value.replace(/[£,\s]/g, ""));
  return Number.isFinite(number) ? number : 0;
};

const toItem = (line: DraftLine): LineItem => ({
  description: line.description.trim(),
  quantity: toNumber(line.quantity),
  unitPrice: toNumber(line.unitPrice),
});

const cellInput = "h-9 rounded-md px-2.5 text-[13px]";

/**
 * The priced lines of a proposal or invoice, with discount, VAT and live totals. Posts the lines as
 * JSON in `items`, plus `discount` and `taxRate`; the server works the totals out again.
 */
export function LineItemsEditor({ initialItems, initialDiscount, initialTaxRate, suggestions }: LineItemsEditorProps) {
  const [lines, setLines] = useState<DraftLine[]>(() =>
    (initialItems.length ? initialItems : [{ description: "", quantity: 1, unitPrice: 0 }]).map((item, index) => ({
      key: index,
      description: item.description,
      quantity: String(item.quantity),
      unitPrice: item.unitPrice ? String(item.unitPrice) : "",
    })),
  );
  const [nextKey, setNextKey] = useState(lines.length);
  const [discount, setDiscount] = useState(initialDiscount ? String(initialDiscount) : "");
  const [taxRate, setTaxRate] = useState(String(initialTaxRate));
  const itemsError = useFieldError("items");
  const lineErrors = useFieldErrors("items");
  const discountError = useFieldError("discount");
  const taxError = useFieldError("taxRate");

  const items = lines.map(toItem);
  const totals = priceLines(items, toNumber(discount), toNumber(taxRate));

  const change = (key: number, field: keyof Omit<DraftLine, "key">, value: string) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, [field]: value } : line)));

  const add = () => {
    setLines((current) => [...current, { key: nextKey, description: "", quantity: "1", unitPrice: "" }]);
    setNextKey(nextKey + 1);
  };

  return (
    <div className="space-y-5">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      {suggestions.length ? (
        <datalist id="line-item-suggestions">
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <caption className="sr-only">Lines</caption>
          <thead className="bg-ink-950/[0.03] text-[11px] font-semibold tracking-[0.06em] text-ink-500 uppercase">
            <tr>
              <th scope="col" className="w-[52%] px-3 py-2.5">Work</th>
              <th scope="col" className="w-[12%] px-3 py-2.5 text-right">Qty</th>
              <th scope="col" className="w-[16%] px-3 py-2.5 text-right">Price (£)</th>
              <th scope="col" className="w-[14%] px-3 py-2.5 text-right">Amount</th>
              <th scope="col" className="w-[6%] px-2 py-2.5">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => {
              const errors = [lineErrors[`items.${index}.description`], lineErrors[`items.${index}.quantity`], lineErrors[`items.${index}.unitPrice`]]
                .flat()
                .filter(Boolean);
              return (
                <tr key={line.key} className="border-t border-line align-top">
                  <td className="px-3 py-2">
                    <Input
                      value={line.description}
                      onChange={(event) => change(line.key, "description", event.target.value)}
                      list={suggestions.length ? "line-item-suggestions" : undefined}
                      maxLength={300}
                      placeholder="e.g. Website design and build"
                      aria-label={`Line ${index + 1}: work`}
                      aria-invalid={errors.length ? true : undefined}
                      className={cellInput}
                    />
                    {errors.length ? (
                      <p className="mt-1 text-xs text-danger-600" role="alert">
                        {errors[0]}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={line.quantity}
                      onChange={(event) => change(line.key, "quantity", event.target.value)}
                      inputMode="decimal"
                      aria-label={`Line ${index + 1}: quantity`}
                      className={cn(cellInput, "text-right tabular-nums")}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={line.unitPrice}
                      onChange={(event) => change(line.key, "unitPrice", event.target.value)}
                      inputMode="decimal"
                      placeholder="0"
                      aria-label={`Line ${index + 1}: price in pounds`}
                      className={cn(cellInput, "text-right tabular-nums")}
                    />
                  </td>
                  <td className="px-3 py-2 pt-4 text-right font-medium text-ink-900 tabular-nums">{formatPounds(lineAmount(items[index]))}</td>
                  <td className="px-2 py-2 pt-2.5">
                    <IconButton
                      label={`Remove line ${index + 1}`}
                      onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                      disabled={lines.length === 1}
                      className="size-8"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {itemsError ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {itemsError}
        </p>
      ) : null}
      <button type="button" onClick={add} disabled={lines.length >= MAX_LINE_ITEMS} className={buttonClasses("secondary", "sm")}>
        <Plus aria-hidden="true" /> Add a line
      </button>

      <div className="grid gap-5 sm:grid-cols-[1fr_minmax(0,280px)]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <FormField label="Discount (£)" htmlFor={fieldId("discount")} hint="Taken off before VAT." error={discountError}>
            <Input
              {...fieldA11y(fieldId("discount"), discountError, "hint")}
              name="discount"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              inputMode="decimal"
              placeholder="0"
            />
          </FormField>
          <FormField label="VAT (%)" htmlFor={fieldId("taxRate")} hint="0 if you don’t charge VAT." error={taxError}>
            <Input
              {...fieldA11y(fieldId("taxRate"), taxError, "hint")}
              name="taxRate"
              value={taxRate}
              onChange={(event) => setTaxRate(event.target.value)}
              inputMode="decimal"
            />
          </FormField>
        </div>
        <dl className="space-y-2 rounded-xl bg-ink-950/[0.03] p-4 text-[13px] ring-1 ring-line ring-inset" aria-live="polite">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Subtotal</dt>
            <dd className="text-ink-900 tabular-nums">{formatPounds(totals.subtotal)}</dd>
          </div>
          {totals.discount ? (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-500">Discount</dt>
              <dd className="text-ink-900 tabular-nums">−{formatPounds(totals.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">VAT {totals.taxRate}%</dt>
            <dd className="text-ink-900 tabular-nums">{formatPounds(totals.tax)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2">
            <dt className="font-semibold text-ink-950">Total</dt>
            <dd className="font-display text-xl font-semibold text-accent-700 tabular-nums">{formatPounds(totals.total)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
