"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, Loader2, Users } from "lucide-react";
import { useDashboard } from "@/context/dashboard-context";

export function WorkspaceBanner() {
  const { activeWorkspace, switchWorkspace } = useDashboard();
  const [switching, setSwitching] = useState(false);

  if (!activeWorkspace || activeWorkspace.isPrimary) return null;

  const handleBackToPrimary = async () => {
    if (switching) return;
    setSwitching(true);
    try {
      await switchWorkspace(null);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div
      className={
        activeWorkspace.isSharedTeam
          ? "flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
          : "flex flex-wrap items-center justify-between gap-2 border-b border-[#254f1a]/20 bg-[#254f1a] px-4 py-2 text-xs font-bold text-white"
      }
    >
      <div className="flex items-center gap-2 min-w-0">
        {activeWorkspace.isSharedTeam ? (
          <Users className="h-3.5 w-3.5 shrink-0 text-indigo-200" />
        ) : (
          <Layers className="h-3.5 w-3.5 shrink-0 text-[#d2e823]" />
        )}
        <span className="truncate">
          {activeWorkspace.isSharedTeam ? "Team Workspace:" : "Active BioSpace:"}{" "}
          <strong className="font-mono">@{activeWorkspace.username}</strong>
        </span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide">
          {activeWorkspace.role}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/team"
          className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-extrabold text-white transition-colors hover:bg-white/25"
        >
          Profiles & Team
        </Link>
        <button
          type="button"
          disabled={switching}
          onClick={handleBackToPrimary}
          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1e2330] transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          {switching ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <ArrowLeft className="h-3 w-3" />
          )}
          <span>
            Back to {activeWorkspace.primaryUsername ? `@${activeWorkspace.primaryUsername}` : "Primary"}
          </span>
        </button>
      </div>
    </div>
  );
}
