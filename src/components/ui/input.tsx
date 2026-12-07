import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, leftIcon, rightIcon, ...props }, ref) => {
    return (
      <div className="w-full">
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3.5 flex items-center text-text-secondary">
              {leftIcon}
            </div>
          )}
          <input
            type={type}
            className={cn(
              "flex h-11 w-full rounded-xl border border-black/[0.1] bg-[#f3f3f1]/60 px-3.5 text-sm font-semibold text-foreground transition-all duration-200 placeholder:font-medium placeholder:text-zinc-400 hover:border-black/20 focus-visible:border-[#254f1a] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d2e823]/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-white/20 dark:focus-visible:border-[#d2e823] dark:focus-visible:bg-white/[0.06] dark:focus-visible:ring-[#d2e823]/20",
              leftIcon && "pl-10",
              rightIcon && "pr-10",
              error && "border-rose-500/70 focus-visible:border-rose-500 focus-visible:ring-rose-500/15",
              className
            )}
            ref={ref}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 flex items-center text-text-secondary">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
