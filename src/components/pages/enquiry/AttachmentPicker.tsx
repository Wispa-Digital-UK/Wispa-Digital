import { useId } from "react";
import { Check } from "@/components/icons";
import { ATTACHMENT_ACCEPT, ATTACHMENT_RULES, MAX_ATTACHMENTS } from "@/config/options";
import { fileProblem } from "@/lib/file-check";
import { formatBytes } from "@/lib/utils";
import type { AttachmentPickerProps } from "@/types/sections";
import { caption } from "../contactFormClasses";

/** A drop zone for up to three files, listed below it with a way to take each one off again. */
export default function AttachmentPicker({ label, hint, files, onChange, onProblem }: AttachmentPickerProps) {
  const id = useId();
  const full = files.length >= MAX_ATTACHMENTS;

  const add = (picked: FileList | null) => {
    const incoming = Array.from(picked ?? []);
    const problems = incoming.map((file) => fileProblem(file, ATTACHMENT_RULES)).filter(Boolean);
    const fine = incoming.filter((file) => !fileProblem(file, ATTACHMENT_RULES) && !files.some((f) => f.name === file.name && f.size === file.size));
    const next = [...files, ...fine].slice(0, MAX_ATTACHMENTS);
    if (files.length + fine.length > MAX_ATTACHMENTS) problems.push(`Attach up to ${MAX_ATTACHMENTS} files.`);
    onProblem(problems.join(" "));
    onChange(next);
  };

  return (
    <div className="grid gap-2.5">
      <span className={caption} id={`${id}-label`}>
        {label}
      </span>
      <label
        className="group/drop grid cursor-pointer place-items-center gap-1.5 rounded-[18px] border border-dashed border-line-2 bg-canvas px-6 py-7 text-center transition-colors duration-300 hover:border-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-60 has-disabled:hover:border-line-2"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!full) add(event.dataTransfer.files);
        }}
      >
        <input
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          className="sr-only"
          disabled={full}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            add(event.target.files);
            event.target.value = "";
          }}
        />
        <span className="mb-1 grid size-10 place-items-center rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--line-2)] transition-transform duration-500 ease-out-expo group-hover/drop:-translate-y-0.5" aria-hidden="true">
          <svg viewBox="0 0 20 20" className="size-4.5 fill-none stroke-accent stroke-[1.7]">
            <path d="M10 13.5V3.5M6 7.5l4-4 4 4M3.5 13v2.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V13" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="font-medium text-fg">{full ? `${MAX_ATTACHMENTS} files attached` : "Drop files here, or choose them"}</span>
        <span className="text-[13.5px] text-muted" id={`${id}-hint`}>
          {hint}
        </span>
      </label>
      {files.length ? (
        <ul className="grid gap-2" aria-label="Attached files">
          {files.map((file, i) => (
            <li key={`${file.name}-${file.size}`} className="flex items-center gap-3 rounded-[14px] bg-canvas py-2.5 pr-2.5 pl-3.5 shadow-[inset_0_0_0_1px_var(--line-2)]">
              <span className="grid size-6 flex-none place-items-center rounded-full bg-accent text-accent-ink [&_svg]:size-3" aria-hidden="true">
                <Check />
              </span>
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">{file.name}</span>
              <span className="flex-none text-[13px] text-muted tabular-nums">{formatBytes(file.size)}</span>
              <button
                type="button"
                className="grid size-8 flex-none place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-fg"
                aria-label={`Remove ${file.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
              >
                <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-2" aria-hidden="true">
                  <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
