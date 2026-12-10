"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Link2,
  Trash2,
  Play,
  Pause,
  Save,
  Disc3,
  Scissors,
  Upload,
  RotateCcw,
  FileAudio,
  Loader2,
  Plus,
  ChevronUp,
  ChevronDown,
  ImageOff,
  ImagePlus,
  Sparkles,
  Layers,
  ListMusic,
  ExternalLink,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VinylDisc } from "@/components/shared/vinyl-disc";
import { SpotifyPlaylistShowcase } from "@/components/profile/spotify-playlist-showcase";
import {
  parseMusicTracks,
  parseSpotifyPlaylists,
  parseSpotifyEmbedMeta,
  serializeMusicTracks,
  type MusicTrackItem,
  type SpotifyPlaylistItem,
} from "@/lib/music-playlist";
import { useDashboard } from "@/context/dashboard-context";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const MUSIC_PRESETS = [
  { label: "Lofi Chill", query: "Lofi Hip Hop chill study beats" },
  { label: "The Weeknd", query: "The Weeknd Blinding Lights" },
  { label: "Billie Eilish", query: "Billie Eilish Birds of a feather" },
  { label: "Miyagi", query: "Miyagi Andy Panda" },
  { label: "Uzbek Pop", query: "Konsta Jaloliddin Ahmadaliyev" },
];

const PLAYLIST_PRESETS = [
  {
    label: "Today's Top Hits",
    url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
  },
  {
    label: "Lofi Beats",
    url: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn",
  },
  {
    label: "Chill Vibes",
    url: "https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6",
  },
];

