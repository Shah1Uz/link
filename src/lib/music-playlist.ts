export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  image?: string | null;
  url?: string | null;
  previewUrl?: string | null;
}

export interface SpotifyPlaylistItem {
  id: string;
  title: string;
  subtitle?: string | null;
  url: string;
  embedUrl: string;
  image?: string | null;
  displayMode?: "expanded" | "compact";
}

export interface MusicThemeLike {
  spotifyMusicEnabled?: boolean;
  spotifyTrackUrl?: string | null;
  spotifyTrackTitle?: string | null;
  spotifyTrackArtist?: string | null;
  spotifyTrackImage?: string | null;
  spotifyTrackPreview?: string | null;
  spotifyAlbumTitle?: string | null;
  spotifyPlaylistJson?: string | null;
  spotifyMusicLayout?: "floating" | "card" | string | null;
  spotifyMusicAutoplay?: boolean;
  accentColor?: string;
}

export function isDirectAudioUrl(url?: string | null): boolean {
  if (!url) return false;
  const clean = url.split("#")[0].split("?")[0].toLowerCase();
  return (
    url.startsWith("/uploads/") ||
    url.startsWith("data:audio/") ||
    /\.(mp3|wav|m4a|ogg|aac|flac|weba)$/.test(clean)
  );
}

export function parseSpotifyEmbedMeta(url?: string | null): {
  type: "playlist" | "album" | "track" | "episode";
  id: string;
  canonicalUrl: string;
  embedUrl: string;
} | null {
  if (!url) return null;
  let clean = url.trim();
  if (!clean) return null;

  const uriMatch = clean.match(/^spotify:(playlist|album|track|episode):([a-zA-Z0-9]+)/i);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase() as "playlist" | "album" | "track" | "episode";
    const id = uriMatch[2];
    return {
      type,
      id,
      canonicalUrl: `https://open.spotify.com/${type}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
    };
  }

  clean = clean.replace(/open\.spotify\.com\/intl-[a-z-]+\//i, "open.spotify.com/");
  const webMatch = clean.match(
    /open\.spotify\.com\/(?:embed\/)?(playlist|album|track|episode)\/([a-zA-Z0-9]+)/i
  );
  if (!webMatch) return null;
  const type = webMatch[1].toLowerCase() as "playlist" | "album" | "track" | "episode";
  const id = webMatch[2];
  return {
    type,
    id,
    canonicalUrl: `https://open.spotify.com/${type}/${id}`,
    embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
  };
}

function sanitizeTrackList(raw: unknown): MusicTrackItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === "object")
    .slice(0, 25)
    .map((item: any, idx: number) => ({
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `track_${idx}`,
      title:
        typeof item.title === "string" && item.title.trim()
          ? item.title.trim().slice(0, 140)
          : `Track ${idx + 1}`,
      artist:
        typeof item.artist === "string" && item.artist.trim()
          ? item.artist.trim().slice(0, 120)
          : "Audio",
      image:
        typeof item.image === "string" && item.image.trim()
          ? item.image.trim()
          : null,
      url:
        typeof item.url === "string" && item.url.trim()
          ? item.url.trim()
          : null,
      previewUrl:
        typeof item.previewUrl === "string" && item.previewUrl.trim()
          ? item.previewUrl.trim()
          : null,
    }));
}

function sanitizePlaylistList(raw: unknown): SpotifyPlaylistItem[] {
  if (!Array.isArray(raw)) return [];
  const out: SpotifyPlaylistItem[] = [];
  for (let idx = 0; idx < Math.min(raw.length, 10); idx++) {
    const item: any = raw[idx];
    if (!item || typeof item !== "object") continue;
    const rawUrl = typeof item.url === "string" ? item.url.trim() : "";
    const meta = parseSpotifyEmbedMeta(rawUrl || item.embedUrl);
    if (!meta) continue;
    out.push({
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `pl_${meta.id}_${idx}`,
      title:
        typeof item.title === "string" && item.title.trim()
          ? item.title.trim().slice(0, 160)
          : "Spotify Playlist",
      subtitle:
        typeof item.subtitle === "string" && item.subtitle.trim()
          ? item.subtitle.trim().slice(0, 120)
          : null,
      url: meta.canonicalUrl,
      embedUrl: meta.embedUrl,
      image:
        typeof item.image === "string" && item.image.trim()
          ? item.image.trim()
          : null,
      displayMode: item.displayMode === "compact" ? "compact" : "expanded",
    });
  }
  return out;
}

/**
 * Parses both legacy array `spotifyPlaylistJson` and v2 envelope `{ version: 2, tracks, playlists }`.
 */
export function parseMusicConfig(theme?: MusicThemeLike | null): {
  tracks: MusicTrackItem[];
  playlists: SpotifyPlaylistItem[];
} {
  if (!theme) return { tracks: [], playlists: [] };

  if (theme.spotifyPlaylistJson && typeof theme.spotifyPlaylistJson === "string") {
    try {
      const parsed = JSON.parse(theme.spotifyPlaylistJson);
      if (Array.isArray(parsed)) {
        const cleaned = sanitizeTrackList(parsed);
        if (cleaned.length > 0) {
          return { tracks: cleaned, playlists: [] };
        }
      } else if (parsed && typeof parsed === "object") {
        const tracks = sanitizeTrackList((parsed as any).tracks);
        const playlists = sanitizePlaylistList((parsed as any).playlists);
        if (tracks.length > 0 || playlists.length > 0 || (parsed as any).version === 2) {
          return { tracks, playlists };
        }
      }
    } catch {
      // Fall back to single legacy track fields
    }
  }

  if (theme.spotifyTrackTitle || theme.spotifyTrackUrl || theme.spotifyTrackPreview) {
    return {
      tracks: [
        {
          id: "primary-track",
          title: theme.spotifyTrackTitle || "Music",
          artist: theme.spotifyTrackArtist || "Audio",
          image: theme.spotifyTrackImage || null,
          url: theme.spotifyTrackUrl || null,
          previewUrl:
            theme.spotifyTrackPreview ||
            (isDirectAudioUrl(theme.spotifyTrackUrl) ? theme.spotifyTrackUrl || null : null),
        },
      ],
      playlists: [],
    };
  }

  return { tracks: [], playlists: [] };
}

/**
 * Safely parses vinyl/album tracks; wraps single legacy `spotifyTrack*` fields so existing profiles keep working.
 */
export function parseMusicTracks(theme?: MusicThemeLike | null): MusicTrackItem[] {
  return parseMusicConfig(theme).tracks;
}

/**
 * Safely parses embedded Spotify playlists stored alongside vinyl tracks.
 */
export function parseSpotifyPlaylists(theme?: MusicThemeLike | null): SpotifyPlaylistItem[] {
  return parseMusicConfig(theme).playlists;
}

export function serializeMusicTracks(
  tracks: MusicTrackItem[],
  playlists: SpotifyPlaylistItem[] = []
): string | null {
  const sanitizedTracks = sanitizeTrackList(tracks);
  const sanitizedPlaylists = sanitizePlaylistList(playlists);

  if (sanitizedTracks.length === 0 && sanitizedPlaylists.length === 0) {
    return null;
  }

  if (sanitizedPlaylists.length === 0) {
    return JSON.stringify(sanitizedTracks);
  }

  return JSON.stringify({
    version: 2,
    tracks: sanitizedTracks,
    playlists: sanitizedPlaylists,
  });
}
