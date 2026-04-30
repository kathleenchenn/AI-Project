import * as React from "react";
import { cn } from "@/lib/cn";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full bg-transparent border-b border-[--color-rule] py-1 text-[14px] placeholder:text-[--color-fg-faint] focus-visible:outline-none focus-visible:border-[--color-fg] disabled:cursor-not-allowed disabled:opacity-40 transition-colors",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[64px] w-full bg-transparent border-b border-[--color-rule] py-2 text-[14px] placeholder:text-[--color-fg-faint] focus-visible:outline-none focus-visible:border-[--color-fg] disabled:opacity-40",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
