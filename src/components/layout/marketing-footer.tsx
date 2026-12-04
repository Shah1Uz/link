import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Github,
  Twitter,
  Youtube,
  Instagram,
  Heart,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const footerColumns = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/templates", label: "Templates" },
      { href: "/auction", label: "Username Auction" },
      { href: "/explore", label: "Explore Creators" },
      { href: "/pricing", label: "Pricing Plans" },
      { href: "/shahuztech", label: "Sample Profile" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About BioSpace" },
      { href: "/contact", label: "Contact Support" },
      { href: "/faq", label: "Help & FAQ" },
    ],
  },
  {
    title: "Creator Tools",
    links: [
      { href: "/dashboard/card", label: "Donate Card (Click)" },
      { href: "/dashboard/store", label: "Digital Storefront" },
      { href: "/dashboard/qr-code", label: "QR Studio" },
      { href: "/dashboard/analytics", label: "Real-Time Analytics" },
    ],
  },
  {
    title: "Trust & Legal",
    links: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
    ],
  },
];

const socials = [
  { href: "https://twitter.com", label: "Twitter", icon: Twitter },
  { href: "https://github.com", label: "GitHub", icon: Github },
  { href: "https://youtube.com", label: "YouTube", icon: Youtube },
  { href: "https://instagram.com", label: "Instagram", icon: Instagram },
];

interface MarketingFooterProps {
  variant?: "default" | "linktree";
}

export function MarketingFooter({ variant = "default" }: MarketingFooterProps) {
  const isLinktree = variant === "linktree";

  return (
    <footer
      className={cn(
        "relative w-full px-3 sm:px-6",
        isLinktree
          ? "bg-[#502274] pb-10 pt-2 sm:pb-14"
          : "border-t border-border/70 bg-surface/60 py-10 dark:bg-zinc-950/60 sm:py-12"
      )}
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="rounded-[2rem] border border-black/[0.06] bg-white px-6 py-10 text-[#1e2330] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.28)] dark:border-white/[0.08] dark:bg-zinc-950 dark:text-zinc-100 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          {/* Top Columns Grid */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h4 className="mb-4 font-heading text-sm font-black tracking-[-0.01em] text-[#1e2330] dark:text-white">
                  {column.title}
                </h4>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1 text-[13.5px] font-medium text-[#535862] transition-colors duration-150 hover:text-[#1e2330] dark:text-zinc-400 dark:hover:text-white"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Action Bar: Login / Sign up + Social Pills */}
          <div className="mt-12 flex flex-col gap-6 border-t border-black/[0.08] pt-8 dark:border-white/[0.08] md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/sign-in">
                <span className="inline-flex h-12 items-center justify-center rounded-xl bg-[#eff0ec] px-6 text-sm font-bold text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white dark:hover:bg-white/15">
                  Log in
                </span>
              </Link>
              <Link href="/sign-up">
                <span className="inline-flex h-12 items-center justify-center rounded-full bg-[#d2e823] px-7 text-sm font-black text-[#1e2330] transition-transform hover:brightness-95 active:scale-[0.98]">
                  Get started for free
                </span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#eff0ec] px-3.5 py-2 text-[11px] font-bold text-[#254f1a] dark:bg-white/[0.07] dark:text-[#d2e823]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                All systems operational
              </div>

              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1e2330] text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#254f1a] hover:text-[#d2e823] dark:bg-white/10 dark:hover:bg-[#d2e823] dark:hover:text-[#1e2330]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Brand Footer Mark */}
          <div className="mt-10 flex flex-col justify-between gap-4 border-t border-black/[0.06] pt-6 dark:border-white/[0.06] sm:flex-row sm:items-center">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5"
              aria-label="BioSpace home"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] transition-transform duration-300 group-hover:scale-105 dark:bg-[#d2e823] dark:text-[#1e2330]">
                <Sparkles className="h-[1.1rem] w-[1.1rem]" strokeWidth={2.3} />
              </span>
              <span className="font-heading text-lg font-black tracking-[-0.03em] text-[#1e2330] dark:text-white">
                BioSpace
              </span>
            </Link>

            <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#535862] dark:text-zinc-400">
              <span>&copy; {new Date().getFullYear()} BioSpace Inc.</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                Crafted with <Heart className="h-3 w-3 fill-rose-500 text-rose-500" /> for creators worldwide.
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
