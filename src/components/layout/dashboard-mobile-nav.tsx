"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Link2,
  Eye,
  EyeOff,
  Palette,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/context/dashboard-context";
import { useI18n } from "@/components/i18n-provider";

export function DashboardMobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const {
    isMobilePreviewOpen,
    setIsMobilePreviewOpen,
    isMobileNavOpen,
    setIsMobileNavOpen,
  } = useDashboard();

  const items = [
    {
      id: "overview",
      type: "link" as const,
      href: "/dashboard",
      label: t.header.mobileDock.overview,
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      id: "links",
      type: "link" as const,
      href: "/dashboard/links",
      label: t.header.mobileDock.links,
      icon: Link2,
      active: pathname.startsWith("/dashboard/links"),
    },
    {
      id: "preview",
      type: "button" as const,
      label: isMobilePreviewOpen ? t.header.mobileDock.hide : t.header.mobileDock.preview,
      icon: isMobilePreviewOpen ? EyeOff : Eye,
      active: isMobilePreviewOpen,
      highlight: true,
      onClick: () => setIsMobilePreviewOpen(!isMobilePreviewOpen),
    },
    {
      id: "design",
      type: "link" as const,
      href: "/dashboard/appearance",
      label: t.header.mobileDock.design,
      icon: Palette,
      active: pathname.startsWith("/dashboard/appearance"),
    },
    {
      id: "menu",
      type: "button" as const,
      label: t.header.mobileDock.menu,
      icon: Menu,
      active: isMobileNavOpen,
      onClick: () => setIsMobileNavOpen(!isMobileNavOpen),
    },
  ];

  return (
    <nav
      aria-label="Mobile studio dock"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 sm:px-4 lg:hidden"
    >
      <div className="pointer-events-auto mx-auto grid w-full max-w-md grid-cols-5 items-center gap-0.5 rounded-[22px] border border-border/85 bg-background/95 p-1.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-zinc-950/95 dark:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.8)] sm:gap-1">
        {items.map((item) => {
          const Icon = item.icon;

          if (item.highlight) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-pressed={item.active}
                className={cn(
                  "flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[16px] px-1 py-1.5 text-[10px] font-extrabold leading-tight tracking-tight transition-all active:scale-95",
                  item.active
                    ? "bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-950"
                    : "bg-gradient-to-b from-emerald-400 to-emerald-500 text-zinc-950 shadow-[0_6px_16px_-6px_rgba(16,185,129,0.75)] hover:brightness-105"
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={2.35} />
                <span className="w-full truncate text-center">{item.label}</span>
              </button>
            );
          }

          const content = (
            <>
              <span
                className={cn(
                  "flex h-6 w-8 shrink-0 items-center justify-center rounded-full transition-colors",
                  item.active
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                    : "text-text-secondary"
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={item.active ? 2.4 : 2} />
              </span>
              <span
                className={cn(
                  "w-full truncate px-0.5 text-center text-[10px] leading-tight tracking-tight",
                  item.active
                    ? "font-bold text-foreground"
                    : "font-semibold text-text-secondary"
                )}
              >
                {item.label}
              </span>
            </>
          );

          if (item.type === "button") {
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-expanded={item.active}
                className={cn(
                  "flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[16px] px-0.5 py-1.5 transition-all active:scale-95",
                  item.active && "bg-surface/90"
                )}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[16px] px-0.5 py-1.5 transition-all active:scale-95",
                item.active && "bg-surface/80"
              )}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
