import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "default" | "muted" | "accent" | "danger";

const variants: Record<Variant, string> = {
  default: "bg-[--color-fg] text-[--color-bg]",
  muted: "bg-[--color-muted] text-[--color-muted-fg]",
  accent: "bg-[--color-accent] text-[--color-accent-fg]",
  danger: "bg-[--color-danger] text-white",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
