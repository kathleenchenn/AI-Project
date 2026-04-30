import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "ink" | "paper" | "accent" | "leaf" | "warn";

const variants: Record<Variant, string> = {
  ink: "bg-[--color-ink] text-[--color-paper]",
  paper:
    "border border-[--color-rule] bg-transparent text-[--color-ink-soft]",
  accent:
    "border border-[--color-accent]/60 bg-[--color-accent]/10 text-[--color-accent-deep]",
  leaf:
    "border border-[--color-leaf]/50 bg-[--color-leaf]/10 text-[--color-leaf]",
  warn: "bg-[--color-warn] text-[--color-paper]",
};

export function Badge({
  className,
  variant = "paper",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono uppercase tracking-[0.14em] text-[10px] px-1.5 py-0.5 rounded-[--radius-xs]",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
