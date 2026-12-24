"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { longMonth } from "@/lib/analytics";
import { monthDays, recentMonths } from "@/lib/dates";
import type { AppliedDatesProps } from "@/types/hiring";

/** When they applied: a whole month in one pick, or any two days. Picking a month fills in its days. */
export function AppliedDates({ from: startFrom = "", to: startTo = "", today, labelClass }: AppliedDatesProps) {
  const [from, setFrom] = useState(startFrom);
  const [to, setTo] = useState(startTo);
  const months = recentMonths(today, 12);
  const whole = from && monthDays(from.slice(0, 7)).from === from && monthDays(from.slice(0, 7)).to === to ? from.slice(0, 7) : "";
  return (
    <>
      <div>
        <label htmlFor="applicant-month" className={labelClass}>
          Month
        </label>
        <Select
          id="applicant-month"
          value={whole}
          onChange={(event) => {
            const days = event.target.value ? monthDays(event.target.value) : { from: "", to: "" };
            setFrom(days.from);
            setTo(days.to);
          }}
        >
          <option value="">{from || to ? "Chosen dates" : "Any month"}</option>
          {(whole && !months.includes(whole) ? [...months, whole] : months).map((month) => (
            <option key={month} value={month}>
              {longMonth(month)}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="applicant-from" className={labelClass}>
          Applied from
        </label>
        <Input id="applicant-from" name="from" type="date" min="2000-01-01" value={from} onChange={(event) => setFrom(event.target.value)} />
      </div>
      <div>
        <label htmlFor="applicant-to" className={labelClass}>
          Applied to
        </label>
        <Input id="applicant-to" name="to" type="date" min="2000-01-01" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
    </>
  );
}
