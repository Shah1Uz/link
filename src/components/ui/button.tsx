import * as React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "ghost"
    | "link"
    | "destructive"
    | "neon"
    | "glass";
  size?: "default" | "sm" | "lg" | "icon";
  isLoading?: boolean;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      isLoading = false,
      asChild = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "group/btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-bold tracking-[-0.01em] transition-all duration-200 ease-out-expo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#254f1a]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] dark:focus-visible:ring-[#d2e823]/50";

    const variants = {
      default:
        "bg-[#254f1a] text-[#d2e823] shadow-sm hover:bg-[#1e4015] dark:bg-[#d2e823] dark:text-[#1e2330] dark:hover:bg-[#c5db1e]",
      secondary:
        "bg-[#eff0ec] text-[#1e2330] hover:bg-[#e3e5de] dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/15",
      outline:
        "border border-black/[0.1] bg-white text-[#1e2330] shadow-xs hover:bg-[#eff0ec] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:border-white/25 dark:hover:bg-white/[0.08]",
      ghost:
        "text-[#535862] hover:bg-[#eff0ec] hover:text-[#1e2330] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white",
      link: "h-auto p-0 text-[#254f1a] underline-offset-4 hover:underline dark:text-[#d2e823]",
      destructive:
        "bg-[#780016] text-white shadow-sm hover:bg-[#610012] dark:bg-rose-600 dark:hover:bg-rose-500",
      neon: "bg-[#d2e823] text-[#1e2330] font-black shadow-sm hover:brightness-95",
      glass:
        "border border-white/25 bg-white/10 text-white backdrop-blur-xl hover:border-white/35 hover:bg-white/20",
    };

    const sizes = {
      default: "h-10 rounded-full px-5 text-sm",
      sm: "h-9 rounded-full px-4 text-xs",
      lg: "h-12 rounded-full px-7 text-[15px]",
      icon: "h-10 w-10 rounded-full p-0",
    };

    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children as React.ReactElement<any>, {
        className: cn(baseStyles, variants[variant], sizes[size], (children as any).props.className, className),
        ...props,
      });
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