export default function MusicStudioPage() {
  const { t, L } = useI18n();
  const { theme, updateTheme } = useDashboard();

  const [enabled, setEnabled] = useState(theme?.spotifyMusicEnabled ?? false);
  const [tracks, setTracks] = useState<MusicTrackItem[]>(() => parseMusicTracks(theme));
  const [playlists, setPlaylists] = useState<SpotifyPlaylistItem[]>(() =>
    parseSpotifyPlaylists(theme)
  );
  const [playlistUrlInput, setPlaylistUrlInput] = useState("");
  const [isAddingPlaylist, setIsAddingPlaylist] = useState(false);
  const [albumTitle, setAlbumTitle] = useState<string>(theme?.spotifyAlbumTitle || "");
  const [layout, setLayout] = useState<"floating" | "card">(
    theme?.spotifyMusicLayout === "card" ? "card" : "floating"
  );

  // Add/Search/Upload states
  const [activeTab, setActiveTab] = useState<"search" | "link" | "upload">("search");
  const [urlInput, setUrlInput] = useState("");
  const [urlAddMode, setUrlAddMode] = useState<"replace" | "append">("replace");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreResults, setHasMoreResults] = useState(false);
  const [searchOffset, setSearchOffset] = useState(0);
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [isResolving, setIsResolving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [uploadingCoverForId, setUploadingCoverForId] = useState<string | null>(null);

  // Live audio preview (search results + album list + vinyl demo)
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio trimmer state for first/primary track
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(30);
  const [maxDuration, setMaxDuration] = useState(30);
  const [isPlayingTrimmed, setIsPlayingTrimmed] = useState(false);
  const trimAudioRef = useRef<HTMLAudioElement | null>(null);

  const primaryTrack = tracks[0] || null;
  const isAlbum = tracks.length > 1;

  // Sync from DashboardContext when theme loads initially
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!theme || hydratedRef.current) return;
    hydratedRef.current = true;
    setEnabled(Boolean(theme.spotifyMusicEnabled));
    const parsed = parseMusicTracks(theme);
    const parsedPlaylists = parseSpotifyPlaylists(theme);
    setTracks(parsed);
    setPlaylists(parsedPlaylists);
    setAlbumTitle(theme.spotifyAlbumTitle || "");
    setLayout(theme.spotifyMusicLayout === "card" ? "card" : "floating");

    const firstPrev = parsed[0]?.previewUrl || theme.spotifyTrackPreview;
    if (firstPrev) {
      const match = firstPrev.match(/[#?]t=([0-9.]+)(?:,([0-9.]+))?/);
      if (match) {
        setTrimStart(parseFloat(match[1]) || 0);
        if (match[2]) setTrimEnd(parseFloat(match[2]) || 30);
      }
    }
  }, [theme]);

  // Detect natural duration for uploaded audio files
  useEffect(() => {
    const raw = primaryTrack?.previewUrl?.split("#")[0];
    if (!raw || (!raw.startsWith("/uploads/") && !raw.startsWith("data:audio/"))) {
      setMaxDuration(30);
      return;
    }
    const probe = new Audio(raw);
    const onMeta = () => {
      if (probe.duration && Number.isFinite(probe.duration) && probe.duration > 5) {
        setMaxDuration(Math.max(30, Math.floor(probe.duration)));
      }
    };
    probe.addEventListener("loadedmetadata", onMeta);
    return () => {
      probe.removeEventListener("loadedmetadata", onMeta);
      probe.src = "";
    };
  }, [primaryTrack?.previewUrl]);

  // Clean up playing audio on unmount
  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      if (trimAudioRef.current) {
        trimAudioRef.current.pause();
        trimAudioRef.current = null;
      }
    };
  }, []);

  const persistMusicState = async (overrides?: {
    enabled?: boolean;
    tracks?: MusicTrackItem[];
    playlists?: SpotifyPlaylistItem[];
    albumTitle?: string;
    layout?: "floating" | "card";
  }) => {
    const nextEnabled = overrides?.enabled !== undefined ? overrides.enabled : enabled;
    const nextTracks = overrides?.tracks !== undefined ? overrides.tracks : tracks;
    const nextPlaylists = overrides?.playlists !== undefined ? overrides.playlists : playlists;
    const nextAlbumTitle =
      overrides?.albumTitle !== undefined ? overrides.albumTitle : albumTitle;
    const nextLayout = overrides?.layout !== undefined ? overrides.layout : layout;

    const first = nextTracks[0] || null;
    const playlistJson = serializeMusicTracks(nextTracks, nextPlaylists);

    const payload = {
      spotifyMusicEnabled: nextEnabled,
      spotifyTrackUrl: first?.url || null,
      spotifyTrackTitle: first?.title || null,
      spotifyTrackArtist: first?.artist || null,
      spotifyTrackImage: first?.image || null,
      spotifyTrackPreview: first?.previewUrl || null,
      spotifyAlbumTitle: nextTracks.length > 1 ? nextAlbumTitle.trim() || null : null,
      spotifyPlaylistJson: playlistJson,
      spotifyMusicLayout: nextLayout,
    };

    const res = await fetch("/api/theme", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || "Musiqa sozlamalarini saqlab bo'lmadi");
    }

    updateTheme(payload);
  };

  const toggleAudioPreview = (id: string, audioUrl?: string | null) => {
    if (previewingId === id) {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      setPreviewingId(null);
      return;
    }

    const cleanUrl = audioUrl?.split("#")[0];
    if (!cleanUrl) {
      toast.info("Bu trek uchun oldindan tinglash audio manbasi topilmadi.");
      return;
    }

    if (previewAudioRef.current) previewAudioRef.current.pause();
    if (trimAudioRef.current) {
      trimAudioRef.current.pause();
      setIsPlayingTrimmed(false);
    }

    const audio = new Audio(cleanUrl);
    previewAudioRef.current = audio;
    setPreviewingId(id);

    audio.play().catch(() => setPreviewingId(null));
    audio.onended = () => setPreviewingId(null);
    audio.onerror = () => {
      setPreviewingId(null);
      toast.error("Audio namunani tinglashda xatolik yuz berdi");
    };
  };

  // Trimmer controls (applies to primary track)
  const handleTrimChange = (newStart: number, newEnd: number) => {
    const validStart = Math.max(0, Math.min(newStart, newEnd - 2));
    const validEnd = Math.max(validStart + 2, Math.min(maxDuration, newEnd));
    setTrimStart(validStart);
    setTrimEnd(validEnd);

    if (primaryTrack?.previewUrl) {
      const raw = primaryTrack.previewUrl.split("#")[0];
      const withTrim = `${raw}#t=${validStart},${validEnd}`;
      const nextTracks = tracks.map((tr, i) =>
        i === 0 ? { ...tr, previewUrl: withTrim } : tr
      );
      setTracks(nextTracks);
      updateTheme({
        spotifyTrackPreview: withTrim,
        spotifyPlaylistJson: serializeMusicTracks(nextTracks, playlists),
      });
    }
  };

  const handleResetTrim = () => {
    const resetEnd = Math.min(30, maxDuration);
    setTrimStart(0);
    setTrimEnd(resetEnd);
    if (primaryTrack?.previewUrl) {
      const raw = primaryTrack.previewUrl.split("#")[0];
      const nextTracks = tracks.map((tr, i) =>
        i === 0 ? { ...tr, previewUrl: raw } : tr
      );
      setTracks(nextTracks);
      updateTheme({
        spotifyTrackPreview: raw,
        spotifyPlaylistJson: serializeMusicTracks(nextTracks, playlists),
      });
      toast.info(`Qirqish sozlamalari tiklandi (0s - ${resetEnd}s)`);
    }
  };

  const handleToggleTrimmedPreview = () => {
    if (!primaryTrack?.previewUrl) {
      toast.info("Avval biror musiqani tanlang");
      return;
    }
    const raw = primaryTrack.previewUrl.split("#")[0];

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingId(null);
    }

    if (isPlayingTrimmed && trimAudioRef.current) {
      trimAudioRef.current.pause();
      setIsPlayingTrimmed(false);
      return;
    }

    const audio = trimAudioRef.current || new Audio(raw);
    trimAudioRef.current = audio;
    audio.src = raw;
    audio.currentTime = trimStart;

    audio
      .play()
      .then(() => setIsPlayingTrimmed(true))
      .catch(() => setIsPlayingTrimmed(false));

    audio.ontimeupdate = () => {
      if (audio.currentTime >= trimEnd) {
        audio.pause();
        audio.currentTime = trimStart;
        setIsPlayingTrimmed(false);
      }
    };
    audio.onended = () => setIsPlayingTrimmed(false);
  };

  // Search tracks (iTunes + Deezer)
  const handleSearch = async (queryToSearch?: string) => {
    const q = (queryToSearch || searchQuery).trim();
    if (!q) return;

    try {
      setIsSearching(true);
      setActiveSearchTerm(q);
      const res = await fetch(
        `/api/spotify/resolve?q=${encodeURIComponent(q)}&limit=30&offset=0`
      );
      const data = await res.json();
      setSearchResults(data.results || []);
      setHasMoreResults(Boolean(data.hasMore));
      setSearchOffset(data.nextOffset || 30);
      if (!data.results || data.results.length === 0) {
        toast.info("Bu so'rov bo'yicha musiqa topilmadi");
      }
    } catch {
      toast.error("Qidiruvda xatolik yuz berdi");
    } finally {
      setIsSearching(false);
    }
  };

  const handleLoadMoreResults = async () => {
    const q = activeSearchTerm.trim();
    if (!q || isLoadingMore) return;

    try {
      setIsLoadingMore(true);
      const res = await fetch(
        `/api/spotify/resolve?q=${encodeURIComponent(q)}&limit=30&offset=${searchOffset}`
      );
      const data = await res.json();
      const incoming: any[] = data.results || [];
      setSearchResults((prev) => {
        const existingKeys = new Set(
          prev.map((x) => `${(x.title || "").toLowerCase()}::${(x.artist || "").toLowerCase()}`)
        );
        const uniqueIncoming = incoming.filter(
          (x) =>
            !existingKeys.has(
              `${(x.title || "").toLowerCase()}::${(x.artist || "").toLowerCase()}`
            )
        );
        return [...prev, ...uniqueIncoming];
      });
      setHasMoreResults(Boolean(data.hasMore));
      setSearchOffset(data.nextOffset || searchOffset + 30);
    } catch {
      toast.error("Qo'shimcha treklarni yuklab bo'lmadi");
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Add or Replace track from search result
  const handlePickSearchTrack = async (item: any, mode: "replace" | "append") => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingId(null);
    }

    const newItem: MusicTrackItem = {
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: item.title || "Music",
      artist: item.artist || "Artist",
      image: item.artwork || null,
      url:
        item.spotifySearchUrl ||
        `https://open.spotify.com/search/${encodeURIComponent(item.title || "")}`,
      previewUrl: item.previewUrl || null,
    };

    const nextTracks =
      mode === "append" ? [...tracks, newItem].slice(0, 25) : [newItem];
    const nextAlbumTitle =
      nextTracks.length > 1
        ? albumTitle || `${nextTracks[0].artist} — Album`
        : "";

    setTracks(nextTracks);
    setAlbumTitle(nextAlbumTitle);
    setEnabled(true);
    if (mode === "replace") {
      setTrimStart(0);
      setTrimEnd(30);
    }

    try {
      await persistMusicState({
        enabled: true,
        tracks: nextTracks,
        albumTitle: nextAlbumTitle,
      });
      toast.success(
        mode === "append"
          ? `"${newItem.title}" albomga qo'shildi (${nextTracks.length} ta trek)`
          : `"${newItem.title}" vinil pleerga o'rnatildi`
      );
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik");
    }
  };

  // Resolve Spotify Track or Album link
  const handleResolveUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) {
      toast.error("Spotify havolasini kiriting");
      return;
    }

    try {
      setIsResolving(true);
      const res = await fetch("/api/spotify/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Havolani aniqlab bo'lmadi");

      // If Spotify Playlist URL pasted in the link tab, add it directly as a Spotify Playlist card!
      if (data.type === "playlist") {
        const meta = parseSpotifyEmbedMeta(data.trackUrl || clean);
        if (meta) {
          const newPl: SpotifyPlaylistItem = {
            id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: data.title || "Spotify Playlist",
            subtitle: data.subtitle || "Spotify Playlist",
            url: meta.canonicalUrl,
            embedUrl: meta.embedUrl,
            image: data.thumbnailUrl || null,
            displayMode: "expanded",
          };
          const nextPlaylists = [newPl, ...playlists].slice(0, 10);
          setPlaylists(nextPlaylists);
          setEnabled(true);
          setUrlInput("");
          await persistMusicState({ enabled: true, playlists: nextPlaylists });
          toast.success(`"${newPl.title}" Spotify Playlist sifatida qo'shildi!`);
          return;
        }
      }

      // If Spotify Album URL resolved multiple tracks, populate the full album!
      if (data.type === "album" && Array.isArray(data.tracks) && data.tracks.length > 1) {
        const imported: MusicTrackItem[] = data.tracks.slice(0, 20).map((tItem: any, idx: number) => ({
          id: `sp_alb_${Date.now()}_${idx}`,
          title: tItem.title || `Track ${idx + 1}`,
          artist: tItem.artist || data.title || "Spotify",
          image: tItem.artwork || data.thumbnailUrl || null,
          url: tItem.spotifySearchUrl || data.trackUrl,
          previewUrl: tItem.previewUrl || null,
        }));

        const nextAlbumTitle = data.title || "Spotify Album";
        setTracks(imported);
        setAlbumTitle(nextAlbumTitle);
        setEnabled(true);
        setUrlInput("");

        await persistMusicState({
          enabled: true,
          tracks: imported,
          albumTitle: nextAlbumTitle,
        });
        toast.success(`"${nextAlbumTitle}" albomi (${imported.length} ta trek) ulandi!`);
        return;
      }

      // Single Spotify Track
      const resolvedTrack: MusicTrackItem = {
        id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: data.title || "Spotify Track",
        artist: data.type === "track" ? "Spotify Track" : "Spotify Collection",
        image: data.thumbnailUrl || null,
        url: data.trackUrl,
        previewUrl: data.previewUrl || null,
      };

      const nextTracks =
        urlAddMode === "append" ? [...tracks, resolvedTrack].slice(0, 25) : [resolvedTrack];
      const nextAlbumTitle =
        nextTracks.length > 1 ? albumTitle || `${nextTracks[0].title} Album` : "";

      setTracks(nextTracks);
      setAlbumTitle(nextAlbumTitle);
      setEnabled(true);
      setUrlInput("");

      await persistMusicState({
        enabled: true,
        tracks: nextTracks,
        albumTitle: nextAlbumTitle,
      });

      toast.success(
        urlAddMode === "append"
          ? `"${resolvedTrack.title}" albomga qo'shildi`
          : `"${resolvedTrack.title}" vinil pleerga ulandi`
      );
    } catch (err: any) {
      toast.error(err.message || "Trekni yuklashda xatolik");
    } finally {
      setIsResolving(false);
    }
  };

  // Upload one or multiple MP3/WAV/M4A files (defaults to pure glossy black vinyl when no image!)
  const handleCustomAudioUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: "replace" | "append"
  ) => {
    const inputEl = e.target;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    setIsUploadingAudio(true);
    try {
      const uploadedTracks: MusicTrackItem[] = [];

      for (const file of files.slice(0, 15)) {
        if (
          !file.type.startsWith("audio/") &&
          !file.name.match(/\.(mp3|wav|m4a|ogg|aac|flac|weba)$/i)
        ) {
          toast.error(`${file.name}: faqat audio fayl (MP3, WAV, M4A, OGG) ruxsat etiladi`);
          continue;
        }
        if (file.size > 25 * 1024 * 1024) {
          toast.error(`${file.name}: hajmi 25MB dan oshmasligi kerak`);
          continue;
        }

        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Fayl yuklashda xatolik");

        const fileUrl = json.url || json.publicUrl;
        const storedTrackUrl = fileUrl.startsWith("data:")
          ? "custom-audio://uploaded"
          : fileUrl;
        const cleanTitle = file.name.replace(/\.[^/.]+$/, "");

        uploadedTracks.push({
          id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          artist: "Audio",
          image: null, // Pure glossy black vinyl when no artwork!
          url: storedTrackUrl,
          previewUrl: fileUrl,
        });
      }

      if (uploadedTracks.length === 0) return;

      const nextTracks =
        mode === "append"
          ? [...tracks, ...uploadedTracks].slice(0, 25)
          : uploadedTracks;
      const nextAlbumTitle =
        nextTracks.length > 1 ? albumTitle || "My Album" : "";

      setTracks(nextTracks);
      setAlbumTitle(nextAlbumTitle);
      setEnabled(true);
      setTrimStart(0);
      setTrimEnd(30);

      await persistMusicState({
        enabled: true,
        tracks: nextTracks,
        albumTitle: nextAlbumTitle,
      });

      toast.success(
        uploadedTracks.length > 1
          ? `${uploadedTracks.length} ta audio albomga yuklandi (qora vinil)`
          : `"${uploadedTracks[0].title}" yuklandi (rasmsiz qora vinil)`
      );
    } catch (err: any) {
      toast.error(err.message || "Audio yuklashda xatolik");
    } finally {
      setIsUploadingAudio(false);
      inputEl.value = "";
    }
  };

  // Optional cover upload or clear cover (switch to pure black vinyl) per track
  const handleTrackCoverUpload = async (
    trackId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCoverForId(trackId);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Rasm yuklashda xatolik");
      const imgUrl = json.url || json.publicUrl;
      const nextTracks = tracks.map((tr) =>
        tr.id === trackId ? { ...tr, image: imgUrl } : tr
      );
      setTracks(nextTracks);
      await persistMusicState({ tracks: nextTracks });
      toast.success("Trek muqovasi yangilandi");
    } catch (err: any) {
      toast.error(err.message || "Rasm yuklanmadi");
    } finally {
      setUploadingCoverForId(null);
      e.target.value = "";
    }
  };

  const handleClearTrackCover = async (trackId: string) => {
    const nextTracks = tracks.map((tr) =>
      tr.id === trackId ? { ...tr, image: null } : tr
    );
    setTracks(nextTracks);
    try {
      await persistMusicState({ tracks: nextTracks });
      toast.info("Rasm olib tashlandi — sof qora vinil tarelka");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    }
  };

  const handleMoveTrack = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= tracks.length) return;
    const nextTracks = [...tracks];
    const [moved] = nextTracks.splice(index, 1);
    nextTracks.splice(targetIdx, 0, moved);
    setTracks(nextTracks);
    try {
      await persistMusicState({ tracks: nextTracks });
    } catch (err: any) {
      toast.error(err.message || "Tartiblashda xatolik");
    }
  };

  const handleRemoveTrackById = async (trackId: string) => {
    if (previewingId === trackId && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingId(null);
    }
    const nextTracks = tracks.filter((tr) => tr.id !== trackId);
    const nextEnabled = nextTracks.length > 0 || playlists.length > 0 ? enabled : false;
    setTracks(nextTracks);
    setEnabled(nextEnabled);
    try {
      await persistMusicState({ enabled: nextEnabled, tracks: nextTracks });
      toast.info("Trek o'chirildi");
    } catch (err: any) {
      toast.error(err.message || "O'chirishda xatolik");
    }
  };

  const handleClearAllTracks = async () => {
    if (previewAudioRef.current) previewAudioRef.current.pause();
    if (trimAudioRef.current) trimAudioRef.current.pause();
    setPreviewingId(null);
    setIsPlayingTrimmed(false);
    setTracks([]);
    setAlbumTitle("");
    const nextEnabled = playlists.length > 0 ? enabled : false;
    setEnabled(nextEnabled);
    try {
      await persistMusicState({ enabled: nextEnabled, tracks: [], albumTitle: "" });
      toast.info("Barcha vinil treklar o'chirildi");
    } catch (err: any) {
      toast.error(err.message || "O'chirishda xatolik");
    }
  };

  // =========================================================================
  // SPOTIFY PLAYLIST HANDLERS (Coexists cleanly alongside Vinyl Disc / Album)
  // =========================================================================
  const handleAddSpotifyPlaylist = async (presetUrl?: string) => {
    const raw = (presetUrl ?? playlistUrlInput).trim();
    if (!raw) {
      toast.error("Spotify playlist havolasini kiriting");
      return;
    }

    const meta = parseSpotifyEmbedMeta(raw);
    if (!meta || (meta.type !== "playlist" && meta.type !== "album")) {
      toast.error(
        "To'g'ri Spotify Playlist yoki Album havolasini kiriting (open.spotify.com/playlist/...)"
      );
      return;
    }

    try {
      setIsAddingPlaylist(true);
      let resolvedTitle = "Spotify Playlist";
      let resolvedSubtitle: string | null = "Spotify Playlist";
      let resolvedImage: string | null = null;

      try {
        const res = await fetch("/api/spotify/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: meta.canonicalUrl }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.title) resolvedTitle = data.title;
          if (data.subtitle) resolvedSubtitle = data.subtitle;
          if (data.thumbnailUrl) resolvedImage = data.thumbnailUrl;
        }
      } catch {
        // Fallback to parsed Spotify embed metadata if oEmbed fails
      }

      const newPlaylist: SpotifyPlaylistItem = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: resolvedTitle,
        subtitle: resolvedSubtitle,
        url: meta.canonicalUrl,
        embedUrl: meta.embedUrl,
        image: resolvedImage,
        displayMode: "expanded",
      };

      const nextPlaylists = [newPlaylist, ...playlists].slice(0, 10);
      setPlaylists(nextPlaylists);
      setEnabled(true);
      if (!presetUrl) setPlaylistUrlInput("");

      await persistMusicState({
        enabled: true,
        playlists: nextPlaylists,
      });
      toast.success(`"${newPlaylist.title}" playlist qo'shildi!`);
    } catch (err: any) {
      toast.error(err.message || "Playlistni qo'shishda xatolik");
    } finally {
      setIsAddingPlaylist(false);
    }
  };

  const handleUpdatePlaylistLocal = (
    id: string,
    patch: Partial<SpotifyPlaylistItem>
  ) => {
    setPlaylists((prev) =>
      prev.map((pl) => (pl.id === id ? { ...pl, ...patch } : pl))
    );
  };

  const handleTogglePlaylistDisplayMode = async (
    id: string,
    mode: "expanded" | "compact"
  ) => {
    const nextPlaylists = playlists.map((pl) =>
      pl.id === id ? { ...pl, displayMode: mode } : pl
    );
    setPlaylists(nextPlaylists);
    try {
      await persistMusicState({ playlists: nextPlaylists });
      toast.success(
        mode === "expanded"
          ? "Playlist profilda ochiq ko'rinishda turadi"
          : "Playlist ixcham karta ko'rinishiga o'tdi (bosganda ochiladi)"
      );
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik");
    }
  };

  const handleMovePlaylist = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= playlists.length) return;
    const nextPlaylists = [...playlists];
    const [moved] = nextPlaylists.splice(index, 1);
    nextPlaylists.splice(targetIdx, 0, moved);
    setPlaylists(nextPlaylists);
    try {
      await persistMusicState({ playlists: nextPlaylists });
    } catch (err: any) {
      toast.error(err.message || "Tartiblashda xatolik");
    }
  };

  const handleRemovePlaylist = async (id: string) => {
    const nextPlaylists = playlists.filter((pl) => pl.id !== id);
    const nextEnabled = nextPlaylists.length > 0 || tracks.length > 0 ? enabled : false;
    setPlaylists(nextPlaylists);
    setEnabled(nextEnabled);
    try {
      await persistMusicState({ enabled: nextEnabled, playlists: nextPlaylists });
      toast.info("Playlist o'chirildi");
    } catch (err: any) {
      toast.error(err.message || "O'chirishda xatolik");
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      await persistMusicState();
      toast.success("Vinil musiqa sozlamalari saqlandi!");
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <DashboardHeader
        title={t.musicStudio.title}
        description={L(
          "Spotify Playlist va aylanuvchi Vinil Tarelka / Albomni birgalikda boshqaring — ikkalasi ham profilingizda yonma-yon ishlaydi.",
          "Управляйте Spotify-плейлистом и виниловым плеером вместе — оба работают рядом в вашем профиле.",
          "Manage your Spotify Playlist and spinning Vinyl Disc / Album together — both work side-by-side on your profile."
        )}
        action={
          <Button
            size="sm"
            onClick={handleSave}
            isLoading={isSaving}
            className="gap-1.5 text-xs font-black"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{t.musicStudio.saveChanges}</span>
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-6xl overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Controls, Active Tracklist / Album Builder, Pickers */}
          <div className="w-full min-w-0 space-y-6 lg:col-span-7">
            {/* Master Enable Switch */}
            <Card className="overflow-hidden p-0">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#254f1a] text-[#d2e823]">
                    <Disc3 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-heading text-sm font-black text-foreground">
                        {L("Vinil Musiqa Pleeri", "Виниловый музыкальный плеер", "Vinyl Music Player")}
                      </h3>
                      <Badge variant={isAlbum ? "pro" : "secondary"} className="text-[10px]">
                        {tracks.length === 0
                          ? L("Bo'sh", "Пусто", "Empty")
                          : isAlbum
                          ? L(`Albom (${tracks.length} trek)`, `Альбом (${tracks.length} треков)`, `Album (${tracks.length} tracks)`)
                          : L("Bitta tarelka", "Один диск", "Single vinyl")}
                      </Badge>
                      {playlists.length > 0 && (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/35 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                        >
                          {playlists.length} {L("Playlist", "Плейлист", "Playlist")}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-text-secondary">
                      {L(
                        "Vinil tarelka / albom ham, Spotify Playlist ham profilingizda birga ishlaydi.",
                        "Виниловый диск / альбом и Spotify-плейлист работают в вашем профиле одновременно.",
                        "Both Vinyl Disc / Album and Spotify Playlist work together on your profile."
                      )}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={async (val) => {
                    setEnabled(val);
                    try {
                      await persistMusicState({ enabled: val });
                      toast.success(val ? "Musiqa yoqildi" : "Musiqa o'chirildi");
                    } catch (err: any) {
                      toast.error(err.message || "Saqlashda xatolik");
                    }
                  }}
                  aria-label="Toggle profile music"
                />
              </div>
            </Card>

            {/* SPOTIFY PLAYLIST MANAGER CARD (Sits right in front of Vinyl Tracklist) */}
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black text-[#1ED760]">
                    <ListMusic className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-heading text-xs font-black text-foreground">
                      {L("Spotify Playlist Qo'shish", "Добавить Spotify Плейлист", "Add Spotify Playlist")}
                    </h3>
                    <p className="text-[11px] font-medium text-text-secondary">
                      {L(
                        'Oq karta ichida to\'liq tracklist, "Open in Spotify" va ulashish tugmalari bilan',
                        'Белая карточка с треклистом, кнопкой "Open in Spotify" и кнопкой "Поделиться"',
                        'White card with full tracklist, "Open in Spotify", and share controls'
                      )}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-[10px]">
                  {playlists.length} / 10
                </Badge>
              </div>

              <div className="space-y-4 p-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAddSpotifyPlaylist();
                  }}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <Input
                    value={playlistUrlInput}
                    onChange={(e) => setPlaylistUrlInput(e.target.value)}
                    placeholder="https://open.spotify.com/playlist/..."
                    leftIcon={<Link2 className="h-4 w-4" />}
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    isLoading={isAddingPlaylist}
                    className="shrink-0 gap-1.5 rounded-full bg-black px-5 text-xs font-extrabold text-white hover:bg-zinc-900 dark:bg-[#1ED760] dark:text-black dark:hover:bg-[#19c456]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{L("Playlist qo'shish", "Добавить плейлист", "Add playlist")}</span>
                  </Button>
                </form>

                {/* Quick 1-Click Test Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] font-bold text-text-secondary">
                    {L("Tez sinash:", "Быстрый тест:", "Quick try:")}
                  </span>
                  {PLAYLIST_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={isAddingPlaylist}
                      onClick={() => void handleAddSpotifyPlaylist(preset.url)}
                      className="rounded-full bg-[#eff0ec] px-3 py-1 text-[11px] font-bold text-[#1e2330] transition-colors hover:bg-[#e3e5de] disabled:opacity-50 dark:bg-white/10 dark:text-zinc-200"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                {/* Added Playlists List */}
                {playlists.length > 0 && (
                  <div className="space-y-3 pt-1">
                    {playlists.map((pl, idx) => (
                      <div
                        key={pl.id}
                        className="space-y-3 rounded-2xl border border-black/[0.08] bg-[#f3f3f1]/65 p-3.5 dark:border-white/[0.09] dark:bg-white/[0.03]"
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-900 shadow-xs">
                            {pl.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={pl.image}
                                alt={pl.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1DB954] to-black text-white">
                                <ListMusic className="h-5 w-5" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <Input
                                value={pl.title}
                                onChange={(e) =>
                                  handleUpdatePlaylistLocal(pl.id, { title: e.target.value })
                                }
                                onBlur={() => void persistMusicState({ playlists })}
                                placeholder="Playlist nomi"
                                className="h-8 text-xs font-bold"
                              />
                              <Input
                                value={pl.subtitle || ""}
                                onChange={(e) =>
                                  handleUpdatePlaylistLocal(pl.id, { subtitle: e.target.value })
                                }
                                onBlur={() => void persistMusicState({ playlists })}
                                placeholder="playlist by @username"
                                className="h-8 text-xs"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {/* Display Mode Switch: Expanded White Card vs Compact Tap-to-Open */}
                              <div className="inline-flex rounded-full bg-white/90 p-0.5 shadow-2xs dark:bg-white/10">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleTogglePlaylistDisplayMode(pl.id, "expanded")
                                  }
                                  className={cn(
                                    "rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition-colors",
                                    pl.displayMode !== "compact"
                                      ? "bg-black text-white dark:bg-[#d2e823] dark:text-[#1e2330]"
                                      : "text-text-secondary hover:text-foreground"
                                  )}
                                >
                                  {L("Ochiq karta", "Открытая карточка", "Expanded card")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleTogglePlaylistDisplayMode(pl.id, "compact")
                                  }
                                  className={cn(
                                    "rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition-colors",
                                    pl.displayMode === "compact"
                                      ? "bg-black text-white dark:bg-[#d2e823] dark:text-[#1e2330]"
                                      : "text-text-secondary hover:text-foreground"
                                  )}
                                >
                                  {L("Bosganda ochiladi", "По клику", "Tap to open")}
                                </button>
                              </div>

                              <div className="flex items-center gap-1">
                                <a
                                  href={pl.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Spotifyda ochish"
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-text-secondary hover:text-foreground dark:bg-white/10"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                                {playlists.length > 1 && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => void handleMovePlaylist(idx, -1)}
                                      title="Yuqoriga"
                                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-text-secondary disabled:opacity-30 dark:bg-white/10"
                                    >
                                      <ChevronUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === playlists.length - 1}
                                      onClick={() => void handleMovePlaylist(idx, 1)}
                                      title="Pastga"
                                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-text-secondary disabled:opacity-30 dark:bg-white/10"
                                    >
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleRemovePlaylist(pl.id)}
                                  title="Playlistni o'chirish"
                                  className="flex h-7 w-7 items-center justify-center rounded-full text-rose-500 hover:bg-rose-500/10"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Active Track / Album List Card */}
            {tracks.length > 0 && (
              <Card className="overflow-hidden p-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-5 py-3.5">
                  <span className="flex items-center gap-2 text-xs font-black text-[#254f1a] dark:text-[#d2e823]">
                    <Layers className="h-4 w-4" />
                    <span>
                      {isAlbum
                        ? `Albom treklari (${tracks.length} ta)`
                        : "Faol Vinil Trek (1 ta)"}
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearAllTracks}
                    className="h-8 gap-1 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hammasini tozalash</span>
                  </Button>
                </div>

                <div className="space-y-4 p-5">
                  {/* Album Name Input (shown when 2+ tracks) */}
                  {isAlbum && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="album-title-input"
                        className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary"
                      >
                        Albom nomi
                      </label>
                      <Input
                        id="album-title-input"
                        value={albumTitle}
                        onChange={(e) => setAlbumTitle(e.target.value)}
                        onBlur={() => void persistMusicState({ albumTitle })}
                        placeholder="Masalan: Night Vibes EP"
                      />
                    </div>
                  )}

                  {/* Individual Tracks List */}
                  <div className="space-y-2">
                    {tracks.map((track, idx) => {
                      const isRowPreviewing = previewingId === track.id;
                      return (
                        <div
                          key={track.id}
                          className="flex items-center gap-3 rounded-2xl border border-black/[0.07] bg-[#f3f3f1]/60 p-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
                        >
                          <span className="w-5 shrink-0 text-center font-mono text-[11px] font-black text-text-secondary">
                            {String(idx + 1).padStart(2, "0")}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleAudioPreview(track.id, track.previewUrl)}
                            title={isRowPreviewing ? "To'xtatish" : "Tinglab ko'rish"}
                            className="shrink-0 transition-transform active:scale-95"
                          >
                            <VinylDisc
                              image={track.image}
                              alt={track.title}
                              isPlaying={isRowPreviewing}
                              className="h-11 w-11"
                              holeSize="xs"
                            />
                          </button>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-foreground">
                              {track.title}
                            </p>
                            <p className="truncate text-[11px] font-medium text-text-secondary">
                              {track.artist} · {track.image ? "Rasmli vinil" : "Sof qora vinil"}
                            </p>
                          </div>

                          {/* Per-track controls: Cover upload/clear, reorder, remove */}
                          <div className="flex shrink-0 items-center gap-1">
                            <label
                              title="Muqova rasmi yuklash"
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-text-secondary shadow-2xs transition-colors hover:text-foreground dark:bg-white/10"
                            >
                              {uploadingCoverForId === track.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ImagePlus className="h-3.5 w-3.5" />
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => void handleTrackCoverUpload(track.id, e)}
                              />
                            </label>

                            {track.image && (
                              <button
                                type="button"
                                onClick={() => void handleClearTrackCover(track.id)}
                                title="Rasmni olib tashlash (qora vinil qilish)"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-text-secondary shadow-2xs transition-colors hover:text-foreground dark:bg-white/10"
                              >
                                <ImageOff className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {isAlbum && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveTrack(idx, -1)}
                                  title="Yuqoriga"
                                  className="flex h-8 w-7 items-center justify-center rounded-full bg-white text-text-secondary disabled:opacity-30 dark:bg-white/10"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === tracks.length - 1}
                                  onClick={() => void handleMoveTrack(idx, 1)}
                                  title="Pastga"
                                  className="flex h-8 w-7 items-center justify-center rounded-full bg-white text-text-secondary disabled:opacity-30 dark:bg-white/10"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => void handleRemoveTrackById(track.id)}
                              title="Trekni o'chirish"
                              className="flex h-8 w-8 items-center justify-center rounded-full text-rose-500 transition-colors hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Audio Trimmer for primary track */}
                  {primaryTrack?.previewUrl && (
                    <div className="space-y-3 rounded-2xl border border-black/[0.06] bg-[#f3f3f1]/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-extrabold text-foreground">
                          <Scissors className="h-3.5 w-3.5 text-[#254f1a] dark:text-[#d2e823]" />
                          <span>1-trek boshlanish va qirqish nuqtasi</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleResetTrim}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-text-secondary hover:text-foreground"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Tiklash</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <div className="mb-1 flex justify-between text-[11px] font-semibold">
                            <span className="text-text-secondary">Boshlanish:</span>
                            <span className="font-mono font-bold">{trimStart}s</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={Math.max(25, maxDuration - 2)}
                            step={1}
                            value={trimStart}
                            onChange={(e) => handleTrimChange(parseInt(e.target.value, 10), trimEnd)}
                            className="h-2 w-full cursor-pointer accent-[#254f1a] dark:accent-[#d2e823]"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-[11px] font-semibold">
                            <span className="text-text-secondary">Tugash:</span>
                            <span className="font-mono font-bold">{trimEnd}s</span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={maxDuration}
                            step={1}
                            value={trimEnd}
                            onChange={(e) => handleTrimChange(trimStart, parseInt(e.target.value, 10))}
                            className="h-2 w-full cursor-pointer accent-[#502274] dark:accent-[#e9c0e9]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="font-mono text-[11px] text-text-secondary">
                          {trimStart}s — {trimEnd}s ({trimEnd - trimStart}s)
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleToggleTrimmedPreview}
                          className="h-8 gap-1.5 text-xs"
                        >
                          {isPlayingTrimmed ? (
                            <>
                              <Pause className="h-3 w-3 fill-current" />
                              <span>To&apos;xtatish</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 fill-current" />
                              <span>Sinab ko&apos;rish</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Add / Search / Spotify URL / Upload Card */}
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border/70 p-3">
                <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[#eff0ec] p-1 dark:bg-white/[0.06]">
                  {[
                    { id: "search" as const, label: L("Qidiruv", "Поиск", "Search"), icon: Search },
                    { id: "link" as const, label: L("Spotify Havola", "Ссылка Spotify", "Spotify Link"), icon: Link2 },
                    { id: "upload" as const, label: L("Audio Yuklash", "Загрузить аудио", "Upload Audio"), icon: Upload },
                  ].map((tabItem) => {
                    const Icon = tabItem.icon;
                    const active = activeTab === tabItem.id;
                    return (
                      <button
                        key={tabItem.id}
                        type="button"
                        onClick={() => setActiveTab(tabItem.id)}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold transition-all",
                          active
                            ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                            : "text-text-secondary hover:text-foreground"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{tabItem.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5">
                {/* TAB 1: SEARCH */}
                {activeTab === "search" && (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSearch();
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Qo'shiq yoki ijrochi nomini yozing..."
                        leftIcon={<Search className="h-4 w-4" />}
                      />
                      <Button type="submit" isLoading={isSearching} className="shrink-0">
                        Qidirish
                      </Button>
                    </form>

                    {/* Quick Presets */}
                    <div className="flex flex-wrap gap-1.5">
                      {MUSIC_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setSearchQuery(preset.query);
                            void handleSearch(preset.query);
                          }}
                          className="rounded-full bg-[#eff0ec] px-3 py-1 text-[11px] font-bold text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-zinc-200"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Search Results */}
                    {searchResults.length > 0 && (
                      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                        {searchResults.map((item) => {
                          const isPrev = previewingId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-black/[0.06] bg-[#f3f3f1]/55 p-2.5 dark:border-white/[0.08] dark:bg-white/[0.03] sm:flex-nowrap"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleAudioPreview(item.id, item.previewUrl)}
                                  className="shrink-0 transition-transform active:scale-95"
                                  title="Tinglab ko'rish"
                                >
                                  <VinylDisc
                                    image={item.artwork || null}
                                    alt={item.title}
                                    isPlaying={isPrev}
                                    className="h-11 w-11"
                                    holeSize="xs"
                                  />
                                </button>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-extrabold text-foreground">
                                    {item.title}
                                  </p>
                                  <p className="truncate text-[11px] font-medium text-text-secondary">
                                    {item.artist}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => void handlePickSearchTrack(item, "replace")}
                                  className="h-8 px-3 text-[11px]"
                                >
                                  Tanlash
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => void handlePickSearchTrack(item, "append")}
                                  className="h-8 gap-1 px-3 text-[11px]"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Albomga</span>
                                </Button>
                              </div>
                            </div>
                          );
                        })}

                        {hasMoreResults && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            isLoading={isLoadingMore}
                            onClick={handleLoadMoreResults}
                            className="mt-2 w-full"
                          >
                            Ko&apos;proq yuklash
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: SPOTIFY LINK (Track OR Full Album) */}
                {activeTab === "link" && (
                  <form onSubmit={handleResolveUrl} className="space-y-4">
                    <p className="text-xs font-medium leading-relaxed text-text-secondary">
                      Istalgan <strong>Spotify Track</strong> yoki <strong>Spotify Album</strong> havolasini joylashtiring. Albom havolasi kiritilsa, barcha treklari avtomatik yuklanadi.
                    </p>
                    <Input
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://open.spotify.com/track/... yoki /album/..."
                      leftIcon={<Link2 className="h-4 w-4" />}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-full bg-[#eff0ec] p-1 dark:bg-white/10">
                        <button
                          type="button"
                          onClick={() => setUrlAddMode("replace")}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors",
                            urlAddMode === "replace"
                              ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                              : "text-text-secondary"
                          )}
                        >
                          Asosiy qilib qo&apos;yish
                        </button>
                        <button
                          type="button"
                          onClick={() => setUrlAddMode("append")}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors",
                            urlAddMode === "append"
                              ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                              : "text-text-secondary"
                          )}
                        >
                          + Albomga qo&apos;shish
                        </button>
                      </div>

                      <Button type="submit" isLoading={isResolving} size="sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Ulash</span>
                      </Button>
                    </div>
                  </form>
                )}

                {/* TAB 3: CUSTOM AUDIO UPLOAD (Defaults to pure black vinyl!) */}
                {activeTab === "upload" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-dashed border-black/15 bg-[#f3f3f1]/60 p-6 text-center dark:border-white/15 dark:bg-white/[0.03]">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#09090b] text-white shadow-md">
                        {isUploadingAudio ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <FileAudio className="h-5 w-5" />
                        )}
                      </span>
                      <h4 className="mt-3 font-heading text-sm font-black text-foreground">
                        MP3 / WAV / M4A yuklash
                      </h4>
                      <p className="mx-auto mt-1 max-w-sm text-xs font-medium text-text-secondary">
                        Rasmsiz yuklangan musiqa avtomatik <strong>sof qora vinil tarelka</strong> sifatida chiqadi. Bir nechta fayl tanlab birdaniga albom ham yaratishingiz mumkin.
                      </p>

                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#254f1a] px-5 text-xs font-black text-[#d2e823] shadow-sm transition-transform hover:brightness-95 active:scale-[0.98] dark:bg-[#d2e823] dark:text-[#1e2330]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Yangi yuklash</span>
                          <input
                            type="file"
                            accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
                            multiple
                            disabled={isUploadingAudio}
                            onChange={(e) => void handleCustomAudioUpload(e, "replace")}
                            className="hidden"
                          />
                        </label>

                        {tracks.length > 0 && (
                          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#502274] px-5 text-xs font-black text-[#e9c0e9] shadow-sm transition-transform hover:brightness-110 active:scale-[0.98]">
                            <Plus className="h-3.5 w-3.5" />
                            <span>Albomga qo&apos;shish</span>
                            <input
                              type="file"
                              accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
                              multiple
                              disabled={isUploadingAudio}
                              onChange={(e) => void handleCustomAudioUpload(e, "append")}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* RIGHT COLUMN: Live Spotify Playlist Preview + Live Vinyl Showcase & Layout Selector */}
          <div className="w-full min-w-0 space-y-6 lg:col-span-5">
            {/* Live Spotify Playlist Preview (Matches exact Linktree/Spotify white card design) */}
            {playlists.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1 text-[10px] font-black uppercase tracking-[0.16em] text-text-secondary">
                  <span>{L("Jonli Spotify Playlist Ko'rinishi", "Превью Spotify плейлиста", "Live Spotify Playlist Preview")}</span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                    {playlists.length} {L("ta playlist", "плейлист(а)", "playlist(s)")}
                  </span>
                </div>
                <SpotifyPlaylistShowcase playlists={playlists} inPreview={true} />
              </div>
            )}

            {/* Live Interactive Vinyl Stage */}
            <Card className="overflow-hidden border-black/15 bg-[#09090b] p-6 text-center text-white shadow-xl">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em] text-white/50">
                <span>{L("Jonli Vinil Ko'rinishi", "Превью винила", "Live Vinyl Preview")}</span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-white/80">
                  {isAlbum
                    ? L(`Albom · ${tracks.length}`, `Альбом · ${tracks.length}`, `Album · ${tracks.length}`)
                    : L("Single Tarelka", "Один диск", "Single Vinyl")}
                </span>
              </div>

              <div className="my-7 flex flex-col items-center justify-center">
                {tracks.length === 0 ? (
                  <div className="flex flex-col items-center">
                    <div className="flex h-40 w-40 items-center justify-center rounded-[1.5rem] border border-white/10 bg-[#111114] p-2.5">
                      <VinylDisc image={null} isPlaying={false} className="h-full w-full" holeSize="md" />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-white/55">
                      Chapdan musiqa tanlang — tarelka darhol ko&apos;rinadi
                    </p>
                  </div>
                ) : !isAlbum ? (
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => toggleAudioPreview(primaryTrack!.id, primaryTrack?.previewUrl)}
                      className="flex h-44 w-44 cursor-pointer items-center justify-center rounded-[1.5rem] border border-white/15 bg-[#121216] p-2.5 shadow-2xl transition-transform hover:scale-[1.02] active:scale-[0.98]"
                      title="Play / Pause uchun tarelkaga bosing"
                    >
                      <VinylDisc
                        image={primaryTrack?.image}
                        alt={primaryTrack?.title}
                        isPlaying={previewingId === primaryTrack?.id}
                        className="h-full w-full"
                        holeSize="md"
                      />
                    </button>
                    <p className="mt-3 text-sm font-black text-white">{primaryTrack?.title}</p>
                    <p className="text-xs font-medium text-white/55">
                      {previewingId === primaryTrack?.id
                        ? "Ijro etilmoqda — to'xtatish uchun tarelkaga bosing"
                        : "Eshitish uchun tarelkaga bosing"}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="relative flex items-center pr-14">
                      <div className="absolute right-0 top-1/2 -translate-y-1/2">
                        <VinylDisc
                          image={primaryTrack?.image}
                          alt={primaryTrack?.title}
                          isPlaying={Boolean(previewingId)}
                          className="h-36 w-36"
                          holeSize="md"
                        />
                      </div>
                      <div className="relative z-10 h-40 w-40 overflow-hidden rounded-2xl border border-white/15 bg-[#111114] shadow-2xl">
                        {primaryTrack?.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={primaryTrack.image}
                            alt={albumTitle || primaryTrack.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#09090b]">
                            <Disc3 className="h-10 w-10 text-white/30" />
                          </div>
                        )}
                        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/80 px-2.5 py-0.5 text-[10px] font-black text-white">
                          {tracks.length} tracks
                        </span>
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-black text-white">
                      {albumTitle || primaryTrack?.title}
                    </p>
                    <p className="text-xs font-medium text-white/55">
                      Bio sahifada bosilsa barcha {tracks.length} ta trek alohida ochiladi
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Display Position Selector */}
            <Card className="space-y-3 p-5">
              <h3 className="font-heading text-sm font-black text-foreground">
                {L("Bio sahifada joylashuvi", "Расположение на странице", "Display Position on Bio Page")}
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {[
                  {
                    id: "floating" as const,
                    title: L("Suzuvchi Tarelka (Pastki burchak)", "Плавающий диск (в углу)", "Floating Vinyl (Bottom Corner)"),
                    desc: L(
                      "Ekran burchagida minimalist aylanuvchi vinil tarelka / albom.",
                      "Минималистичный вращающийся виниловый диск / альбом в углу экрана.",
                      "Minimalist spinning vinyl disc / album in the bottom corner."
                    ),
                  },
                  {
                    id: "card" as const,
                    title: L("Markaziy Vinil Blok (Bio ichida)", "Центральный блок (внутри профиля)", "Centered Vinyl Block (Inside Bio)"),
                    desc: L(
                      "Profil havolalari ustida yirik vinil tarelka yoki albom muqovasi.",
                      "Крупный виниловый диск или обложка альбома над ссылками профиля.",
                      "Prominent vinyl disc or album sleeve right above your profile links."
                    ),
                  },
                ].map((opt) => {
                  const selected = layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={async () => {
                        setLayout(opt.id);
                        try {
                          await persistMusicState({ layout: opt.id });
                          toast.success("Joylashuv yangilandi");
                        } catch (err: any) {
                          toast.error(err.message || "Xatolik");
                        }
                      }}
                      className={cn(
                        "flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all",
                        selected
                          ? "border-[#254f1a] bg-[#254f1a]/10 dark:border-[#d2e823] dark:bg-[#d2e823]/10"
                          : "border-black/[0.08] bg-[#f3f3f1]/50 hover:border-black/20 dark:border-white/10 dark:bg-white/[0.03]"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                          selected
                            ? "border-[#254f1a] dark:border-[#d2e823]"
                            : "border-zinc-400"
                        )}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-[#254f1a] dark:bg-[#d2e823]" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-foreground">{opt.title}</p>
                        <p className="mt-0.5 text-[11px] font-medium text-text-secondary">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
