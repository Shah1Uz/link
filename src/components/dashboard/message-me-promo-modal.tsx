"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, X } from "lucide-react";
import { useDashboard } from "@/context/dashboard-context";
import {
  formatRelativeActive,
  shouldShowMessageMePromo,
} from "@/lib/message-me";
import { toast } from "sonner";

interface MessageMePromoModalProps {
  forceOpen?: boolean;
  onForceClose?: () => void;
}

export function MessageMePromoModal({
  forceOpen = false,
  onForceClose,
}: MessageMePromoModalProps) {
  const router = useRouter();
  const { profile, userCreatedAt, updateProfile } = useDashboard();
  const [autoOpen, setAutoOpen] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  const isVisible = forceOpen || autoOpen;

  useEffect(() => {
    if (forceOpen) return;
    if (!profile) return;

    // Never show if already completed or enabled
    if (profile.messageMeEnabled || profile.messageMePromoCompleted) {
      setAutoOpen(false);
      return;
    }

    const storageKey = `bs_msgme_promo_seen_${profile.id}`;
    const dismissedSession =
      typeof window !== "undefined" ? sessionStorage.getItem(storageKey) : null;
    if (dismissedSession === "1") return;

    const eligible = shouldShowMessageMePromo({
      userCreatedAt,
      messageMeEnabled: profile.messageMeEnabled,
      messageMePromoCompleted: profile.messageMePromoCompleted,
      messageMePromoDismissedAt: profile.messageMePromoDismissedAt,
    });

    if (eligible) {
      // Slight delay so dashboard finishes painting smoothly
      const timer = setTimeout(() => setAutoOpen(true), 900);
      return () => clearTimeout(timer);
    }
  }, [
    forceOpen,
    profile,
    userCreatedAt,
  ]);

  if (!isVisible || !profile) return null;

  const displayName =
    profile.displayName?.trim() || profile.username || "Creator";
  const avatar = profile.avatarUrl;

  const handleClose = async () => {
    if (forceOpen && onForceClose) {
      onForceClose();
      return;
    }
    setAutoOpen(false);
    try {
      sessionStorage.setItem(`bs_msgme_promo_seen_${profile.id}`, "1");
    } catch {}
    // Persist cooldown dismissal on server so it doesn't spam on next reload
    try {
      await fetch("/api/message-me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dismissPromo: true }),
      });
      updateProfile({
        messageMePromoDismissedAt: new Date().toISOString(),
      });
    } catch {}
  };

  const handleAddNow = async () => {
    setIsActivating(true);
    try {
      const res = await fetch("/api/message-me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: true,
          promoCompleted: true,
          title: profile.messageMeTitle || "Message me",
          subtitle: profile.messageMeSubtitle || "Let's chat!",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not enable Message me");

      updateProfile({
        messageMeEnabled: true,
        messageMePromoCompleted: true,
        messageMeTitle: json.config?.title || "Message me",
        messageMeSubtitle: json.config?.subtitle || "Let's chat!",
      });

      setAutoOpen(false);
      if (onForceClose) onForceClose();
      toast.success('"Message me" link added to your BioSpace!');
      router.push("/dashboard/messages");
    } catch (err: any) {
      toast.error(err?.message || "Something went wrong");
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label='Add a "Message me" link'
      onClick={handleClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-[780px] grid-cols-1 overflow-hidden rounded-[28px] bg-white shadow-2xl md:grid-cols-[0.94fr_1.06fr]"
      >
        {/* Top-right close button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left olive/sage visual mockup card matching reference */}
        <div className="p-4 sm:p-5">
          <div className="relative flex min-h-[300px] h-full flex-col items-center justify-center overflow-hidden rounded-[22px] bg-[#575f44] px-6 py-10">
            {/* Inner subtle phone silhouette */}
            <div className="relative flex w-[186px] flex-col items-center overflow-hidden rounded-[24px] bg-[#6d7657] pb-20 shadow-lg">
              <div className="relative h-[132px] w-full overflow-hidden bg-[#4a5239]">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#3f4a2e] to-[#254f1a] text-4xl font-black text-[#d2e823]">
                    {displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#6d7657] via-[#6d7657]/50 to-transparent" />
                <span className="absolute inset-x-2 bottom-2 truncate text-center font-heading text-2xl font-black tracking-tight text-[#d2e823] drop-shadow">
                  {displayName}
                </span>
              </div>
            </div>

            {/* Floating frosted Message Card overlapping phone */}
            <div className="relative z-10 -mt-20 flex w-full max-w-[260px] flex-col items-center rounded-[22px] bg-[#bec3b5]/95 px-5 pb-4 pt-5 text-center shadow-[0_18px_36px_rgba(0,0,0,0.28)] backdrop-blur-md">
              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-white/70 bg-[#4a5239] shadow-md">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#254f1a] text-xl font-black text-[#d2e823]">
                    {displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="-mt-3 flex w-[186px] items-center justify-between rounded-full bg-white py-1.5 pl-4 pr-1.5 shadow-md">
                <span className="text-[11px] font-medium text-zinc-500">
                  Send a message
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white">
                  <Send className="h-3 w-3" />
                </span>
              </div>

              <p className="mt-3 text-[13px] font-extrabold tracking-tight text-zinc-900">
                Let&apos;s chat!
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-zinc-600">
                Personal replies · {formatRelativeActive(profile.messageMeLastActiveAt)}
              </p>
            </div>
          </div>
        </div>

        {/* Right clean white copy & CTA */}
        <div className="flex flex-col justify-center px-6 pb-8 pt-2 sm:px-9 md:py-10">
          <h2 className="font-heading text-[26px] font-black leading-[1.12] tracking-[-0.03em] text-zinc-950 sm:text-[30px]">
            Add a &ldquo;Message me&rdquo; link
          </h2>

          <ul className="mt-5 space-y-3.5 text-[14px] font-medium text-zinc-800">
            <li className="flex items-center gap-3">
              <span className="text-base leading-none">✨</span>
              <span>Turn more visitors into conversations</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-base leading-none">👋</span>
              <span>Make it clear you&apos;re open to messages</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-base leading-none">🤗</span>
              <span>Make it easy to start a conversation</span>
            </li>
          </ul>

          <div className="mt-7">
            <button
              type="button"
              disabled={isActivating}
              onClick={handleAddNow}
              className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-950 px-7 text-[14px] font-bold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-60"
            >
              {isActivating ? "Adding..." : "Add one now"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
