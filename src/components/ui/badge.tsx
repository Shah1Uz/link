import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "pro" | "verified" | "success" | "warning" | "destructive" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = {
    default: "bg-[#1e2330] text-white dark:bg-[#d2e823] dark:text-[#1e2330]",
    secondary: "bg-[#eff0ec] text-[#1e2330] dark:bg-white/10 dark:text-zinc-200",
    pro: "bg-[#254f1a] text-[#d2e823] font-black shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]",
    verified:
      "border border-[#2665d6]/25 bg-[#2665d6]/10 text-[#2665d6] dark:border-sky-400/25 dark:text-sky-300",
    success:
      "border border-[#254f1a]/20 bg-[#254f1a]/10 text-[#254f1a] dark:border-[#d2e823]/25 dark:bg-[#d2e823]/15 dark:text-[#d2e823]",
    warning:
      "border border-amber-500/30 bg-amber-500/15 text-amber-800 dark:border-amber-400/25 dark:text-amber-300",
    destructive:
      "border border-[#780016]/20 bg-[#780016]/10 text-[#780016] dark:border-rose-400/25 dark:bg-rose-500/15 dark:text-rose-300",
    outline: "border border-black/[0.12] text-[#1e2330] dark:border-white/15 dark:text-zinc-300",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
