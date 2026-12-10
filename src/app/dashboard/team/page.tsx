"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import {
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Layers,
  Link2,
  Loader2,
  Mail,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { useDashboard, type WorkspaceItem } from "@/context/dashboard-context";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PendingInviteItem {
  id: string;
  profileId: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: string;
  inviteToken: string;
  invitedByName: string;
  createdAt: string;
}

interface TeamMemberItem {
  id: string;
  userId: string | null;
  email: string;
  name: string | null;
  avatar: string | null;
  role: "ADMIN" | "EDITOR" | "VIEWER" | string;
  status: "PENDING" | "ACTIVE" | string;
  inviteToken?: string;
  invitedByName?: string | null;
  createdAt: string;
  acceptedAt: string | null;
}

interface TeamOwnerInfo {
  id: string;
  name: string | null;
  email: string;
  avatar: string | null;
  role: string;
}

const CATEGORIES = [
  { value: "CREATOR", label: "Creator" },
  { value: "BUSINESS", label: "Business / Brand" },
  { value: "ECOMMERCE", label: "Shop / Store" },
  { value: "MUSIC", label: "Music / Artist" },
  { value: "TECH", label: "Tech / Dev" },
  { value: "EDUCATION", label: "Education" },
  { value: "PERSONAL", label: "Personal" },
];

const ROLE_META: Record<
  string,
  { label: string; desc: string; badgeClass: string }
> = {
  OWNER: {
    label: "Owner",
    desc: "Full control over profile, billing, team & deletion",
    badgeClass:
      "bg-[#254f1a]/15 text-[#254f1a] dark:bg-[#d2e823]/20 dark:text-[#d2e823]",
  },
  ADMIN: {
    label: "Admin",
    desc: "Edit everything & invite or manage team members",
    badgeClass:
      "bg-purple-500/15 text-purple-700 dark:bg-purple-400/20 dark:text-purple-300",
  },
  EDITOR: {
    label: "Editor",
    desc: "Manage links, blocks, media, store & appearance",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:bg-sky-400/20 dark:text-sky-300",
  },
  VIEWER: {
    label: "Viewer",
    desc: "View profile setup, insights & analytics",
    badgeClass:
      "bg-zinc-500/15 text-zinc-700 dark:bg-zinc-400/20 dark:text-zinc-300",
  },
};

