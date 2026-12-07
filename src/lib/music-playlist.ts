export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  image?: string | null;
  url?: string | null;
  previewUrl?: string | null;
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

/**
 * Safely parses `spotifyPlaylistJson` if present; otherwise wraps the single
 * legacy `spotifyTrack*` fields into a 1-item array so existing profiles keep working.
 */
export function parseMusicTracks(theme?: MusicThemeLike | null): MusicTrackItem[] {
  if (!theme) return [];

  if (theme.spotifyPlaylistJson && typeof theme.spotifyPlaylistJson === "string") {
    try {
      const parsed = JSON.parse(theme.spotifyPlaylistJson);
      if (Array.isArray(parsed)) {
        const cleaned: MusicTrackItem[] = parsed
          .filter((item) => item && typeof item === "object")
          .slice(0, 25)
          .map((item: any, idx: number) => ({
            id:
              typeof item.id === "string" && item.id.trim()
                ? item.id.trim()
                : `track_${idx}_${Date.now()}`,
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
        if (cleaned.length > 0) {
          return cleaned;
        }
      }
    } catch {
      // Fall back to single legacy track fields
    }
  }

  if (theme.spotifyTrackTitle || theme.spotifyTrackUrl || theme.spotifyTrackPreview) {
    return [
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
    ];
  }

  return [];
}

export function serializeMusicTracks(tracks: MusicTrackItem[]): string | null {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  const sanitized = tracks.slice(0, 25).map((t, idx) => ({
    id: t.id || `track_${idx}`,
    title: (t.title || `Track ${idx + 1}`).trim().slice(0, 140),
    artist: (t.artist || "Audio").trim().slice(0, 120),
    image: t.image && t.image.trim() ? t.image.trim() : null,
    url: t.url && t.url.trim() ? t.url.trim() : null,
    previewUrl: t.previewUrl && t.previewUrl.trim() ? t.previewUrl.trim() : null,
  }));
  return JSON.stringify(sanitized);
}
