import type { THeadProps } from "@/types/ui";

export function THead(props: THeadProps) {
  return <thead className="border-b border-line bg-ink-50/80" {...props} />;
}
