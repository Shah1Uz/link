"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  LayoutDashboard,
  User,
  Link2,
  FolderTree,
  Palette,
  LayoutTemplate,
  BarChart3,
  QrCode,
  Settings,
  Zap,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Users,
  ShoppingBag,
  Calendar,
  Globe,
  AtSign,
  CreditCard,
  Images,
  Lock,
  MessageCircle,
  Music,
  Instagram,
  LogOut,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";
import { openPlatformTour } from "@/lib/tour-bus";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/shared/copy-button";
import { ProfileSwitcher } from "@/components/dashboard/profile-switcher";
import { useDashboard } from "@/context/dashboard-context";
import { useClerk, useUser } from "@clerk/nextjs";
import { useI18n } from "@/components/i18n-provider";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  /** Optional prefix used for "active" detection when the route differs. */
  matchPrefix?: string;
}

export interface DashboardNavGroup {
  label: string;
  items: DashboardNavItem[];
}

/**
 * Single source of truth for dashboard navigation — shared by the desktop
 * sidebar and the mobile drawer in the dashboard header.
 */
export const DASHBOARD_NAV_GROUPS: DashboardNavGroup[] = [
  {
    label: "Studio",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/bio", label: "My Bio Page", icon: User },
      { href: "/dashboard/links", label: "Links", icon: Link2 },
      { href: "/dashboard/messages", label: "Message me", icon: MessageCircle, badge: "NEW" },
      { href: "/dashboard/media", label: "Media Gallery", icon: Images, badge: "NEW" },
      { href: "/dashboard/exclusive", label: "Exclusive Photos", icon: Lock, badge: "NEW" },
      { href: "/dashboard/blocks", label: "Interactive Blocks", icon: Sparkles, badge: "NEW" },
      { href: "/dashboard/stories", label: "Stories (24h)", icon: Sparkles, badge: "NEW" },
      { href: "/dashboard/collections", label: "Collections", icon: FolderTree },
    ],
  },
  {
    label: "Design",
    items: [
      { href: "/dashboard/appearance", label: "Appearance", icon: Palette },
      { href: "/dashboard/music", label: "Music", icon: Music, badge: "NEW" },
      { href: "/dashboard/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/dashboard/qr", label: "QR Studio", icon: QrCode, matchPrefix: "/dashboard/qr" },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/dashboard/instagram", label: "Instagram AutoDM", icon: Instagram, badge: "NEW" },
      { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/dashboard/short-links", label: "Short Links & SEO", icon: Link2, badge: "NEW" },
      { href: "/dashboard/audience", label: "Audience", icon: Users },
      { href: "/dashboard/bookings", label: "Bookings", icon: Calendar, badge: "NEW" },
      { href: "/dashboard/store", label: "Store", icon: ShoppingBag, badge: "SHOP" },
      { href: "/dashboard/card", label: "Donate Card", icon: CreditCard, badge: "NEW" },
      { href: "/dashboard/domains", label: "Domains", icon: Globe, badge: "PRO" },
      { href: "/dashboard/usernames", label: "Username Store", icon: AtSign, badge: "RARE" },
    ],
  },
  {
    label: "Intelligence",
    items: [{ href: "/dashboard/ai", label: "AI Assistant", icon: Sparkles, badge: "AI" }],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/team", label: "Profiles & Team", icon: Users, badge: "NEW" },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function isDashboardNavActive(pathname: string, item: DashboardNavItem) {
  if (item.matchPrefix) {
    return pathname === item.href || pathname.startsWith(item.matchPrefix);
  }
  if (item.href === "/dashboard") return pathname === "/dashboard";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

const BADGE_STYLES = {
  NEW: "border-[#254f1a]/20 bg-[#d2e823]/30 text-[#254f1a] dark:border-[#d2e823]/30 dark:bg-[#d2e823]/20 dark:text-[#d2e823]",
  PRO: "border-[#502274]/20 bg-[#e9c0e9]/60 text-[#502274] dark:border-[#e9c0e9]/25 dark:bg-[#502274]/60 dark:text-[#e9c0e9]",
  AI: "border-[#502274]/25 bg-[#502274] text-[#e9c0e9]",
  SHOP: "border-[#2665d6]/25 bg-[#2665d6]/12 text-[#2665d6] dark:bg-[#2665d6]/25 dark:text-sky-300",
  RARE: "border-amber-400/40 bg-amber-300/30 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200",
} as const;

export function DashboardNavList({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();

  const groupLabels: Record<string, string> = {
    Studio: t.sidebar.groups.studio,
    Design: t.sidebar.groups.design,
    Grow: t.sidebar.groups.grow,
    Intelligence: t.sidebar.groups.intelligence,
    Account: t.sidebar.groups.account,
  };

  const itemLabels: Record<string, string> = {
    "/dashboard": t.sidebar.items.overview,
    "/dashboard/bio": t.sidebar.items.myBio,
    "/dashboard/links": t.sidebar.items.links,
    "/dashboard/messages": t.sidebar.items.messages,
    "/dashboard/media": t.sidebar.items.media,
    "/dashboard/exclusive": t.sidebar.items.exclusive,
    "/dashboard/blocks": t.sidebar.items.blocks,
    "/dashboard/stories": t.sidebar.items.stories,
    "/dashboard/collections": t.sidebar.items.collections,
    "/dashboard/appearance": t.sidebar.items.appearance,
    "/dashboard/music": t.sidebar.items.music,
    "/dashboard/templates": t.sidebar.items.templates,
    "/dashboard/qr": t.sidebar.items.qr,
    "/dashboard/analytics": t.sidebar.items.analytics,
    "/dashboard/instagram": t.sidebar.items.instagram,
    "/dashboard/short-links": t.sidebar.items.shortLinks,
    "/dashboard/audience": t.sidebar.items.audience,
    "/dashboard/bookings": t.sidebar.items.bookings,
    "/dashboard/store": t.sidebar.items.store,
    "/dashboard/card": t.sidebar.items.card,
    "/dashboard/domains": t.sidebar.items.domains,
    "/dashboard/usernames": t.sidebar.items.usernames,
    "/dashboard/ai": t.sidebar.items.ai,
    "/dashboard/team": t.sidebar.items.team,
    "/dashboard/settings": t.sidebar.items.settings,
  };

  return (
    <nav className="space-y-5" aria-label="Dashboard navigation">
      {DASHBOARD_NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-text-secondary/80">
            {groupLabels[group.label] || group.label}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = isDashboardNavActive(pathname, item);
            const localizedLabel = itemLabels[item.href] || item.label;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-full px-3 py-2 text-[13px] font-bold transition-all duration-150 active:scale-[0.99]",
                  isActive
                    ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-[#535862] hover:bg-[#eff0ec] hover:text-[#1e2330] dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                    isActive
                      ? "bg-white/15 text-[#d2e823] dark:bg-[#1e2330]/15 dark:text-[#1e2330]"
                      : "bg-[#eff0ec] text-[#1e2330] group-hover:bg-white dark:bg-white/[0.06] dark:text-zinc-300"
                  )}
                >
                  <Icon className="h-[14px] w-[14px]" strokeWidth={2.25} />
                </span>
                <span className="truncate">{localizedLabel}</span>
                {item.badge && (
                  <span
                    className={cn(
                      "ml-auto shrink-0 rounded-full border px-2 py-[1px] text-[9px] font-black tracking-wide",
                      isActive
                        ? "border-transparent bg-[#d2e823] text-[#1e2330] dark:bg-[#1e2330] dark:text-[#d2e823]"
                        : BADGE_STYLES[item.badge as keyof typeof BADGE_STYLES] ||
                            BADGE_STYLES.NEW
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const { profile, subscriptionTier, isAdmin, userEmail, userRole } = useDashboard();
  const { user: clerkUser } = useUser();
  const { t } = useI18n();
  const clerkEmail = clerkUser?.primaryEmailAddress?.emailAddress?.toLowerCase();

  const isUserAdmin = Boolean(
    isAdmin ||
    clerkEmail === "shahuztech@gmail.com" ||
    userEmail?.toLowerCase() === "shahuztech@gmail.com" ||
    (userRole && (userRole === "SUPER_ADMIN" || userRole === "ADMIN"))
  );

  const username = profile?.username || "creator";
  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/${username}`;
  const clerk = useClerk();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
    } catch (e) {
      console.warn("Logout endpoint error:", e);
    }

    try {
      const cookieNames = [
        "biospace_session",
        "biospace_active_profile",
        "__session",
        "__client_uat",
        "__clerk_db_jwt",
        "__clerk_handshake",
      ];
      cookieNames.forEach((name) => {
        document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0;`;
        if (typeof window !== "undefined" && window.location.hostname) {
          document.cookie = `${name}=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0;`;
        }
      });
    } catch {}

    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {}

    try {
      if (clerk && typeof clerk.signOut === "function") {
        await clerk.signOut({ redirectUrl: "/sign-in" });
        return;
      }
    } catch (err) {
      console.warn("Clerk signOut error:", err);
    }

    window.location.replace("/sign-in");
  };

  return (
    <aside className="sticky top-0 hidden h-screen w-[16.75rem] shrink-0 flex-col border-r border-black/[0.07] bg-white dark:border-white/[0.08] dark:bg-[#111319] lg:flex">
      {/* Brand — matches Homepage Navbar */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/[0.06] px-4 dark:border-white/[0.07]">
        <Link href="/dashboard" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6 dark:bg-[#d2e823] dark:text-[#1e2330]">
            <Sparkles className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <span className="font-heading text-[1.1rem] font-black tracking-[-0.035em] text-[#1e2330] dark:text-white">
            BioSpace
          </span>
        </Link>
        <Badge
          variant={subscriptionTier === "PRO" ? "pro" : "secondary"}
          className="text-[9px] font-black uppercase tracking-wider"
        >
          {subscriptionTier}
        </Badge>
      </div>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-4 scrollbar-none">
        {/* Multi-Profile & Team Switcher */}
        <ProfileSwitcher />

        {/* Public URL — Signature Forest Green Card */}
        <div className="rounded-[1.5rem] bg-[#254f1a] p-3.5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              {t.sidebar.liveLink}
            </span>
            <a
              href={`/${username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white transition-colors hover:bg-white/25"
            >
              <span>{t.sidebar.open}</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <div className="mt-2 flex items-center justify-between gap-1.5">
            <span className="truncate font-mono text-xs font-extrabold text-white">
              /{username}
            </span>
            <CopyButton
              text={publicUrl}
              size="sm"
              className="h-6 rounded-full border-transparent bg-[#d2e823] px-2 text-[10px] font-black text-[#1e2330] hover:bg-[#c5db1e]"
            />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-white/80">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d2e823]/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d2e823]" />
            </span>
            <span>{profile?.isPublished === false ? t.sidebar.profileHidden : t.sidebar.publishedLive}</span>
          </div>
        </div>

        <DashboardNavList pathname={pathname} />
      </div>

      {/* Bottom: plan + admin */}
      <div className="shrink-0 space-y-2 border-t border-black/[0.06] bg-white p-3 dark:border-white/[0.08] dark:bg-[#111319]">
        {subscriptionTier !== "PRO" ? (
          <Link href="/dashboard/upgrade" className="group block">
            <div className="rounded-[1.5rem] bg-[#502274] p-3.5 text-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#d2e823]">
                  <Zap className="h-3.5 w-3.5 fill-current" />
                  <span>{t.sidebar.upgradePro}</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#e9c0e9] transition-transform duration-200 group-hover:translate-x-0.5" />
              </div>
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-white/85">
                {t.sidebar.upgradeSub}
              </p>
            </div>
          </Link>
        ) : (
          <div className="flex items-center gap-2.5 rounded-[1.25rem] bg-[#254f1a] px-3.5 py-2.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
              <Zap className="h-3.5 w-3.5 fill-current" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-black text-[#d2e823]">{t.sidebar.creatorPro}</p>
              <p className="text-[10px] font-medium text-white/80">{t.sidebar.allUnlocked}</p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => openPlatformTour()}
          className="flex w-full items-center justify-between rounded-full bg-[#e9c0e9]/55 px-3.5 py-2 text-[12px] font-extrabold text-[#502274] transition-colors hover:bg-[#e9c0e9]/85 dark:bg-[#502274]/40 dark:text-[#e9c0e9] dark:hover:bg-[#502274]/60 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4" />
            <span>{t.sidebar.tourBtn}</span>
          </div>
          <span className="rounded-full bg-[#502274] px-2 py-0.5 text-[9px] font-black uppercase text-[#e9c0e9]">
            TOUR
          </span>
        </button>

        {isUserAdmin && (
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-full bg-[#254f1a]/10 px-3.5 py-2 text-[12px] font-extrabold text-[#254f1a] transition-colors hover:bg-[#254f1a]/20 dark:bg-[#d2e823]/15 dark:text-[#d2e823]"
          >
            <div className="flex items-center gap-2 truncate">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.sidebar.adminPanel}</span>
            </div>
            <span className="rounded-full bg-[#254f1a] px-2 py-0.5 text-[9px] font-black uppercase text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]">
              ADMIN
            </span>
          </Link>
        )}

        <button
          type="button"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className="flex w-full items-center justify-between rounded-full bg-[#eff0ec] px-3.5 py-2 text-[12px] font-bold text-[#780016] transition-colors hover:bg-rose-100 disabled:opacity-60 dark:bg-white/[0.06] dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <LogOut className="h-3.5 w-3.5" />
            <span>{isSigningOut ? t.sidebar.signingOut : t.sidebar.signOut}</span>
          </div>
        </button>
      </div>
    </aside>
  );
}
