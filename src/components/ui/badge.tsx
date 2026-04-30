import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "default" | "outline" | "ok" | "warn";

const variants: Record<Variant, string> = {
  default: "bg-[--color-fg] text-[--color-bg]",
  outline: "border border-[--color-rule] text-[--color-fg-soft]",
  ok: "border border-[--color-ok]/40 text-[--color-ok]",
  warn: "border border-[--color-warn]/40 text-[--color-warn]",
};

export function Badge({
  className,
  variant = "outline",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono uppercase tracking-[0.14em] text-[10px] px-1.5 py-0.5",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
