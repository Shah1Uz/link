"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Share2, X, Check, Play, ListMusic } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpotifyPlaylistItem } from "@/lib/music-playlist";

interface SpotifyPlaylistShowcaseProps {
  playlists: SpotifyPlaylistItem[];
  className?: string;
  inPreview?: boolean;
}

function SpotifyLogoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 01-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 01-.277-1.215c3.809-.87 7.076-.496 9.713 1.115a.623.623 0 01.206.857zm1.224-2.723a.78.78 0 01-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 11-.452-1.492c3.632-1.102 8.147-.568 11.233 1.329a.78.78 0 01.256 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.937.937 0 11-.543-1.794c3.532-1.072 9.404-.865 13.115 1.338a.937.937 0 01-.954 1.612z" />
    </svg>
  );
}

function formatHeaderTitle(playlist: SpotifyPlaylistItem): string {
  const title = playlist.title.trim() || "Spotify Playlist";
  const sub = playlist.subtitle?.trim();
  if (!sub) return title;
  if (title.toLowerCase().includes(sub.toLowerCase())) return title;
  return `${title} - ${sub}`;
}

function SpotifyPlaylistWhiteCard({
  playlist,
  onClose,
  inPreview = false,
}: {
  playlist: SpotifyPlaylistItem;
  onClose?: () => void;
  inPreview?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share && !inPreview) {
        await navigator.share({
          title: formatHeaderTitle(playlist),
          url: playlist.url,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(playlist.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const fullHeading = formatHeaderTitle(playlist);

  return (
    <div className="w-full overflow-hidden rounded-[26px] border border-black/[0.07] bg-white p-3.5 text-zinc-950 shadow-[0_22px_60px_-18px_rgba(0,0,0,0.38)]">
      {/* Top Single-Line Playlist Title */}
      <div className="mb-3 px-1 pt-0.5">
        <p
          title={fullHeading}
          className="truncate text-left text-[15px] font-semibold tracking-[-0.015em] text-[#111111]"
        >
          {fullHeading}
        </p>
      </div>

      {/* Official Spotify Playlist Embed (Auto-colored burgundy/cover palette + Tracklist) */}
      <div className="relative w-full overflow-hidden rounded-[16px] bg-[#1a1a1d]">
        <iframe
          src={playlist.embedUrl}
          width="100%"
          height={inPreview ? 352 : 380}
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block w-full rounded-[16px]"
          title={fullHeading}
        />
      </div>

      {/* Bottom Action Row: Black "Open in Spotify" Pill + Circular Share & Close Buttons */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <a
          href={playlist.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2.5 rounded-full bg-black px-5 text-[13.5px] font-bold tracking-[-0.01em] text-white shadow-xs transition-all hover:bg-zinc-900 active:scale-[0.98]"
        >
          <SpotifyLogoIcon className="h-[19px] w-[19px] shrink-0 text-white" />
          <span>Open in Spotify</span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share playlist"
            title={copied ? "Nusxalandi!" : "Ulashish"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.07] bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.08)] transition-all hover:bg-zinc-50 active:scale-95"
          >
            {copied ? (
              <Check className="h-[18px] w-[18px] text-emerald-600" />
            ) : (
              <Share2 className="h-[18px] w-[18px]" />
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close playlist"
              title="Yopish"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.07] bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.08)] transition-all hover:bg-zinc-50 active:scale-95"
            >
              <X className="h-[19px] w-[19px]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SpotifyPlaylistShowcase({
  playlists,
  className,
  inPreview = false,
}: SpotifyPlaylistShowcaseProps) {
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [collapsedInline, setCollapsedInline] = useState(false);
  const [modalPlaylist, setModalPlaylist] = useState<SpotifyPlaylistItem | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (activeIndex >= playlists.length && playlists.length > 0) {
      setActiveIndex(0);
    }
  }, [playlists.length, activeIndex]);

  useEffect(() => {
    if (!modalPlaylist) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalPlaylist(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalPlaylist]);

  if (!playlists || playlists.length === 0) return null;

  const activePlaylist = playlists[activeIndex] || playlists[0];
  const isDefaultCompact = activePlaylist.displayMode === "compact";
  const showInlineExpanded = !isDefaultCompact && !collapsedInline;

  const modalPortal =
    mounted &&
    modalPlaylist &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={formatHeaderTitle(modalPlaylist)}
        onClick={() => setModalPlaylist(null)}
        className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:items-center sm:p-5"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px] animate-in zoom-in-95 slide-in-from-bottom-4 duration-200"
        >
          <SpotifyPlaylistWhiteCard
            playlist={modalPlaylist}
            onClose={() => setModalPlaylist(null)}
            inPreview={inPreview}
          />
        </div>
      </div>,
      document.body
    );

  return (
    <div className={cn("w-full space-y-2.5", className)}>
      {showInlineExpanded ? (
        <div className="space-y-2.5">
          <SpotifyPlaylistWhiteCard
            playlist={activePlaylist}
            onClose={() => setCollapsedInline(true)}
            inPreview={inPreview}
          />

          {/* Switcher Pills if user added multiple playlists */}
          {playlists.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {playlists.map((pl, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-all",
                      isSelected
                        ? "border-black bg-black text-white shadow-sm"
                        : "border-black/15 bg-white/90 text-zinc-900 hover:bg-white"
                    )}
                  >
                    <SpotifyLogoIcon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isSelected ? "text-[#1ED760]" : "text-[#1DB954]"
                      )}
                    />
                    <span className="max-w-[140px] truncate">{pl.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : playlists.length === 1 ? (
        /* Single Compact Playlist Card — Tap opens the exact white Spotify Playlist sheet */
        <button
          type="button"
          onClick={() => {
            if (isDefaultCompact && !inPreview) {
              setModalPlaylist(activePlaylist);
            } else {
              setCollapsedInline(false);
            }
          }}
          className="group flex w-full items-center gap-3.5 rounded-[22px] border border-black/[0.08] bg-white p-2.5 pr-4 text-left text-zinc-950 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.28)] transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[14px] bg-zinc-900 shadow-xs">
            {activePlaylist.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePlaylist.image}
                alt={activePlaylist.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1DB954] to-[#121212] text-white">
                <ListMusic className="h-6 w-6" />
              </div>
            )}
            <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-[#1ED760]">
              <SpotifyLogoIcon className="h-3 w-3" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold tracking-[-0.01em] text-zinc-950">
              {activePlaylist.title}
            </p>
            <p className="mt-0.5 truncate text-[12px] font-medium text-zinc-500">
              {activePlaylist.subtitle || "Spotify Playlist"}
            </p>
          </div>

          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-white shadow-sm transition-transform group-hover:scale-105">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </button>
      ) : (
        /* Multi-Playlist Horizontal Cover Cards — Tap any card to open the white Spotify Playlist sheet */
        <div className="flex gap-3 overflow-x-auto pb-1.5 scrollbar-none">
          {playlists.map((pl, idx) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                if (isDefaultCompact && !inPreview) {
                  setModalPlaylist(pl);
                } else {
                  setCollapsedInline(false);
                }
              }}
              className="group w-[170px] shrink-0 overflow-hidden rounded-[22px] border border-black/[0.08] bg-white p-2 text-left text-zinc-950 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.3)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-[15px] bg-zinc-900">
                {pl.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pl.image}
                    alt={pl.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1DB954] to-[#121212] text-white">
                    <ListMusic className="h-8 w-8" />
                  </div>
                )}
                <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/85 text-white shadow-md">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
              </div>
              <div className="px-1 pt-2 pb-1">
                <p className="truncate text-[13px] font-bold text-zinc-950">{pl.title}</p>
                <p className="truncate text-[11px] font-medium text-zinc-500">
                  {pl.subtitle || "Spotify Playlist"}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {modalPortal}
    </div>
  );
}
