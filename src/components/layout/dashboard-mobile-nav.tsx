"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Plus,
  Eye,
  Palette,
  X,
  ExternalLink,
  ChevronRight,
  ArrowUpRight,
  MoreHorizontal,
  Layers,
  Crown,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/context/dashboard-context";
import { DashboardNavList } from "@/components/layout/dashboard-sidebar";
import { useI18n } from "@/components/i18n-provider";

const SPRING_SNAP = { type: "spring" as const, stiffness: 440, damping: 38, mass: 0.9 };

export function DashboardMobileNav() {
  const pathname = usePathname();
  const { profile, links, isMobilePreviewOpen, setIsMobilePreviewOpen } = useDashboard();
  const { t } = useI18n();
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const username = profile?.username || "creator";

  useEffect(() => {
    if (!menuDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuDrawerOpen]);

  // Hide mobile floating nav on appearance page so MobileLiveDesignStudio toolbar has full screen
  if (pathname.startsWith("/dashboard/appearance")) {
    return null;
  }

  // Dynamic setup completion % (4/8pt rhythm, tabular numerals)
  let score = 20;
  if (profile?.displayName) score += 15;
  if (profile?.avatarUrl) score += 20;
  if (profile?.bio) score += 20;
  if (links && links.length > 0) score += 25;
  const setupPercent = Math.min(score, 100);

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * setupPercent) / 100;

  const handleDrawerDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 80 || info.velocity.x > 450) {
      setMenuDrawerOpen(false);
    }
  };

  const navItems = [
    {
      id: "add",
      type: "link" as const,
      href: "/dashboard/links",
      label: "Add",
      icon: Plus,
      active: pathname.startsWith("/dashboard/links") || pathname === "/dashboard",
      strokeWidth: 2.4,
    },
    {
      id: "preview",
      type: "button" as const,
      label: "Preview",
      icon: Eye,
      active: isMobilePreviewOpen,
      onClick: () => setIsMobilePreviewOpen(!isMobilePreviewOpen),
      strokeWidth: 2.1,
    },
    {
      id: "design",
      type: "link" as const,
      href: "/dashboard/appearance",
      label: "Design",
      icon: Palette,
      active: pathname.startsWith("/dashboard/appearance"),
      strokeWidth: 2.1,
    },
    {
      id: "menu",
      type: "button" as const,
      label: "Menyu",
      icon: MoreHorizontal,
      active: menuDrawerOpen,
      onClick: () => setMenuDrawerOpen(true),
      strokeWidth: 2.1,
    },
  ];

  return (
    <>
      {/* Native-feeling swipe-to-dismiss Mobile Navigation Sheet */}
      <AnimatePresence>
        {menuDrawerOpen && (
          <div
            className="fixed inset-0 z-[70] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
              onClick={() => setMenuDrawerOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              transition={reduceMotion ? { duration: 0.15 } : SPRING_SNAP}
              drag={reduceMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 360 }}
              dragElastic={{ left: 0.04, right: 0.35 }}
              onDragEnd={handleDrawerDragEnd}
              className="absolute inset-y-0 right-0 flex w-[20rem] max-w-[88vw] flex-col border-l border-border/80 bg-background shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-border/70 px-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-emerald-950">
                    <Layers className="h-4 w-4" strokeWidth={2.3} />
                  </span>
                  <span className="font-heading text-sm font-extrabold tracking-tight text-foreground">
                    {t.header.sections.profileStudio}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuDrawerOpen(false)}
                  className="flex h-11 w-11 -mr-1.5 items-center justify-center rounded-xl text-text-secondary transition-colors duration-150 hover:bg-surface/80 hover:text-foreground active:scale-[0.97] motion-reduce:transition-none"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Nav list */}
              <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 scrollbar-none">
                <DashboardNavList
                  pathname={pathname}
                  onNavigate={() => setMenuDrawerOpen(false)}
                />
              </div>

              {/* Bottom quick actions with safe-area padding */}
              <div className="shrink-0 space-y-2 border-t border-border/70 bg-surface/40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <a
                  href={`/${username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[44px] items-center justify-between rounded-2xl border border-border/70 bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-xs transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
                >
                  <span className="flex items-center gap-2">
                    <ExternalLink className="h-4 w-4 text-emerald-500" />
                    <span>{t.sidebar.viewPublicPage}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-text-secondary" />
                </a>
                <Link
                  href="/dashboard/upgrade"
                  onClick={() => setMenuDrawerOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 transition-transform duration-150 active:scale-[0.97] dark:text-emerald-300 motion-reduce:transition-none"
                >
                  <span className="flex items-center gap-2">
                    <Crown className="h-4 w-4" />
                    <span>{t.sidebar.upgradePro}</span>
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Safe-Area-Aware Floating Bottom Action Dock (Locked Emerald Accent, >= 44pt tap targets) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))] z-40 flex justify-center px-4 lg:hidden">
        <div className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3">
          {/* Left: Circular Setup Progress Ring (Single Locked Emerald Accent + Tabular Numerals) */}
          <Link
            href="/dashboard/settings"
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-background/95 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.14)] ring-1 ring-border/80 backdrop-blur-xl transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            title={`Profil sozlamasi: ${setupPercent}% tayyor`}
            aria-label={`Profil sozlamasi ${setupPercent} foiz tayyor`}
          >
            <div className="relative flex h-11 w-11 items-center justify-center">
              <svg className="h-11 w-11 -rotate-90 transform" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  className="stroke-emerald-500 transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                  strokeWidth="3.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center leading-none">
                <span className="text-[10px] font-extrabold tabular-nums text-foreground">
                  {setupPercent}%
                </span>
                <span className="mt-0.5 text-[7.5px] font-bold uppercase tracking-tight text-text-secondary">
                  tayyor
                </span>
              </div>
            </div>
          </Link>

          {/* Right: Floating Action Capsule Dock [ + Add ] [ Preview ] [ Design ] [ Menyu ] */}
          <nav
            aria-label="Quick mobile actions"
            className="flex flex-1 items-center justify-between gap-1 rounded-full border border-border/80 bg-background/95 p-1 shadow-[0_8px_28px_rgba(0,0,0,0.14)] backdrop-blur-xl"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const commonClass = cn(
                "relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-semibold transition-all duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                item.active
                  ? "bg-emerald-500/12 font-bold text-emerald-700 dark:text-emerald-300"
                  : "text-text-secondary hover:text-foreground"
              );

              if (item.type === "link") {
                return (
                  <Link key={item.id} href={item.href} className={commonClass}>
                    <Icon className="h-4 w-4" strokeWidth={item.strokeWidth} />
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={commonClass}
                  aria-expanded={item.id === "menu" ? menuDrawerOpen : undefined}
                >
                  <Icon className="h-4 w-4" strokeWidth={item.strokeWidth} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
}