function TeamStudioContent() {
  const { L } = useI18n();
  const searchParams = useSearchParams();
  const { profile, switchWorkspace, setWorkspaces } = useDashboard();

  const [activeTab, setActiveTab] = useState<"profiles" | "team">("profiles");
  const [loading, setLoading] = useState(true);

  // Workspaces state
  const [workspaceList, setWorkspaceList] = useState<WorkspaceItem[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(profile?.id || null);
  const [pendingInvites, setPendingInvites] = useState<PendingInviteItem[]>([]);
  const [limits, setLimits] = useState({ ownedCount: 1, maxOwnedProfiles: 5, canCreateMore: true });

  // Create new profile form
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newBio, setNewBio] = useState("");
  const [newCategory, setNewCategory] = useState("CREATOR");
  const [cloneTheme, setCloneTheme] = useState(true);
  const [switchAfterCreate, setSwitchAfterCreate] = useState(true);
  const [creating, setCreating] = useState(false);

  // Switching / Deleting state
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Team members state
  const [teamLoading, setTeamLoading] = useState(true);
  const [callerRole, setCallerRole] = useState<string>("OWNER");
  const [canManageTeam, setCanManageTeam] = useState(true);
  const [ownerInfo, setOwnerInfo] = useState<TeamOwnerInfo | null>(null);
  const [members, setMembers] = useState<TeamMemberItem[]>([]);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "EDITOR" | "VIEWER">("EDITOR");
  const [inviting, setInviting] = useState(false);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  // Token invite from URL ?accept=...
  const acceptTokenFromUrl = searchParams.get("accept");
  const [processingUrlInvite, setProcessingUrlInvite] = useState(false);
  const [urlInviteDone, setUrlInviteDone] = useState(false);

  const loadWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/workspaces");
      if (res.ok) {
        const data = await res.json();
        setWorkspaceList(data.workspaces || []);
        setWorkspaces(data.workspaces || []);
        setActiveProfileId(data.activeProfileId || null);
        setPendingInvites(data.pendingInvites || []);
        if (data.limits) setLimits(data.limits);
      }
    } catch (err) {
      console.error("Failed to fetch workspaces:", err);
    } finally {
      setLoading(false);
    }
  }, [setWorkspaces]);

  const loadTeamMembers = useCallback(async () => {
    try {
      setTeamLoading(true);
      const res = await fetch("/api/team/members");
      if (res.ok) {
        const data = await res.json();
        setCallerRole(data.callerRole || "OWNER");
        setCanManageTeam(Boolean(data.canManageTeam));
        setOwnerInfo(data.owner || null);
        setMembers(data.members || []);
      }
    } catch (err) {
      console.error("Failed to fetch team members:", err);
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaces();
    loadTeamMembers();
  }, [loadWorkspaces, loadTeamMembers]);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setActiveTab("profiles");
      setShowCreateModal(true);
    }
  }, [searchParams]);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = newUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (cleanUsername.length < 3) {
      toast.error("Username must be at least 3 characters (letters, numbers, _ or -)");
      return;
    }
    if (!newDisplayName.trim()) {
      toast.error("Display name is required");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          displayName: newDisplayName.trim(),
          bio: newBio.trim(),
          category: newCategory,
          cloneTheme,
          switchAfterCreate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not create profile");
        return;
      }

      toast.success(`Created @${cleanUsername}!`);
      setShowCreateModal(false);
      setNewUsername("");
      setNewDisplayName("");
      setNewBio("");

      if (switchAfterCreate) {
        window.location.href = "/dashboard/links";
      } else {
        await loadWorkspaces();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSwitchProfile = async (item: WorkspaceItem) => {
    if (item.profileId === activeProfileId || switchingId) return;
    setSwitchingId(item.profileId);
    try {
      await switchWorkspace(item.isPrimary ? null : item.profileId);
    } catch {
      toast.error("Failed to switch profile");
      setSwitchingId(null);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    setDeletingId(profileId);
    try {
      const res = await fetch(`/api/workspaces/${profileId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not delete profile");
        return;
      }
      toast.success("Secondary BioSpace profile deleted");
      setConfirmDeleteId(null);
      if (data.switchedBackToPrimary) {
        window.location.reload();
      } else {
        await loadWorkspaces();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setInviting(true);
    try {
      const res = await fetch("/api/team/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: inviteRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to send invitation");
        return;
      }

      toast.success(`Invited ${email} as ${ROLE_META[inviteRole]?.label || inviteRole}`);
      setInviteEmail("");
      await loadTeamMembers();
    } finally {
      setInviting(false);
    }
  };

  const handleUpdateRole = async (memberId: string, role: string) => {
    setBusyMemberId(memberId);
    try {
      const res = await fetch(`/api/team/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to update role");
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role } : m))
      );
      toast.success("Member role updated");
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setBusyMemberId(memberId);
    try {
      const res = await fetch(`/api/team/members/${memberId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to remove member");
        return;
      }
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      toast.success("Member removed");
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRespondInvite = async (
    params: { memberId?: string; token?: string },
    action: "accept" | "decline",
    switchToProfile = false
  ) => {
    setProcessingUrlInvite(true);
    try {
      const res = await fetch("/api/team/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, action, switchToProfile }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not process invitation");
        return;
      }
      if (action === "accept") {
        toast.success(`Joined @${data.username} as ${data.role}!`);
        setUrlInviteDone(true);
        if (switchToProfile) {
          window.location.href = "/dashboard/team";
          return;
        }
      } else {
        toast.success("Invitation declined");
        setUrlInviteDone(true);
      }
      await loadWorkspaces();
    } finally {
      setProcessingUrlInvite(false);
    }
  };

  const copyInviteLink = async (member: TeamMemberItem) => {
    if (!member.inviteToken) return;
    const url = `${window.location.origin}/dashboard/team?accept=${member.inviteToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInviteId(member.id);
      toast.success("Invite link copied! Share it via Telegram, WhatsApp, or Email.");
      setTimeout(() => setCopiedInviteId(null), 2000);
    } catch {
      toast.error("Could not copy invite link");
    }
  };

  const ownedProfiles = workspaceList.filter((w) => !w.isSharedTeam);
  const sharedProfiles = workspaceList.filter((w) => w.isSharedTeam);

  return (
    <div className="min-h-screen w-full">
      <DashboardHeader
        title={L("Profillar va Jamoa", "Профили и Команда", "Profiles & Team")}
        description={L(
          "Bitta hisobdan bir nechta BioSpace sahifalarini boshqaring va jamoangiz bilan hamkorlik qiling.",
          "Управляйте несколькими страницами BioSpace с одного аккаунта и работайте вместе с командой.",
          "Manage multiple BioSpace pages from one account and collaborate with your team."
        )}
        action={
          <button
            type="button"
            onClick={() => {
              setActiveTab("profiles");
              setShowCreateModal(true);
            }}
            disabled={!limits.canCreateMore}
            className="inline-flex items-center gap-2 rounded-full bg-[#254f1a] px-4 py-2 text-xs font-extrabold text-[#d2e823] shadow-sm transition-transform hover:scale-[1.02] disabled:opacity-50 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{L("Yangi BioSpace", "Новый BioSpace", "New BioSpace")}</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {/* Direct Invite Token Banner from URL ?accept=... */}
        {acceptTokenFromUrl && !urlInviteDone && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-indigo-500/25 bg-indigo-50 p-5 dark:border-indigo-400/25 dark:bg-indigo-950/40">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-black text-[#1e2330] dark:text-white">
                  You&apos;ve been invited to collaborate on a BioSpace team!
                </p>
                <p className="text-xs font-medium text-[#535862] dark:text-zinc-300">
                  Accept this invite to access and manage the shared BioSpace profile.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={processingUrlInvite}
                onClick={() =>
                  handleRespondInvite({ token: acceptTokenFromUrl }, "decline", false)
                }
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-[#535862] hover:bg-zinc-50 dark:border-white/10 dark:bg-white/10 dark:text-zinc-200 cursor-pointer"
              >
                Decline
              </button>
              <button
                type="button"
                disabled={processingUrlInvite}
                onClick={() =>
                  handleRespondInvite({ token: acceptTokenFromUrl }, "accept", true)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {processingUrlInvite ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Accept &amp; Open Profile</span>
              </button>
            </div>
          </div>
        )}

        {/* Pending Invitations sent to your email */}
        {pendingInvites.length > 0 && (
          <div className="space-y-3 rounded-3xl border border-amber-500/25 bg-amber-50/80 p-5 dark:border-amber-400/20 dark:bg-amber-950/25">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-black text-[#1e2330] dark:text-white">
                Pending Team Invitations ({pendingInvites.length})
              </h2>
            </div>
            <div className="space-y-2.5">
              {pendingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white p-3.5 dark:border-white/[0.08] dark:bg-[#151822]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-xs font-black text-white">
                      {inv.avatarUrl ? (
                        <img
                          src={inv.avatarUrl}
                          alt={inv.username}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        inv.username.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#1e2330] dark:text-white">
                        @{inv.username}
                        <span className="ml-2 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-300">
                          {ROLE_META[inv.role]?.label || inv.role}
                        </span>
                      </p>
                      <p className="truncate text-xs text-[#535862] dark:text-zinc-400">
                        Invited by {inv.invitedByName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={processingUrlInvite}
                      onClick={() => handleRespondInvite({ memberId: inv.id }, "decline")}
                      className="rounded-full border border-black/10 px-3.5 py-1.5 text-xs font-bold text-[#535862] hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/10 cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={processingUrlInvite}
                      onClick={() => handleRespondInvite({ memberId: inv.id }, "accept", true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a] px-4 py-1.5 text-xs font-extrabold text-[#d2e823] hover:opacity-95 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Accept</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Stats + Segmented Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-full border border-black/[0.08] bg-white p-1 shadow-xs dark:border-white/[0.1] dark:bg-[#151822]">
            <button
              type="button"
              onClick={() => setActiveTab("profiles")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer",
                activeTab === "profiles"
                  ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                  : "text-[#535862] hover:text-[#1e2330] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>My Profiles ({workspaceList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer",
                activeTab === "team"
                  ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                  : "text-[#535862] hover:text-[#1e2330] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Team ({members.length + 1})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-[#535862] dark:text-zinc-400">
            <span className="rounded-full bg-white px-3 py-1.5 border border-black/[0.07] dark:border-white/[0.08] dark:bg-[#151822]">
              Owned: <strong className="text-[#1e2330] dark:text-white">{limits.ownedCount}/{limits.maxOwnedProfiles}</strong>
            </span>
            {sharedProfiles.length > 0 && (
              <span className="rounded-full bg-indigo-500/10 px-3 py-1.5 text-indigo-700 dark:text-indigo-300">
                Shared Teams: <strong>{sharedProfiles.length}</strong>
              </span>
            )}
          </div>
        </div>

        {/* TAB 1: MULTI-PROFILE MANAGEMENT */}
        {activeTab === "profiles" && (
          <div className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center rounded-3xl border border-black/[0.06] bg-white py-16 dark:border-white/[0.08] dark:bg-[#151822]">
                <Loader2 className="h-6 w-6 animate-spin text-[#254f1a] dark:text-[#d2e823]" />
              </div>
            ) : (
              <>
                {/* Owned BioSpace Profiles */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black uppercase tracking-wider text-[#535862] dark:text-zinc-400">
                      Your BioSpace Pages
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      disabled={!limits.canCreateMore}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#254f1a] hover:underline disabled:opacity-40 dark:text-[#d2e823] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add another profile</span>
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {ownedProfiles.map((item) => {
                      const isActive = item.profileId === activeProfileId;
                      const isSwitching = switchingId === item.profileId;
                      const isConfirmingDelete = confirmDeleteId === item.profileId;

                      return (
                        <div
                          key={item.profileId}
                          className={cn(
                            "relative flex flex-col justify-between gap-4 rounded-3xl border p-5 transition-all",
                            isActive
                              ? "border-[#254f1a] bg-white shadow-md ring-2 ring-[#254f1a]/15 dark:border-[#d2e823] dark:bg-[#151822] dark:ring-[#d2e823]/20"
                              : "border-black/[0.07] bg-white hover:border-black/[0.15] dark:border-white/[0.08] dark:bg-[#151822]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#254f1a] text-sm font-black text-[#d2e823]">
                                {item.avatarUrl ? (
                                  <img
                                    src={item.avatarUrl}
                                    alt={item.displayName || item.username}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  (item.displayName || item.username).slice(0, 1).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="truncate text-sm font-black text-[#1e2330] dark:text-white">
                                    {item.displayName || `@${item.username}`}
                                  </h3>
                                  {item.isPrimary && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-black uppercase text-amber-800 dark:text-amber-300">
                                      <Crown className="h-2.5 w-2.5" />
                                      Primary
                                    </span>
                                  )}
                                </div>
                                <p className="truncate font-mono text-xs font-semibold text-[#535862] dark:text-zinc-400">
                                  /{item.username}
                                </p>
                              </div>
                            </div>

                            {isActive && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#254f1a] px-2.5 py-1 text-[10px] font-black uppercase text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]">
                                <CheckCircle2 className="h-3 w-3" />
                                Active
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#535862] dark:text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <Link2 className="h-3.5 w-3.5" />
                              {item.linksCount} links
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5" />
                              {item.viewsCount} views
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              {item.membersCount + 1} team
                            </span>
                          </div>

                          {isConfirmingDelete ? (
                            <div className="flex items-center justify-between gap-2 rounded-2xl bg-rose-50 px-3 py-2 text-xs dark:bg-rose-950/40">
                              <span className="font-bold text-rose-700 dark:text-rose-300">
                                Permanently delete @{item.username}?
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#535862] dark:bg-white/10 dark:text-zinc-200 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === item.profileId}
                                  onClick={() => handleDeleteProfile(item.profileId)}
                                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                                >
                                  {deletingId === item.profileId && (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  )}
                                  Delete
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-2">
                                {!isActive ? (
                                  <button
                                    type="button"
                                    disabled={Boolean(switchingId)}
                                    onClick={() => handleSwitchProfile(item)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a] px-4 py-1.5 text-xs font-extrabold text-[#d2e823] transition-opacity hover:opacity-95 disabled:opacity-50 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
                                  >
                                    {isSwitching ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                    )}
                                    <span>Switch &amp; Edit</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab("team")}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#eff0ec] px-3.5 py-1.5 text-xs font-extrabold text-[#1e2330] hover:bg-[#e4e5e0] dark:bg-white/[0.08] dark:text-white cursor-pointer"
                                  >
                                    <Users className="h-3.5 w-3.5" />
                                    <span>Manage Team</span>
                                  </button>
                                )}

                                <a
                                  href={`/${item.username}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-[#535862] hover:bg-[#f3f3f1] dark:border-white/[0.1] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
                                >
                                  <span>Live</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>

                              {!item.isPrimary && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.profileId)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                                  title="Delete secondary profile"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Create New BioSpace Card */}
                    {limits.canCreateMore && (
                      <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="flex min-h-[172px] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-black/[0.12] bg-white/50 p-6 text-center transition-all hover:border-[#254f1a] hover:bg-white dark:border-white/[0.12] dark:bg-white/[0.02] dark:hover:border-[#d2e823] dark:hover:bg-white/[0.04] cursor-pointer"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#254f1a]/10 text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
                          <Plus className="h-5 w-5" />
                        </span>
                        <span className="text-sm font-black text-[#1e2330] dark:text-white">
                          Create New BioSpace Profile
                        </span>
                        <span className="max-w-xs text-xs font-medium text-[#535862] dark:text-zinc-400">
                          Launch a separate bio link page for a side project, brand, store, or client.
                        </span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Shared Team Profiles */}
                {sharedProfiles.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Shared Team Profiles
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {sharedProfiles.map((item) => {
                        const isActive = item.profileId === activeProfileId;
                        const isSwitching = switchingId === item.profileId;
                        return (
                          <div
                            key={item.profileId}
                            className={cn(
                              "flex flex-col justify-between gap-4 rounded-3xl border p-5",
                              isActive
                                ? "border-indigo-500 bg-white shadow-md ring-2 ring-indigo-500/20 dark:bg-[#151822]"
                                : "border-black/[0.07] bg-white dark:border-white/[0.08] dark:bg-[#151822]"
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-sm font-black text-white">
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
                                <div className="min-w-0">
                                  <h3 className="truncate text-sm font-black text-[#1e2330] dark:text-white">
                                    {item.displayName || `@${item.username}`}
                                  </h3>
                                  <p className="truncate font-mono text-xs text-[#535862] dark:text-zinc-400">
                                    /{item.username}
                                  </p>
                                  {item.ownerEmail && (
                                    <p className="truncate text-[11px] text-[#535862] dark:text-zinc-400">
                                      Owner: {item.ownerName || item.ownerEmail}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span
                                className={cn(
                                  "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase",
                                  ROLE_META[item.role]?.badgeClass
                                )}
                              >
                                {ROLE_META[item.role]?.label || item.role}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {!isActive ? (
                                <button
                                  type="button"
                                  disabled={Boolean(switchingId)}
                                  onClick={() => handleSwitchProfile(item)}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
                                >
                                  {isSwitching ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <ArrowRightLeft className="h-3.5 w-3.5" />
                                  )}
                                  <span>Switch to Team</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Currently Active
                                </span>
                              )}
                              <a
                                href={`/${item.username}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-[#535862] hover:bg-[#f3f3f1] dark:border-white/[0.1] dark:text-zinc-300"
                              >
                                <span>Live</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: TEAM COLLABORATORS */}
        {activeTab === "team" && (
          <div className="space-y-6">
            {/* Active Profile Team Header + Invite Form */}
            <div className="rounded-3xl border border-black/[0.07] bg-white p-6 shadow-xs dark:border-white/[0.08] dark:bg-[#151822]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.07]">
                <div>
                  <h2 className="text-base font-black text-[#1e2330] dark:text-white">
                    Team for <span className="font-mono text-[#254f1a] dark:text-[#d2e823]">@{profile?.username}</span>
                  </h2>
                  <p className="text-xs font-medium text-[#535862] dark:text-zinc-400">
                    Invite managers, designers, or editors to collaborate on this BioSpace without sharing your password.
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-black uppercase",
                    ROLE_META[callerRole]?.badgeClass
                  )}
                >
                  Your Role: {ROLE_META[callerRole]?.label || callerRole}
                </span>
              </div>

              {canManageTeam ? (
                <form onSubmit={handleInviteMember} className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@example.com"
                      className="w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] py-2.5 pl-10 pr-4 text-sm font-semibold text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:focus:border-[#d2e823]"
                    />
                  </div>

                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "ADMIN" | "EDITOR" | "VIEWER")
                    }
                    className="rounded-2xl border border-black/[0.1] bg-[#f7f7f5] px-4 py-2.5 text-sm font-bold text-[#1e2330] outline-none focus:border-[#254f1a] dark:border-white/[0.1] dark:bg-[#1d212e] dark:text-white"
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="EDITOR">Editor</option>
                    <option value="VIEWER">Viewer</option>
                  </select>

                  <button
                    type="submit"
                    disabled={inviting}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#254f1a] px-5 py-2.5 text-xs font-extrabold text-[#d2e823] transition-opacity hover:opacity-95 disabled:opacity-50 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
                  >
                    {inviting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    <span>Invite Member</span>
                  </button>
                </form>
              ) : (
                <div className="mt-4 rounded-2xl bg-[#f3f3f1] px-4 py-3 text-xs font-semibold text-[#535862] dark:bg-white/[0.04] dark:text-zinc-400">
                  Only the profile owner or admins can invite or remove team members.
                </div>
              )}

              {/* Members List */}
              <div className="mt-6 space-y-2.5">
                {teamLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-[#254f1a] dark:text-[#d2e823]" />
                  </div>
                ) : (
                  <>
                    {/* Owner row */}
                    {ownerInfo && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-[#fafaf8] p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#254f1a] text-xs font-black text-[#d2e823]">
                            {ownerInfo.avatar ? (
                              <img
                                src={ownerInfo.avatar}
                                alt={ownerInfo.name || ownerInfo.email}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              (ownerInfo.name || ownerInfo.email).slice(0, 1).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-[#1e2330] dark:text-white">
                              {ownerInfo.name || ownerInfo.email}
                            </p>
                            <p className="truncate text-xs text-[#535862] dark:text-zinc-400">
                              {ownerInfo.email}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#254f1a]/15 px-3 py-1 text-[11px] font-black uppercase text-[#254f1a] dark:bg-[#d2e823]/20 dark:text-[#d2e823]">
                          <Crown className="h-3 w-3" />
                          Owner
                        </span>
                      </div>
                    )}

                    {/* Collaborators */}
                    {members.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-black/[0.1] py-8 text-center dark:border-white/[0.1]">
                        <Users className="mx-auto h-7 w-7 text-zinc-400" />
                        <p className="mt-2 text-sm font-bold text-[#1e2330] dark:text-white">
                          No collaborators yet
                        </p>
                        <p className="text-xs text-[#535862] dark:text-zinc-400">
                          Invite a teammate by email above and share the invite link.
                        </p>
                      </div>
                    ) : (
                      members.map((member) => (
                        <div
                          key={member.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white p-3.5 dark:border-white/[0.07] dark:bg-[#191d28]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600/15 text-xs font-black text-indigo-700 dark:text-indigo-300">
                              {member.avatar ? (
                                <img
                                  src={member.avatar}
                                  alt={member.name || member.email}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                (member.name || member.email).slice(0, 1).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-extrabold text-[#1e2330] dark:text-white">
                                  {member.name || member.email}
                                </p>
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase",
                                    member.status === "ACTIVE"
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  )}
                                >
                                  {member.status === "ACTIVE" ? "Active" : "Pending"}
                                </span>
                              </div>
                              <p className="truncate text-xs text-[#535862] dark:text-zinc-400">
                                {member.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {member.status === "PENDING" && member.inviteToken && (
                              <button
                                type="button"
                                onClick={() => copyInviteLink(member)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#f7f7f5] px-3 py-1.5 text-[11px] font-extrabold text-[#1e2330] hover:bg-[#eff0ec] dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-white cursor-pointer"
                              >
                                {copiedInviteId === member.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy Invite Link</span>
                                  </>
                                )}
                              </button>
                            )}

                            {canManageTeam ? (
                              <>
                                <select
                                  disabled={busyMemberId === member.id}
                                  value={member.role}
                                  onChange={(e) => handleUpdateRole(member.id, e.target.value)}
                                  className="rounded-full border border-black/[0.1] bg-[#f7f7f5] px-3 py-1.5 text-xs font-bold text-[#1e2330] dark:border-white/[0.1] dark:bg-[#141720] dark:text-white"
                                >
                                  <option value="ADMIN">Admin</option>
                                  <option value="EDITOR">Editor</option>
                                  <option value="VIEWER">Viewer</option>
                                </select>
                                <button
                                  type="button"
                                  disabled={busyMemberId === member.id}
                                  onClick={() => handleRemoveMember(member.id)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                                  title="Remove member"
                                >
                                  {busyMemberId === member.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </button>
                              </>
                            ) : (
                              <span
                                className={cn(
                                  "rounded-full px-3 py-1 text-[11px] font-black uppercase",
                                  ROLE_META[member.role]?.badgeClass
                                )}
                              >
                                {ROLE_META[member.role]?.label || member.role}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Role Permissions Guide */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(["OWNER", "ADMIN", "EDITOR", "VIEWER"] as const).map((r) => (
                <div
                  key={r}
                  className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/[0.08] dark:bg-[#151822]"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-[#254f1a] dark:text-[#d2e823]" />
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-black uppercase",
                        ROLE_META[r].badgeClass
                      )}
                    >
                      {ROLE_META[r].label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#535862] dark:text-zinc-400">
                    {ROLE_META[r].desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Create New BioSpace Profile Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-black/[0.08] bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#151822]">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4 dark:border-white/[0.08]">
              <div>
                <h3 className="text-base font-black text-[#1e2330] dark:text-white">
                  Create New BioSpace Profile
                </h3>
                <p className="text-xs text-[#535862] dark:text-zinc-400">
                  Own multiple separate link-in-bio pages under one account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] hover:bg-[#e3e4df] dark:bg-white/[0.08] dark:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProfile} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                  Username (Live URL)
                </label>
                <div className="flex items-center rounded-2xl border border-black/[0.1] bg-[#f7f7f5] px-3.5 py-2.5 focus-within:border-[#254f1a] focus-within:bg-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:focus-within:border-[#d2e823]">
                  <span className="font-mono text-xs font-bold text-[#535862] dark:text-zinc-400">
                    biospace/
                  </span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    value={newUsername}
                    onChange={(e) =>
                      setNewUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                      )
                    }
                    placeholder="mybrand_shop"
                    className="w-full bg-transparent font-mono text-sm font-extrabold text-[#1e2330] outline-none dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="My Brand Store"
                  className="w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] px-4 py-2.5 text-sm font-semibold text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:focus:border-[#d2e823]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] px-4 py-2.5 text-sm font-bold text-[#1e2330] outline-none dark:border-white/[0.1] dark:bg-[#1d212e] dark:text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                  Short Bio (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Official links, products, and booking..."
                  className="w-full resize-none rounded-2xl border border-black/[0.1] bg-[#f7f7f5] px-4 py-2.5 text-sm font-medium text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:focus:border-[#d2e823]"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-xs font-bold text-[#535862] dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cloneTheme}
                    onChange={(e) => setCloneTheme(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#254f1a]"
                  />
                  <span>Copy current theme colors &amp; button style</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs font-bold text-[#535862] dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={switchAfterCreate}
                    onChange={(e) => setSwitchAfterCreate(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#254f1a]"
                  />
                  <span>Switch to this new BioSpace right after creating</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-full px-4 py-2 text-xs font-bold text-[#535862] hover:bg-[#f3f3f1] dark:text-zinc-300 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-full bg-[#254f1a] px-5 py-2.5 text-xs font-extrabold text-[#d2e823] shadow-sm hover:opacity-95 disabled:opacity-50 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>Create Profile</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#254f1a] dark:text-[#d2e823]" />
        </div>
      }
    >
      <TeamStudioContent />
    </Suspense>
  );
}
