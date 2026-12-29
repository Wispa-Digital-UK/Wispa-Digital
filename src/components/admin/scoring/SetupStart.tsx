"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { aiTraineeSetup } from "@/config/scoring";
import type { SetupStartProps } from "@/types/scoring";

/** Fills the setup from the ready-made template or another job. Nothing is saved by it. */
export function SetupStart({ others, onUse, disabled }: SetupStartProps) {
  const [picked, setPicked] = useState("");
  const setup = picked === "template" ? aiTraineeSetup : others.find((job) => job.id === picked)?.setup;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <FormField label="Copy from" htmlFor="setup-from" className="min-w-0 flex-1 basis-60" hint="This replaces what is on the page. It isn’t saved until you press Save draft.">
        <Select id="setup-from" value={picked} disabled={disabled} aria-describedby="setup-from-desc" onChange={(event) => setPicked(event.target.value)}>
          <option value="">Pick one</option>
          <option value="template">Ready-made: AI Trainee</option>
          {others.length ? (
            <optgroup label="Another job">
              {others.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.label}
                </option>
              ))}
            </optgroup>
          ) : null}
        </Select>
      </FormField>
      <Button type="button" variant="secondary" disabled={disabled || !setup} onClick={() => setup && onUse(setup)} className="mb-6">
        Copy
      </Button>
    </div>
  );
}
