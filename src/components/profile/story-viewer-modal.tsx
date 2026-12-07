"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  X,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Heart,
  Eye,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Lock,
  Sparkles,
  LogIn,
  UserPlus,
  CheckCircle2,
  Loader2,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { formatUrlForHref, cn } from "@/lib/utils";

export const INSTAGRAM_STORY_RING_GRADIENT =
  "linear-gradient(45deg, #f58529 0%, #dd2a7b 38%, #8134af 72%, #515bd4 100%)";

export const VIEWED_STORY_RING_GRADIENT =
  "linear-gradient(135deg, #64748b 0%, #cbd5e1 50%, #64748b 100%)";

export function getStoryRingBackground(allStoriesViewed = false): string {
  return allStoriesViewed ? VIEWED_STORY_RING_GRADIENT : INSTAGRAM_STORY_RING_GRADIENT;
}

export interface StoryViewerAccount {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  viewedAt: string;
  liked: boolean;
  isSelf: boolean;
}

export interface StorySlideItem {
  id: string;
  profileId: string;
  mediaType: "VIDEO" | "IMAGE" | "TEXT" | string;
  mediaUrl: string | null;
  caption: string | null;
  bgGradient: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  durationSec: number;
  expiresAt: string;
  createdAt: string;
  viewsCount: number;
  likesCount: number;
  likedByMe: boolean;
  viewedByMe: boolean;
  viewers?: StoryViewerAccount[];
}

interface StoryViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  creator: {
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
    verified?: boolean;
    vipBadge?: boolean;
    badgeEmoji?: string | null;
  };
  stories: StorySlideItem[];
  isOwner?: boolean;
  initialIndex?: number;
  onStoriesChange?: (nextStories: StorySlideItem[]) => void;
  onDeleteStory?: (storyId: string) => Promise<void> | void;
}

export function formatRelativeStoryTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Hozir";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} daq`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} soat`;
  return `${Math.floor(hours / 24)} kun`;
}

