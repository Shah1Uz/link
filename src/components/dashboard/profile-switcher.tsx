"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Loader2, Plus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/context/dashboard-context";

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

export function ProfileSwitcher() {
  const { profile, workspaces, activeWorkspace, switchWorkspace } = useDashboard();
  const [open, setOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!profile) return null;

  const ownedProfiles = workspaces.filter((w) => !w.isSharedTeam);
  const teamProfiles = workspaces.filter((w) => w.isSharedTeam);

  const handleSelect = async (targetProfileId: string, isPrimary: boolean) => {
    if (targetProfileId === profile.id || switchingId) {
      setOpen(false);
      return;
    }
    setSwitchingId(targetProfileId);
    try {
      await switchWorkspace(isPrimary ? null : targetProfileId);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-2xl border border-black/[0.08] bg-[#f7f7f5] px-2.5 py-2 text-left transition-all hover:border-black/[0.16] hover:bg-[#eff0ec] dark:border-white/[0.1] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] cursor-pointer"
        aria-expanded={open}
        aria-label="Switch BioSpace profile"
      >
        <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[#254f1a] text-xs font-black text-[#d2e823] flex items-center justify-center">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.displayName || profile.username}
              className="h-full w-full object-cover"
            />
          ) : (
            (profile.displayName || profile.username).slice(0, 1).toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[12px] font-extrabold text-[#1e2330] dark:text-white">
              @{profile.username}
            </p>
            {activeWorkspace?.isSharedTeam && (
              <span className="shrink-0 rounded-full bg-indigo-500/15 px-1.5 py-[1px] text-[8.5px] font-black uppercase text-indigo-600 dark:text-indigo-300">
                Team
              </span>
            )}
          </div>
          <p className="truncate text-[10.5px] font-semibold text-[#535862] dark:text-zinc-400">
            {workspaces.length > 1
              ? `${workspaces.length} profiles · ${ROLE_LABELS[activeWorkspace?.role || "OWNER"]}`
              : "Switch or add profile"}
          </p>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-[#535862] transition-transform duration-150 dark:text-zinc-400",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-black/[0.1] bg-white p-1.5 shadow-xl dark:border-white/[0.12] dark:bg-[#161922]">
          <div className="max-h-64 space-y-1 overflow-y-auto scrollbar-none">
            {ownedProfiles.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#535862] dark:text-zinc-400">
                  My Profiles
                </p>
                {ownedProfiles.map((item) => {
                  const isActive = item.profileId === profile.id;
                  const isBusy = switchingId === item.profileId;
                  return (
                    <button
                      key={item.profileId}
                      type="button"
                      disabled={Boolean(switchingId)}
                      onClick={() => handleSelect(item.profileId, item.isPrimary)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer",
                        isActive
                          ? "bg-[#254f1a]/10 text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]"
                          : "text-[#1e2330] hover:bg-[#f3f3f1] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                      )}
                    >
                      <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-[#254f1a] text-[10px] font-black text-[#d2e823] flex items-center justify-center">
                        {item.avatarUrl ? (
                          <img
                            src={item.avatarUrl}
                            alt={item.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          item.username.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-bold">@{item.username}</p>
                        <p className="truncate text-[9.5px] opacity-70">
                          {item.isPrimary ? "Primary" : `${item.linksCount} links`}
                        </p>
                      </div>
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      ) : isActive ? (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}

            {teamProfiles.length > 0 && (
              <div className="pt-1">
                <p className="px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Team Profiles
                </p>
                {teamProfiles.map((item) => {
                  const isActive = item.profileId === profile.id;
                  const isBusy = switchingId === item.profileId;
                  return (
                    <button
                      key={item.profileId}
                      type="button"
                      disabled={Boolean(switchingId)}
                      onClick={() => handleSelect(item.profileId, false)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer",
                        isActive
                          ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                          : "text-[#1e2330] hover:bg-[#f3f3f1] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                      )}
                    >
                      <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-indigo-600 text-[10px] font-black text-white flex items-center justify-center">
                        {item.avatarUrl ? (
                          <img
                            src={item.avatarUrl}
                            alt={item.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          item.username.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-bold">@{item.username}</p>
                        <p className="truncate text-[9.5px] opacity-70">
                          {ROLE_LABELS[item.role] || item.role}
                        </p>
                      </div>
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      ) : isActive ? (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-1.5 space-y-1 border-t border-black/[0.07] pt-1.5 dark:border-white/[0.08]">
            <Link
              href="/dashboard/team?create=1"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-[11.5px] font-extrabold text-[#254f1a] hover:bg-[#254f1a]/10 dark:text-[#d2e823] dark:hover:bg-[#d2e823]/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create new BioSpace</span>
            </Link>
            <Link
              href="/dashboard/team"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-[11.5px] font-bold text-[#535862] hover:bg-[#f3f3f1] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Manage Profiles & Team</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
