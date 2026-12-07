import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="w-full">
        <textarea
          className={cn(
            "flex min-h-[96px] w-full resize-y rounded-xl border border-black/[0.1] bg-[#f3f3f1]/60 px-3.5 py-2.5 text-sm font-semibold text-foreground transition-all duration-200 placeholder:font-medium placeholder:text-zinc-400 hover:border-black/20 focus-visible:border-[#254f1a] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d2e823]/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-white/20 dark:focus-visible:border-[#d2e823] dark:focus-visible:bg-white/[0.06] dark:focus-visible:ring-[#d2e823]/20",
            error && "border-rose-500/70 focus-visible:border-rose-500 focus-visible:ring-rose-500/15",
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
