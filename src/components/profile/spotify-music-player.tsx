"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Disc3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { VinylDisc } from "@/components/shared/vinyl-disc";
import {
  isDirectAudioUrl,
  parseMusicTracks,
  type MusicThemeLike,
  type MusicTrackItem,
} from "@/lib/music-playlist";

interface SpotifyMusicPlayerProps {
  theme: MusicThemeLike;
}

function getSpotifyEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const normalized = url.replace(/open\.spotify\.com\/intl-[a-z-]+\//i, "open.spotify.com/");
  const match = normalized.match(
    /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i
  );
  if (!match) return null;
  return `https://open.spotify.com/embed/${match[1].toLowerCase()}/${match[2]}?utm_source=generator&theme=0`;
}

function extractTrim(url?: string | null): {
  rawUrl: string | null;
  trimStart: number;
  trimEnd: number | null;
} {
  if (!url) return { rawUrl: null, trimStart: 0, trimEnd: null };
  const hashMatch = url.match(/[#?]t=([0-9.]+)(?:,([0-9.]+))?/);
  return {
    rawUrl: url.split("#")[0],
    trimStart: hashMatch ? parseFloat(hashMatch[1]) || 0 : 0,
    trimEnd: hashMatch && hashMatch[2] ? parseFloat(hashMatch[2]) : null,
  };
}

export function SpotifyMusicPlayer({ theme }: SpotifyMusicPlayerProps) {
  const tracks: MusicTrackItem[] = useMemo(() => parseMusicTracks(theme), [theme]);
  const isAlbum = tracks.length > 1;
  const albumTitle = theme?.spotifyAlbumTitle?.trim() || tracks[0]?.title || "Album";

  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [fallbackEmbedTrack, setFallbackEmbedTrack] = useState<MusicTrackItem | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingPlayRef = useRef(false);
  const attemptedResolveRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMounted(true);
  }, []);

  // Clamp activeIndex if tracks shrink
  useEffect(() => {
    if (activeIndex >= tracks.length && tracks.length > 0) {
      setActiveIndex(0);
    }
  }, [tracks.length, activeIndex]);

  const activeTrack = tracks[activeIndex] || tracks[0] || null;

  const getTrackAudioSource = useCallback(
    (track: MusicTrackItem | null): string | null => {
      if (!track) return null;
      if (resolvedUrls[track.id]) return resolvedUrls[track.id];
      if (track.previewUrl) return track.previewUrl;
      if (isDirectAudioUrl(track.url)) return track.url || null;
      return null;
    },
    [resolvedUrls]
  );

  const activeSource = getTrackAudioSource(activeTrack);
  const { rawUrl: activeRawAudioUrl, trimStart, trimEnd } = extractTrim(activeSource);

  // Dynamically resolve playable preview for active track if missing
  const resolveTrackPreview = useCallback(async (track: MusicTrackItem): Promise<string | null> => {
    if (!track.title || isDirectAudioUrl(track.url)) return null;
    const artistPart =
      track.artist &&
      track.artist !== "Spotify Track" &&
      track.artist !== "Spotify Collection" &&
      track.artist !== "Audio" &&
      track.artist !== "Shaxsiy Audio"
        ? track.artist
        : "";
    const q = `${track.title} ${artistPart}`.trim();
    if (!q) return null;

    try {
      const res = await fetch(`/api/spotify/resolve?q=${encodeURIComponent(q)}&limit=5`);
      if (!res.ok) return null;
      const data = await res.json();
      const freshUrl = data?.results?.find((r: any) => Boolean(r.previewUrl))?.previewUrl;
      if (freshUrl) {
        setResolvedUrls((prev) => ({ ...prev, [track.id]: freshUrl }));
        return freshUrl;
      }
    } catch {
      // Ignore lookup failure
    }
    return null;
  }, []);

  // Pre-warm preview URL for active track if missing
  useEffect(() => {
    if (!theme?.spotifyMusicEnabled || !activeTrack) return;
    if (activeRawAudioUrl) return;
    if (attemptedResolveRef.current.has(activeTrack.id)) return;
    attemptedResolveRef.current.add(activeTrack.id);
    void resolveTrackPreview(activeTrack);
  }, [theme?.spotifyMusicEnabled, activeTrack, activeRawAudioUrl, resolveTrackPreview]);

  // Lock body scroll & close album modal on Escape
  useEffect(() => {
    if (!albumOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAlbumOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [albumOpen]);

  // Wire audio element events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (trimStart > 0 && audio.currentTime < trimStart) {
        try {
          audio.currentTime = trimStart;
        } catch {}
      }
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false;
        audio.play().catch(() => setIsPlaying(false));
      }
    };

    const handleTimeUpdate = () => {
      if (trimEnd && audio.currentTime >= trimEnd) {
        audio.pause();
        audio.currentTime = trimStart;
        setIsPlaying(false);
      }
    };

    const handleEnded = () => {
      if (isAlbum && activeIndex < tracks.length - 1) {
        pendingPlayRef.current = true;
        setActiveIndex((prev) => prev + 1);
      } else {
        setIsPlaying(false);
        try {
          audio.currentTime = trimStart;
        } catch {}
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    const handleError = () => {
      if (
        !activeTrack ||
        isDirectAudioUrl(activeTrack.url) ||
        activeRawAudioUrl?.startsWith("data:") ||
        activeRawAudioUrl?.startsWith("/uploads/")
      ) {
        setIsPlaying(false);
        return;
      }
      if (!attemptedResolveRef.current.has(`${activeTrack.id}:retry`)) {
        attemptedResolveRef.current.add(`${activeTrack.id}:retry`);
        void resolveTrackPreview(activeTrack).then((fresh) => {
          if (fresh && pendingPlayRef.current) {
            pendingPlayRef.current = true;
          }
        });
      }
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    if (pendingPlayRef.current && activeRawAudioUrl) {
      pendingPlayRef.current = false;
      if (trimStart > 0) {
        try {
          audio.currentTime = trimStart;
        } catch {}
      }
      audio.play().catch(() => {
        pendingPlayRef.current = true;
      });
    } else if (theme?.spotifyMusicAutoplay && activeRawAudioUrl && !isPlaying) {
      audio.play().catch(() => {});
    }

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
    };
  }, [
    mounted,
    activeRawAudioUrl,
    trimStart,
    trimEnd,
    isAlbum,
    activeIndex,
    tracks.length,
    activeTrack,
    resolveTrackPreview,
    theme?.spotifyMusicAutoplay,
    isPlaying,
  ]);

  const playOrToggleTrack = async (index: number) => {
    const target = tracks[index];
    if (!target) return;

    const audio = audioRef.current;

    // Toggling the already active track
    if (index === activeIndex) {
      if (audio && activeRawAudioUrl) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          if (trimStart > 0 && (audio.currentTime < trimStart || (trimEnd && audio.currentTime >= trimEnd))) {
            audio.currentTime = trimStart;
          }
          audio.play().catch(() => setIsPlaying(false));
        }
        return;
      }

      // Resolve preview on demand if not yet ready
      const fresh = await resolveTrackPreview(target);
      if (fresh) {
        pendingPlayRef.current = true;
        return;
      }

      // Fallback to Spotify embed if track is a Spotify URL without preview
      const embedUrl = getSpotifyEmbedUrl(target.url);
      if (embedUrl) {
        setFallbackEmbedTrack(target);
        return;
      }
      return;
    }

    // Switching to another track in the album
    setFallbackEmbedTrack(null);
    if (audio) {
      audio.pause();
    }
    const nextSrc = getTrackAudioSource(target);
    pendingPlayRef.current = true;
    setActiveIndex(index);

    if (!nextSrc) {
      const fresh = await resolveTrackPreview(target);
      if (!fresh) {
        pendingPlayRef.current = false;
        const embedUrl = getSpotifyEmbedUrl(target.url);
        if (embedUrl) {
          setFallbackEmbedTrack(target);
        }
      }
    }
  };

  if (!mounted || !theme?.spotifyMusicEnabled || tracks.length === 0 || !activeTrack) {
    return null;
  }

  const layoutMode = theme?.spotifyMusicLayout === "card" ? "card" : "floating";
  const firstTrack = tracks[0];
  const displayCover = firstTrack?.image || null;

  // Album Tracklist Modal (rendered via portal when visitor clicks the Album sleeve)
  const albumModal =
    albumOpen &&
    isAlbum &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={albumTitle}
        onClick={() => setAlbumOpen(false)}
        className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:items-center sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-white/12 bg-[#0c0c0f] text-white shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] animate-in slide-in-from-bottom-4 duration-200"
        >
          {/* Album Header: Cover + Active Vinyl Disc */}
          <div className="relative flex items-center gap-4 border-b border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-5 pr-14">
            <button
              type="button"
              onClick={() => void playOrToggleTrack(activeIndex)}
              aria-label={isPlaying ? "Pause active track" : "Play active track"}
              className="group relative flex shrink-0 items-center pr-6 focus:outline-none"
            >
              {/* Album Sleeve */}
              <div className="relative z-10 h-16 w-16 overflow-hidden rounded-xl border border-white/15 bg-[#121216] shadow-xl">
                {activeTrack.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeTrack.image}
                    alt={activeTrack.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#09090b]">
                    <Disc3 className="h-6 w-6 text-white/30" />
                  </div>
                )}
              </div>
              {/* Peeking Spinning Vinyl */}
              <div
                className={cn(
                  "absolute left-8 top-1/2 -translate-y-1/2 transition-transform duration-500 ease-out",
                  isPlaying ? "translate-x-2" : "translate-x-0 group-hover:translate-x-1"
                )}
              >
                <VinylDisc
                  image={activeTrack.image}
                  alt={activeTrack.title}
                  isPlaying={isPlaying}
                  className="h-14 w-14"
                  holeSize="xs"
                />
              </div>
            </button>

            <div className="min-w-0 flex-1 pl-2">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50">
                Album · {tracks.length} tracks
              </p>
              <h3 className="mt-0.5 truncate font-heading text-base font-black tracking-tight text-white">
                {albumTitle}
              </h3>
              <p className="truncate text-xs font-medium text-white/65">
                {activeTrack.title} — {activeTrack.artist}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAlbumOpen(false)}
              aria-label="Close album"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Optional Spotify Embed Fallback if a track has no preview URL */}
          {fallbackEmbedTrack && getSpotifyEmbedUrl(fallbackEmbedTrack.url) && (
            <div className="border-b border-white/10 p-4">
              <iframe
                src={getSpotifyEmbedUrl(fallbackEmbedTrack.url)!}
                width="100%"
                height="80"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="w-full rounded-xl"
                title={fallbackEmbedTrack.title}
              />
            </div>
          )}

          {/* Individual Tracklist — Every Track Has Its Own Vinyl Disc */}
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3.5 scrollbar-none">
            {tracks.map((track, idx) => {
              const isRowActive = idx === activeIndex;
              const isRowPlaying = isRowActive && isPlaying;

              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => void playOrToggleTrack(idx)}
                  className={cn(
                    "group flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition-all duration-200 active:scale-[0.99]",
                    isRowActive
                      ? "bg-white/[0.11] ring-1 ring-white/20"
                      : "hover:bg-white/[0.06]"
                  )}
                >
                  <span className="w-5 shrink-0 text-center font-mono text-[11px] font-bold text-white/40">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  {/* Individual Vinyl Disc per track */}
                  <VinylDisc
                    image={track.image}
                    alt={track.title}
                    isPlaying={isRowPlaying}
                    className="h-12 w-12"
                    holeSize="xs"
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-bold leading-snug",
                        isRowActive ? "text-white" : "text-white/85"
                      )}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs font-medium text-white/50">
                      {track.artist}
                    </p>
                  </div>

                  {/* Subtle active spinning pulse indicator (no cluttered buttons) */}
                  {isRowPlaying && (
                    <span
                      aria-hidden="true"
                      className="mr-1.5 flex items-end gap-0.5 h-3 shrink-0"
                    >
                      <span
                        className="w-0.5 h-full rounded-full bg-white animate-pulse"
                        style={{ animationDuration: "500ms" }}
                      />
                      <span
                        className="w-0.5 h-2/3 rounded-full bg-white/80 animate-pulse"
                        style={{ animationDuration: "700ms" }}
                      />
                      <span
                        className="w-0.5 h-4/5 rounded-full bg-white animate-pulse"
                        style={{ animationDuration: "420ms" }}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>,
      document.body
    );

  // =========================================================================
  // LAYOUT 1: EMBEDDED CARD MODE (Centered on Bio Page)
  // =========================================================================
  if (layoutMode === "card") {
    return (
      <>
        <audio ref={audioRef} src={activeRawAudioUrl || undefined} preload="metadata" />

        <div className="my-5 flex w-full flex-col items-center">
          {!isAlbum ? (
            /* SINGLE TRACK — Minimalist Vinyl Disc ("Tarelka") Frame (Image 1 aesthetic) */
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => void playOrToggleTrack(0)}
                aria-label={
                  isPlaying
                    ? `Pause ${activeTrack.title}`
                    : `Play ${activeTrack.title}`
                }
                className="group relative flex h-44 w-44 cursor-pointer items-center justify-center rounded-[1.5rem] border border-white/12 bg-[#0a0a0c] p-2.5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.85)] transition-transform duration-300 hover:scale-[1.02] active:scale-[0.97] focus:outline-none sm:h-48 sm:w-48"
              >
                {/* Soft ambient halo when spinning */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -inset-2 -z-10 rounded-[2rem] bg-white/10 blur-2xl transition-opacity duration-500",
                    isPlaying ? "opacity-70" : "opacity-0"
                  )}
                />
                <VinylDisc
                  image={activeTrack.image}
                  alt={activeTrack.title}
                  isPlaying={isPlaying}
                  className="h-full w-full"
                  holeSize="md"
                />
              </button>

              {/* Subtle minimal caption (zero extra controls) */}
              <div className="mt-2.5 max-w-[220px] text-center">
                <p className="truncate text-xs font-bold tracking-tight opacity-90">
                  {activeTrack.title}
                </p>
                {activeTrack.artist && activeTrack.artist !== "Audio" && (
                  <p className="truncate text-[10.5px] font-medium opacity-60">
                    {activeTrack.artist}
                  </p>
                )}
              </div>

              {fallbackEmbedTrack && getSpotifyEmbedUrl(fallbackEmbedTrack.url) && (
                <div className="mt-3 w-full max-w-xs">
                  <iframe
                    src={getSpotifyEmbedUrl(fallbackEmbedTrack.url)!}
                    width="100%"
                    height="80"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="w-full rounded-2xl"
                    title={fallbackEmbedTrack.title}
                  />
                </div>
              )}
            </div>
          ) : (
            /* ALBUM MODE — Square Album Sleeve + Peeking Vinyl Disc (Image 2 aesthetic) */
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => setAlbumOpen(true)}
                aria-label={`Open album ${albumTitle} (${tracks.length} tracks)`}
                className="group relative flex cursor-pointer items-center pr-14 transition-transform duration-300 hover:scale-[1.02] active:scale-[0.98] focus:outline-none sm:pr-16"
              >
                {/* Peeking Vinyl Disc behind right edge of sleeve */}
                <div
                  className={cn(
                    "absolute right-0 top-1/2 -translate-y-1/2 transition-transform duration-500 ease-out",
                    isPlaying
                      ? "translate-x-2"
                      : "translate-x-0 group-hover:translate-x-2"
                  )}
                >
                  <VinylDisc
                    image={isPlaying ? activeTrack.image : displayCover}
                    alt={activeTrack.title}
                    isPlaying={isPlaying}
                    className="h-36 w-36 sm:h-40 sm:w-40"
                    holeSize="md"
                  />
                </div>

                {/* Front Square Album Cover Sleeve */}
                <div className="relative z-10 h-40 w-40 overflow-hidden rounded-2xl border border-white/15 bg-[#0a0a0c] shadow-[0_24px_55px_-14px_rgba(0,0,0,0.9)] sm:h-44 sm:w-44">
                  {displayCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayCover}
                      alt={albumTitle}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#18181c] via-[#0d0d10] to-[#050507] p-4 text-center">
                      <Disc3 className="h-10 w-10 text-white/30" />
                      <span className="mt-2 line-clamp-2 text-xs font-bold text-white/75">
                        {albumTitle}
                      </span>
                    </div>
                  )}

                  {/* Subtle sleeve spine shadow + track count pill */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/45 to-transparent"
                  />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white backdrop-blur-md">
                    {tracks.length} tracks
                  </span>
                </div>
              </button>

              <div className="mt-2.5 max-w-[240px] text-center">
                <p className="truncate text-xs font-bold tracking-tight opacity-90">
                  {albumTitle}
                </p>
                <p className="truncate text-[10.5px] font-medium opacity-60">
                  {isPlaying ? activeTrack.title : firstTrack.artist}
                </p>
              </div>
            </div>
          )}
        </div>

        {albumModal}
      </>
    );
  }

  // =========================================================================
  // LAYOUT 2: FLOATING MODE (Minimalist Bottom-Right Vinyl Disc / Album Sleeve)
  // =========================================================================
  return (
    <>
      <audio ref={audioRef} src={activeRawAudioUrl || undefined} preload="metadata" />

      <aside
        aria-label="Profile Vinyl Player"
        className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6"
      >
        {!isAlbum ? (
          /* SINGLE TRACK FLOATING — Pure Spinning Vinyl Disc ("Tarelka") Only! */
          <div className="relative flex flex-col items-end gap-2">
            {fallbackEmbedTrack && getSpotifyEmbedUrl(fallbackEmbedTrack.url) && (
              <div className="w-[270px] overflow-hidden rounded-2xl border border-white/15 bg-[#0a0a0c]/95 p-2 shadow-2xl backdrop-blur-xl">
                <div className="mb-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFallbackEmbedTrack(null)}
                    className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
                    aria-label="Close"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <iframe
                  src={getSpotifyEmbedUrl(fallbackEmbedTrack.url)!}
                  width="100%"
                  height="80"
                  frameBorder="0"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  className="w-full rounded-xl"
                  title={fallbackEmbedTrack.title}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => void playOrToggleTrack(0)}
              aria-label={
                isPlaying
                  ? `Pause ${activeTrack.title}`
                  : `Play ${activeTrack.title}`
              }
              title={activeTrack.title}
              className="group relative flex h-[68px] w-[68px] cursor-pointer items-center justify-center rounded-full p-0 transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none sm:h-[76px] sm:w-[76px]"
            >
              {isPlaying && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full border border-white/30 animate-ping opacity-40"
                  style={{ animationDuration: "2.4s" }}
                />
              )}
              <VinylDisc
                image={activeTrack.image}
                alt={activeTrack.title}
                isPlaying={isPlaying}
                className="h-full w-full"
                holeSize="sm"
              />
            </button>
          </div>
        ) : (
          /* ALBUM MODE FLOATING — Mini Album Sleeve + Peeking Vinyl Disc (Tap -> Opens Tracklist) */
          <button
            type="button"
            onClick={() => setAlbumOpen(true)}
            aria-label={`Open album ${albumTitle} (${tracks.length} tracks)`}
            title={`${albumTitle} (${tracks.length} tracks)`}
            className="group relative flex cursor-pointer items-center pr-7 transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none sm:pr-8"
          >
            {/* Peeking Vinyl */}
            <div
              className={cn(
                "absolute right-0 top-1/2 -translate-y-1/2 transition-transform duration-500",
                isPlaying ? "translate-x-1" : "translate-x-0 group-hover:translate-x-1"
              )}
            >
              <VinylDisc
                image={isPlaying ? activeTrack.image : displayCover}
                alt={activeTrack.title}
                isPlaying={isPlaying}
                className="h-14 w-14 sm:h-16 sm:w-16"
                holeSize="xs"
              />
            </div>

            {/* Front Mini Album Sleeve */}
            <div className="relative z-10 h-16 w-16 overflow-hidden rounded-xl border border-white/20 bg-[#0a0a0c] shadow-[0_14px_34px_-8px_rgba(0,0,0,0.9)] sm:h-[72px] sm:w-[72px]">
              {displayCover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayCover}
                  alt={albumTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#09090b]">
                  <Disc3 className="h-6 w-6 text-white/40" />
                </div>
              )}
              <span className="absolute bottom-1 left-1 rounded-full bg-black/80 px-1.5 py-px text-[9px] font-black text-white">
                {tracks.length}
              </span>
            </div>
          </button>
        )}
      </aside>

      {albumModal}
    </>
  );
}
