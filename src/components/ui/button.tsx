import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[--color-fg] focus-visible:ring-offset-2 focus-visible:ring-offset-[--color-bg] disabled:pointer-events-none disabled:opacity-30",
  {
    variants: {
      variant: {
        primary: "bg-[--color-fg] text-[--color-bg] hover:opacity-90",
        outline: "border border-[--color-fg] text-[--color-fg] hover:bg-[--color-fg] hover:text-[--color-bg]",
        ghost: "text-[--color-fg-soft] hover:text-[--color-fg]",
        soft: "bg-[--color-hover] text-[--color-fg] hover:bg-[--color-rule]",
      },
      size: {
        sm: "h-8 px-3 text-[12px]",
        md: "h-10 px-5 text-[13px]",
        lg: "h-12 px-7 text-[14px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>;

export const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(button({ variant, size }), className)} {...props} />
  )
);
Button.displayName = "Button";