export function StoryViewerModal({
  isOpen,
  onClose,
  creator,
  stories,
  isOwner = false,
  initialIndex = 0,
  onStoriesChange,
  onDeleteStory,
}: StoryViewerModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showViewersDrawer, setShowViewersDrawer] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recordedViewIdsRef = useRef<Set<string>>(new Set());
  const storiesRef = useRef(stories);
  const pointerDownAtRef = useRef<number>(0);
  const lastTapAtRef = useRef<number>(0);

  storiesRef.current = stories;

  const safeIndex = stories.length > 0 ? Math.min(currentIndex, stories.length - 1) : 0;
  const activeStory = stories[safeIndex] || null;

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.min(Math.max(0, initialIndex), Math.max(0, stories.length - 1)));
      setProgress(0);
      setIsPaused(false);
      setShowViewersDrawer(false);
    } else {
      recordedViewIdsRef.current.clear();
    }
  }, [isOpen, initialIndex]);

  // Reset per-slide state on slide change
  useEffect(() => {
    setProgress(0);
    setIsBuffering(activeStory?.mediaType === "VIDEO");
    setShowViewersDrawer(false);
  }, [activeStory?.id, activeStory?.mediaType]);

  const mergeUpdatedStory = useCallback(
    (updated: StorySlideItem) => {
      if (!onStoriesChange) return;
      const next = storiesRef.current.map((s) => (s.id === updated.id ? updated : s));
      onStoriesChange(next);
    },
    [onStoriesChange]
  );

  // Record authenticated account view whenever slide becomes active
  useEffect(() => {
    if (!isOpen || !activeStory?.id) return;
    if (recordedViewIdsRef.current.has(activeStory.id)) return;
    recordedViewIdsRef.current.add(activeStory.id);

    if (!activeStory.viewedByMe) {
      mergeUpdatedStory({
        ...activeStory,
        viewedByMe: true,
        viewsCount: activeStory.viewsCount + 1,
      });
    }

    fetch(`/api/stories/${activeStory.id}/view`, {
      method: "POST",
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (data?.story) {
          mergeUpdatedStory(data.story);
        }
      })
      .catch(() => {
        // Non-blocking telemetry
      });
  }, [isOpen, activeStory?.id, mergeUpdatedStory]);

  const goNext = useCallback(() => {
    if (safeIndex + 1 < stories.length) {
      setCurrentIndex(safeIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [safeIndex, stories.length, onClose]);

  const goPrev = useCallback(() => {
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
      setProgress(0);
    } else {
      setProgress(0);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
      }
    }
  }, [safeIndex]);

  // Progress timer for IMAGE and TEXT stories
  useEffect(() => {
    if (!isOpen || !activeStory || activeStory.mediaType === "VIDEO") return;
    if (isPaused || showViewersDrawer) return;

    const totalMs = Math.max(3, Math.min(30, activeStory.durationSec || 6)) * 1000;
    const tickMs = 50;
    const step = (tickMs / totalMs) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          window.clearInterval(timer);
          setTimeout(goNext, 0);
          return 100;
        }
        return prev + step;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [isOpen, activeStory, isPaused, showViewersDrawer, goNext]);

  // Video play/pause & mute synchronization
  useEffect(() => {
    const vid = videoRef.current;
    if (!isOpen || !vid || activeStory?.mediaType !== "VIDEO") return;
    vid.muted = isMuted;

    if (isPaused || showViewersDrawer) {
      vid.pause();
    } else {
      const p = vid.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // If browser blocked unmuted autoplay, retry muted smoothly
          vid.muted = true;
          setIsMuted(true);
          vid.play().catch(() => {});
        });
      }
    }
  }, [isOpen, activeStory?.id, activeStory?.mediaType, isPaused, isMuted, showViewersDrawer]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showViewersDrawer) {
          setShowViewersDrawer(false);
        } else {
          onClose();
        }
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, showViewersDrawer, onClose, goNext, goPrev]);

  const handleToggleLike = async (forceLikeOnly = false) => {
    if (!activeStory || isLiking) return;
    if (forceLikeOnly && activeStory.likedByMe) {
      setHeartBurst(true);
      setTimeout(() => setHeartBurst(false), 650);
      return;
    }

    const nextLiked = !activeStory.likedByMe;
    if (nextLiked) {
      setHeartBurst(true);
      setTimeout(() => setHeartBurst(false), 650);
    }

    // Optimistic update
    mergeUpdatedStory({
      ...activeStory,
      likedByMe: nextLiked,
      likesCount: Math.max(0, activeStory.likesCount + (nextLiked ? 1 : -1)),
    });

    setIsLiking(true);
    try {
      const res = await fetch(`/api/stories/${activeStory.id}/like`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.story) {
          mergeUpdatedStory(data.story);
        }
      }
    } catch {
      // Keep UI responsive
    } finally {
      setIsLiking(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!activeStory || !onDeleteStory || isDeleting) return;
    setIsDeleting(true);
    setIsPaused(true);
    try {
      await onDeleteStory(activeStory.id);
      if (stories.length <= 1) {
        onClose();
      } else if (safeIndex >= stories.length - 1) {
        setCurrentIndex(Math.max(0, safeIndex - 1));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStagePointerDown = () => {
    pointerDownAtRef.current = Date.now();
    setIsPaused(true);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const heldMs = Date.now() - pointerDownAtRef.current;
    setIsPaused(false);
    if (heldMs > 230 || showViewersDrawer) return;

    const now = Date.now();
    if (now - lastTapAtRef.current < 260) {
      lastTapAtRef.current = 0;
      void handleToggleLike(true);
      return;
    }
    lastTapAtRef.current = now;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.3) {
      goPrev();
    } else {
      goNext();
    }
  };

  if (!isOpen || !activeStory) return null;

  const creatorLabel = creator.displayName || `@${creator.username}`;
  const viewers = activeStory.viewers || [];

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/95 p-0 backdrop-blur-xl sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${creatorLabel} Story`}
    >
      {/* Desktop Prev/Next side arrows outside the 9:16 card */}
      {safeIndex > 0 && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Oldingi Story"
          className="mr-4 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {/* 9:16 Instagram Story Container */}
      <div className="relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-zinc-950 shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:h-[min(92dvh,780px)] sm:rounded-[28px] sm:border sm:border-white/15">
        {/* Background Media / Gradient */}
        <div
          className="relative flex-1 overflow-hidden select-none"
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={() => setIsPaused(false)}
          style={
            activeStory.mediaType === "TEXT"
              ? { background: activeStory.bgGradient || "linear-gradient(135deg, #f58529 0%, #dd2a7b 50%, #8134af 100%)" }
              : { backgroundColor: "#09090b" }
          }
        >
          {/* Ambient Top & Bottom Gradients for legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
          />

          {/* Top Progress Bars + Header Controls */}
          <div
            className="relative z-30 px-3.5 pt-[max(0.85rem,env(safe-area-inset-top))]"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex gap-1.5">
              {stories.map((slide, idx) => {
                const widthPct =
                  idx < safeIndex ? 100 : idx === safeIndex ? progress : 0;
                return (
                  <div
                    key={slide.id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <div
                      className="h-full rounded-full bg-white transition-[width] duration-75 ease-linear"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/${creator.username}`}
                onClick={onClose}
                className="flex min-w-0 items-center gap-2.5"
              >
                <div
                  className="h-9 w-9 shrink-0 rounded-full p-[2px]"
                  style={{ background: INSTAGRAM_STORY_RING_GRADIENT }}
                >
                  <div className="h-full w-full overflow-hidden rounded-full bg-zinc-900">
                    {creator.avatarUrl ? (
                      <img
                        src={creator.avatarUrl}
                        alt={creatorLabel}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                        {creator.username.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-bold text-white drop-shadow">
                      {creatorLabel}
                    </span>
                    {(creator.badgeEmoji || creator.vipBadge || creator.verified) && (
                      <VerifiedBadge
                        variant={creator.vipBadge ? "vip" : "blue"}
                        emoji={creator.badgeEmoji}
                        size="sm"
                      />
                    )}
                    <span className="ml-1 shrink-0 text-[11px] font-medium text-white/75">
                      {formatRelativeStoryTime(activeStory.createdAt)}
                    </span>
                  </div>
                  <p className="truncate text-[10px] font-semibold text-white/70">
                    @{creator.username} · 24h Story
                  </p>
                </div>
              </Link>

              <div className="flex shrink-0 items-center gap-1">
                {activeStory.mediaType === "VIDEO" && (
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    aria-label={isMuted ? "Ovozni yoqish" : "Ovozni o'chirish"}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/65"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsPaused((prev) => !prev)}
                  aria-label={isPaused ? "Davom ettirish" : "To'xtatib turish"}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/65"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4" />
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                </button>

                {isOwner && onDeleteStory && (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteCurrent}
                    aria-label="Story'ni o'chirish"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-rose-300 transition-colors hover:bg-rose-500/30 hover:text-rose-200"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Yopish"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/65"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Media Content */}
          {activeStory.mediaType === "VIDEO" && activeStory.mediaUrl ? (
            <>
              <video
                ref={videoRef}
                key={activeStory.id}
                src={activeStory.mediaUrl}
                playsInline
                autoPlay
                muted={isMuted}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  if (vid.duration && Number.isFinite(vid.duration)) {
                    setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
                  }
                }}
                onEnded={goNext}
                className="absolute inset-0 h-full w-full object-cover"
              />
              {isBuffering && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  <Loader2 className="h-9 w-9 animate-spin text-white/85 drop-shadow-lg" />
                </div>
              )}
            </>
          ) : activeStory.mediaType === "IMAGE" && activeStory.mediaUrl ? (
            <img
              key={activeStory.id}
              src={activeStory.mediaUrl}
              alt={activeStory.caption || "Story"}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-7 text-center">
              <p className="max-w-xs break-words text-2xl font-black leading-snug tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] sm:text-[26px]">
                {activeStory.caption || "Tezkor xabar"}
              </p>
            </div>
          )}

          {/* Double-Tap Heart Burst Animation */}
          {heartBurst && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
              <Heart className="h-24 w-24 animate-ping fill-rose-500 text-rose-500 drop-shadow-[0_10px_30px_rgba(244,63,94,0.7)]" />
            </div>
          )}

          {/* Caption pill on Video/Image slides + optional CTA Button */}
          <div
            className="absolute inset-x-4 bottom-20 z-30 flex flex-col items-center gap-2.5 text-center"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            {activeStory.mediaType !== "TEXT" && activeStory.caption && (
              <p className="max-w-[92%] rounded-2xl border border-white/15 bg-black/55 px-4 py-2 text-sm font-semibold leading-snug text-white backdrop-blur-md">
                {activeStory.caption}
              </p>
            )}

            {activeStory.ctaLabel && activeStory.ctaUrl && (
              <a
                href={formatUrlForHref(activeStory.ctaUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/95 px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-xl transition-transform hover:scale-[1.03]"
              >
                <span>{activeStory.ctaLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Bottom Instagram Actions Bar: Viewers list trigger (owner) + Like Heart */}
          <div
            className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            {isOwner ? (
              <button
                type="button"
                onClick={() => setShowViewersDrawer(true)}
                className="flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-black/75"
              >
                {viewers.length > 0 && (
                  <span className="flex -space-x-2">
                    {viewers.slice(0, 3).map((v) => (
                      <span
                        key={v.userId}
                        className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-black bg-zinc-800 text-[9px] font-bold text-white"
                      >
                        {v.avatarUrl ? (
                          <img src={v.avatarUrl} alt={v.username} className="h-full w-full object-cover" />
                        ) : (
                          v.username.slice(0, 1).toUpperCase()
                        )}
                      </span>
                    ))}
                  </span>
                )}
                <Eye className="h-3.5 w-3.5 text-emerald-400" />
                <span>{activeStory.viewsCount} ta ko&apos;rdi</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] font-semibold text-white/85 backdrop-blur-md">
                <Eye className="h-3.5 w-3.5 text-emerald-400" />
                <span>{activeStory.viewsCount} ta ko&apos;rish</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleToggleLike(false)}
              aria-label={activeStory.likedByMe ? "Like'ni olib tashlash" : "Like bosish"}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-extrabold backdrop-blur-md transition-all active:scale-95",
                activeStory.likedByMe
                  ? "border-rose-400/50 bg-rose-500/25 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.35)]"
                  : "border-white/20 bg-black/55 text-white hover:bg-black/75"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  activeStory.likedByMe ? "scale-110 fill-rose-500 text-rose-500" : "text-white"
                )}
              />
              <span>{activeStory.likesCount}</span>
            </button>
          </div>

          {/* Instagram-style Viewers & Likes Drawer for Story Owner */}
          {isOwner && showViewersDrawer && (
            <div
              className="absolute inset-x-0 bottom-0 z-40 flex max-h-[68%] flex-col rounded-t-3xl border-t border-white/15 bg-zinc-950/95 shadow-2xl backdrop-blur-2xl"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-extrabold text-white">
                    Ko&apos;rgan akountlar ({activeStory.viewsCount})
                  </h3>
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                    ❤️ {activeStory.likesCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowViewersDrawer(false)}
                  aria-label="Ro'yxatni yopish"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
                {viewers.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-400">
                    Hali hech qanday akount bu Story&apos;ni ko&apos;rmagan.
                  </p>
                ) : (
                  viewers.map((viewer) => (
                    <Link
                      key={viewer.userId}
                      href={`/${viewer.username}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/[0.04] px-3 py-2.5 transition-colors hover:bg-white/[0.08]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 bg-zinc-800">
                          {viewer.avatarUrl ? (
                            <img
                              src={viewer.avatarUrl}
                              alt={viewer.username}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                              {viewer.username.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-bold text-white">
                              {viewer.displayName}
                            </p>
                            {viewer.isSelf && (
                              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-zinc-300">
                                Siz
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-zinc-400">
                            @{viewer.username} · {formatRelativeStoryTime(viewer.viewedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {viewer.liked && (
                          <span
                            title="Story'ga like bosdi"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/20"
                          >
                            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                          </span>
                        )}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Next arrow outside card */}
      {safeIndex + 1 < stories.length && (
        <button
          type="button"
          onClick={goNext}
          aria-label="Keyingi Story"
          className="ml-4 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

interface StoryAuthGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: "UNAUTHENTICATED" | "INCOMPLETE_REGISTRATION" | "RESTRICTED" | string;
  message?: string;
  creatorUsername: string;
  creatorDisplayName?: string | null;
  creatorAvatarUrl?: string | null;
}

export function StoryAuthGateModal({
  isOpen,
  onClose,
  code,
  message,
  creatorUsername,
  creatorDisplayName,
  creatorAvatarUrl,
}: StoryAuthGateModalProps) {
  if (!isOpen) return null;

  const isIncomplete = code === "INCOMPLETE_REGISTRATION";
  const isRestricted = code === "RESTRICTED";
  const redirectParam = encodeURIComponent(`/${creatorUsername}`);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Story kirish talabi"
    >
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-zinc-950/95 p-6 text-center text-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Avatar surrounded by Instagram Story ring + lock badge */}
        <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
          <div
            className="h-20 w-20 rounded-full p-[3px] shadow-xl"
            style={{ background: INSTAGRAM_STORY_RING_GRADIENT }}
          >
            <div className="h-full w-full overflow-hidden rounded-full border-2 border-zinc-950 bg-zinc-900">
              {creatorAvatarUrl ? (
                <img
                  src={creatorAvatarUrl}
                  alt={creatorDisplayName || creatorUsername}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-extrabold text-white">
                  {creatorUsername.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-zinc-950 bg-zinc-900 text-amber-400 shadow-lg">
            <Lock className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-pink-300">
          <Sparkles className="h-3 w-3" />
          <span>24 soatlik Story</span>
        </div>

        <h3 className="mt-2 text-lg font-extrabold tracking-tight text-white">
          {isIncomplete
            ? "Ro'yxatdan o'tishni yakunlang"
            : isRestricted
              ? "Kirish cheklangan"
              : "Story'ni ko'rish uchun kiring"}
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          {message ||
            "Faqat ilovaga kirgan va ro'yxatdan to'liq o'tgan akountlargina Story'ni ko'rishi, like bosishi va muallif bilan muloqot qilishi mumkin."}
        </p>

        <div className="mt-5 space-y-2.5">
          {isIncomplete ? (
            <Link
              href="/onboarding"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 text-xs font-extrabold text-zinc-950 shadow-lg transition-transform hover:scale-[1.01]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Profilni to&apos;ldirish va yakunlash</span>
            </Link>
          ) : !isRestricted ? (
            <>
              <Link
                href={`/sign-in?redirect_url=${redirectParam}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 px-4 text-xs font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01]"
              >
                <LogIn className="h-4 w-4" />
                <span>Akountga kirish</span>
              </Link>
              <Link
                href={`/sign-up?redirect_url=${redirectParam}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-white transition-colors hover:bg-white/10"
              >
                <UserPlus className="h-4 w-4" />
                <span>To&apos;liq ro&apos;yxatdan o&apos;tish</span>
              </Link>
            </>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-full items-center justify-center text-xs font-semibold text-zinc-500 hover:text-zinc-300"
          >
            Bekor qilish
          </button>
        </div>
      </div>
    </div>
  );
}
