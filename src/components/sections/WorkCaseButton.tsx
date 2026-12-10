import { Arrow } from "@/components/icons";
import type { WorkCaseButtonProps } from "@/types/sections";

/** Round previous / next control for the Work carousel. */
export default function WorkCaseButton({ label, dir, onClick }: WorkCaseButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-14 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background_0.4s_var(--ease-out-expo),color_0.4s] hover:bg-fg hover:text-canvas [&_svg]:size-4"
    >
      <Arrow dir={dir} />
    </button>
  );
}
