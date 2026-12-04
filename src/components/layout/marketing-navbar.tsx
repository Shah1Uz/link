"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  Menu,
  X,
  ArrowRight,
  Layers,
  LayoutTemplate,
  CreditCard,
  Info,
  HelpCircle,
  ChevronRight,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";
import { openPlatformTour } from "@/lib/tour-bus";

const navLinks = [
  { href: "/features", key: "features" as const, icon: Layers },
  { href: "/templates", key: "templates" as const, icon: LayoutTemplate },
  { href: "/auction", key: "auction" as const, icon: Crown },
  { href: "/pricing", key: "pricing" as const, icon: CreditCard },
  { href: "/about", key: "about" as const, icon: Info },
  { href: "/faq", key: "faq" as const, icon: HelpCircle },
];

interface MarketingNavbarProps {
  floating?: boolean;
}

export function MarketingNavbar({ floating = false }: MarketingNavbarProps) {
  const { t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        "z-50 w-full px-3 transition-all duration-300 sm:px-6",
        floating
          ? "fixed inset-x-0 top-3 sm:top-5 pointer-events-none"
          : "sticky top-0 pt-3 pb-1 sm:pt-4"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 rounded-full border px-4 transition-all duration-300 sm:h-[4.5rem] sm:px-6",
          "border-black/[0.08] bg-white/95 text-[#1e2330] backdrop-blur-xl dark:border-white/15 dark:bg-[#111319]/95 dark:text-white",
          scrolled
            ? "shadow-[0_14px_38px_-12px_rgba(0,0,0,0.28)]"
            : "shadow-[0_8px_24px_-8px_rgba(0,0,0,0.16)]"
        )}
      >
        {/* Brand Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 pl-1"
          aria-label="BioSpace home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] shadow-xs transition-transform duration-300 ease-out-expo group-hover:scale-105 group-hover:-rotate-6 dark:bg-[#d2e823] dark:text-[#1e2330]">
            <Sparkles className="h-[1.1rem] w-[1.1rem]" strokeWidth={2.4} />
          </span>
          <span className="font-heading text-[1.15rem] font-black tracking-[-0.035em] text-[#1e2330] dark:text-white">
            BioSpace
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[13.5px] font-semibold tracking-[-0.01em] transition-colors duration-150",
                  active
                    ? "bg-[#eff0ec] text-[#1e2330] dark:bg-white/15 dark:text-white"
                    : "text-[#535862] hover:bg-[#eff0ec]/80 hover:text-[#1e2330] dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
                )}
              >
                {t.nav[link.key]}
              </Link>
            );
          })}
        </nav>

        {/* Action Buttons */}
        <div className="hidden items-center gap-2 lg:flex">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openPlatformTour()}
            className="h-9 rounded-full gap-1.5 px-3 text-xs font-semibold text-[#254f1a] hover:bg-[#eff0ec] dark:text-[#d2e823] dark:hover:bg-white/10 cursor-pointer"
            title={t.nav.tour}
          >
            <HelpCircle className="h-4 w-4" />
            <span className="hidden xl:inline">{t.nav.tour}</span>
          </Button>
          <LanguageToggle />
          <ThemeToggle />

          <Link href="/sign-in">
            <button
              type="button"
              className="h-11 rounded-xl bg-[#eff0ec] px-4 text-[13.5px] font-bold text-[#1e2330] transition-all hover:bg-[#e4e6df] active:scale-[0.98] dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              {t.nav.signIn}
            </button>
          </Link>

          <Link href="/sign-up">
            <button
              type="button"
              className="group inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1e2330] px-5 text-[13.5px] font-bold text-white transition-all hover:bg-[#2d3446] active:scale-[0.98] dark:bg-[#d2e823] dark:text-[#1e2330] dark:hover:bg-[#c6dc1f]"
            >
              <span>{t.nav.getStarted}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </Link>
        </div>

        {/* Mobile / Tablet Menu Button */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <LanguageToggle />
          <ThemeToggle />
          <Link href="/sign-up" className="hidden sm:inline-flex">
            <span className="inline-flex h-9 items-center rounded-full bg-[#1e2330] px-4 text-xs font-bold text-white dark:bg-[#d2e823] dark:text-[#1e2330]">
              {t.nav.getStarted}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-marketing-menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-colors hover:bg-[#e5e7e0] dark:bg-white/10 dark:text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-marketing-menu"
          className="pointer-events-auto mx-auto mt-2.5 max-w-[1280px] max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-3xl border border-black/[0.08] bg-white/95 p-4 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.35)] backdrop-blur-2xl animate-in slide-in-from-top-2 duration-200 lg:hidden dark:border-white/15 dark:bg-[#111319]/95"
        >
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#535862] dark:text-zinc-400">
            {t.nav.navigation}
          </p>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-bold transition-colors",
                    active
                      ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                      : "text-[#1e2330] hover:bg-[#eff0ec] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-xl transition-colors",
                      active
                        ? "bg-white/15 text-[#d2e823] dark:bg-[#1e2330]/15 dark:text-[#1e2330]"
                        : "bg-[#eff0ec] text-[#1e2330] dark:bg-white/[0.08] dark:text-zinc-300"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1">{t.nav[link.key]}</span>
                  <ChevronRight className="h-4 w-4 opacity-50 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              openPlatformTour();
            }}
            className="mt-2.5 flex w-full items-center gap-3 rounded-2xl bg-[#e9c0e9]/55 px-3 py-2.5 text-[15px] font-bold text-[#502274] dark:bg-[#502274]/50 dark:text-[#e9c0e9] cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#502274] text-[#e9c0e9]">
              <HelpCircle className="h-4 w-4" />
            </span>
            <span className="flex-1 text-left">{t.nav.tour}</span>
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-black/[0.08] pt-4 dark:border-white/[0.08]">
            <Link href="/sign-in" onClick={() => setMobileMenuOpen(false)}>
              <button
                type="button"
                className="h-12 w-full rounded-2xl bg-[#eff0ec] text-sm font-bold text-[#1e2330] dark:bg-white/10 dark:text-white"
              >
                {t.nav.signIn}
              </button>
            </Link>
            <Link href="/sign-up" onClick={() => setMobileMenuOpen(false)}>
              <button
                type="button"
                className="inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[#1e2330] text-sm font-bold text-white dark:bg-[#d2e823] dark:text-[#1e2330]"
              >
                <span>{t.nav.getStarted}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
