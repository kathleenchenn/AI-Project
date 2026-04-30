import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-body transition-[background,color,transform] duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[--color-ink] focus-visible:ring-offset-2 focus-visible:ring-offset-[--color-paper] disabled:pointer-events-none disabled:opacity-40 active:translate-y-[0.5px]",
  {
    variants: {
      variant: {
        primary:
          "bg-[--color-ink] text-[--color-paper] hover:bg-[--color-accent-deep]",
        accent:
          "bg-[--color-accent] text-[--color-paper] hover:bg-[--color-accent-deep]",
        outline:
          "border border-[--color-ink] text-[--color-ink] hover:bg-[--color-ink] hover:text-[--color-paper]",
        ghost: "text-[--color-ink-soft] hover:text-[--color-ink]",
        danger: "bg-[--color-warn] text-[--color-paper] hover:opacity-90",
      },
      size: {
        sm: "h-8 px-3 text-[12px]",
        md: "h-10 px-5 text-[13px]",
        lg: "h-12 px-7 text-[14px]",
        icon: "h-10 w-10",
      },
      shape: {
        rect: "rounded-[--radius-xs]",
        pill: "rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md", shape: "rect" },
  }
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>;

export const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className, variant, size, shape, ...props }, ref) => (
    <button ref={ref} className={cn(button({ variant, size, shape }), className)} {...props} />
  )
);
Button.displayName = "Button";
