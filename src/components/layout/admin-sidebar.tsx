"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  LayoutTemplate,
  Flag,
  CreditCard,
  Settings,
  History,
  LayoutDashboard,
  ArrowLeft,
  ShoppingBag,
  LifeBuoy,
  Globe,
  AtSign,
  Wallet,
  X,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Admin identity is resolved server-side in `src/app/admin/layout.tsx` and
 * handed to the client sidebar. Every field is optional so the shell still
 * renders when the session payload is partial.
 */
export interface AdminIdentity {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  avatarUrl?: string | null;
}

interface AdminSidebarProps {
  admin?: AdminIdentity;
}

interface AdminNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Aliased routes (e.g. /admin/moderation mirrors /admin/reports). */
  aliases?: string[];
}

const navGroups: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Command",
    items: [{ href: "/admin", label: "Mission Control", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    items: [
      {
        href: "/admin/reports",
        label: "Reports & Moderation",
        icon: Flag,
        aliases: ["/admin/moderation"],
      },
      { href: "/admin/official-page", label: "Official /biospace", icon: Sparkles },
      { href: "/admin/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/admin/marketplace", label: "Marketplace", icon: ShoppingBag },
      { href: "/admin/usernames", label: "Username Store", icon: AtSign },
      { href: "/admin/cards", label: "Donate Cards", icon: Wallet },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "User Management", icon: Users },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
      { href: "/admin/support", label: "Support Tickets", icon: LifeBuoy },
    ],
  },
  {
    label: "Platform",
    items: [
      { href: "/admin/domains", label: "Custom Domains", icon: Globe },
      { href: "/admin/settings", label: "Platform Settings", icon: Settings },
      {
        href: "/admin/audit-logs",
        label: "Audit Logs",
        icon: History,
        aliases: ["/admin/logs"],
      },
    ],
  },
];

/** Event dispatched by the admin header's mobile menu button. */
export const ADMIN_SIDEBAR_TOGGLE_EVENT = "biospace:admin-sidebar-toggle";

function isItemActive(pathname: string | null, item: AdminNavItem) {
  if (!pathname) return false;
  if (pathname === item.href) return true;
  if (pathname.startsWith(`${item.href}/`)) return true;
  return (item.aliases ?? []).some(
    (alias) => pathname === alias || pathname.startsWith(`${alias}/`)
  );
}

function initialsOf(admin?: AdminIdentity) {
  const source = admin?.name?.trim() || admin?.email?.trim() || "Admin";
  const letters = source
    .replace(/[^a-zA-Z0-9]/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  return (letters || "AD").toUpperCase();
}

interface SidebarPanelProps {
  pathname: string | null;
  admin?: AdminIdentity;
  onNavigate?: () => void;
  onClose?: () => void;
}

function SidebarPanel({ pathname, admin, onNavigate, onClose }: SidebarPanelProps) {
  const roleLabel = (admin?.role || "ADMIN").replace(/_/g, " ");

  return (
    <>
      {/* Brand block */}
      <div className="flex h-[4.5rem] shrink-0 items-center justify-between gap-2 border-b border-black/[0.06] px-4 dark:border-white/[0.08]">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="group flex min-w-0 items-center gap-2.5 rounded-full outline-none transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] shadow-xs transition-transform duration-300 group-hover:scale-105 dark:bg-[#d2e823] dark:text-[#1e2330]">
            <ShieldAlert className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-heading text-[16px] font-black tracking-[-0.03em] text-[#1e2330] dark:text-white">
              BioSpace
            </span>
            <span className="mt-0.5 block text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#254f1a] dark:text-[#d2e823]">
              Admin Console
            </span>
          </span>
        </Link>

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[#254f1a] px-2.5 text-[9px] font-black uppercase tracking-[0.12em] text-[#d2e823]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d2e823]" />
            Live
          </span>
        )}
      </div>

      {/* Grouped navigation */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3 scrollbar-none">
        <nav aria-label="Admin navigation" className="pt-1">
          {navGroups.map((group) => (
            <div key={group.label} className="pt-4 first:pt-2">
              <p className="px-2.5 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-text-secondary/70">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(pathname, item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-2.5 rounded-full px-3 py-2 outline-none transition-all duration-150",
                          active
                            ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                            : "text-[#535862] hover:bg-[#eff0ec] hover:text-[#1e2330] dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
                            active
                              ? "bg-white/15 text-[#d2e823] dark:bg-[#1e2330]/15 dark:text-[#1e2330]"
                              : "bg-[#eff0ec] text-[#1e2330] group-hover:bg-white dark:bg-white/[0.06] dark:text-zinc-300"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[13px] leading-6",
                            active ? "font-black" : "font-bold"
                          )}
                        >
                          {item.label}
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 transition-all duration-200",
                            active
                              ? "opacity-90"
                              : "opacity-0 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-60"
                          )}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Admin identity card */}
      <div className="shrink-0 space-y-2 border-t border-black/[0.06] p-3 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5 rounded-[1.25rem] bg-[#502274] p-2.5 text-white">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#d2e823] text-[11px] font-black text-[#1e2330]">
            {admin?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={admin.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              initialsOf(admin)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-extrabold leading-tight text-white">
              {admin?.name || "Administrator"}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-medium leading-tight text-[#e9c0e9]">
              {admin?.email || "admin@biospace.app"}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full bg-[#d2e823]"
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <Badge variant="success" className="gap-1 px-2 py-0.5">
            <ShieldCheck className="h-3 w-3" />
            {roleLabel}
          </Badge>
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-text-secondary/70">
            Restricted
          </span>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="w-full justify-center gap-2 rounded-xl text-xs"
        >
          <Link href="/dashboard" onClick={onNavigate}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Creator Dashboard</span>
          </Link>
        </Button>
      </div>
    </>
  );
}

export function AdminSidebar({ admin }: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // The admin header renders the mobile trigger on every page. A tiny window
  // event keeps both client components in sync without extra providers.
  useEffect(() => {
    const toggle = () => setMobileOpen((open) => !open);
    window.addEventListener(ADMIN_SIDEBAR_TOGGLE_EVENT, toggle);
    return () => window.removeEventListener(ADMIN_SIDEBAR_TOGGLE_EVENT, toggle);
  }, []);

  // Close the drawer on navigation and on Escape.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-screen w-[17rem] shrink-0 flex-col border-r border-black/[0.07] bg-white dark:border-white/[0.08] dark:bg-[#111319] lg:flex">
        <SidebarPanel pathname={pathname} admin={admin} />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn("lg:hidden", mobileOpen ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          aria-label="Close navigation overlay"
          tabIndex={mobileOpen ? 0 : -1}
          inert={!mobileOpen}
          onClick={() => setMobileOpen(false)}
          className={cn(
            "fixed inset-0 z-[60] cursor-default bg-zinc-950/50 backdrop-blur-sm transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
        />
        <aside
          inert={!mobileOpen}
          className={cn(
            "fixed inset-y-0 left-0 z-[61] flex w-[17rem] max-w-[85vw] flex-col border-r border-black/[0.07] bg-white shadow-lift transition-transform duration-300 ease-out-expo dark:border-white/[0.08] dark:bg-[#111319]",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
          aria-label="Admin navigation drawer"
        >
          <SidebarPanel
            pathname={pathname}
            admin={admin}
            onNavigate={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
          />
        </aside>
      </div>
    </>
  );
}
