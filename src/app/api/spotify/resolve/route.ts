import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export interface ResolvedTrackItem {
  id: string;
  title: string;
  artist: string;
  artwork: string;
  previewUrl: string | null;
  spotifySearchUrl: string;
  source?: "itunes" | "deezer";
}

function normalizeTrackKey(title: string, artist: string): string {
  const cleanTitle = (title || "")
    .toLowerCase()
    .replace(/[\(\[].*?[\)\]]/g, "")
    .replace(/[^a-z0-9\u0400-\u04FF]/g, "");
  const cleanArtist = (artist || "")
    .toLowerCase()
    .split(/[,&]|feat\.?|ft\.?/i)[0]
    .replace(/[^a-z0-9\u0400-\u04FF]/g, "");
  return `${cleanTitle}::${cleanArtist}`;
}

async function searchItunesTracks(
  query: string,
  limit: number,
  offset: number,
  country?: string
): Promise<ResolvedTrackItem[]> {
  try {
    const countryParam = country ? `&country=${country}` : "";
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=${limit}&offset=${offset}${countryParam}`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((item: any) => ({
      id: `itunes_${item.trackId || Math.random().toString(36)}`,
      title: item.trackName || "Unknown Song",
      artist: item.artistName || "Unknown Artist",
      artwork: (item.artworkUrl100 || "").replace("100x100bb.jpg", "400x400bb.jpg"),
      previewUrl: item.previewUrl || null,
      spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(
        `${item.trackName} ${item.artistName}`
      )}`,
      source: "itunes" as const,
    }));
  } catch {
    return [];
  }
}

async function searchDeezerTracks(
  query: string,
  limit: number,
  offset: number
): Promise<{ items: ResolvedTrackItem[]; hasNext: boolean }> {
  try {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}&index=${offset}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return { items: [], hasNext: false };
    const data = await res.json();
    const items: ResolvedTrackItem[] = (data.data || []).map((item: any) => ({
      id: `deezer_${item.id || Math.random().toString(36)}`,
      title: item.title_short || item.title || "Unknown Song",
      artist: item.artist?.name || "Unknown Artist",
      artwork:
        item.album?.cover_big ||
        item.album?.cover_medium ||
        item.artist?.picture_big ||
        "",
      previewUrl: item.preview || null,
      spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(
        `${item.title_short || item.title} ${item.artist?.name || ""}`
      )}`,
      source: "deezer" as const,
    }));
    return { items, hasNext: Boolean(data.next) };
  } catch {
    return { items: [], hasNext: false };
  }
}

async function searchAlbumTracks(albumQuery: string, fallbackArtwork?: string | null): Promise<ResolvedTrackItem[]> {
  const cleanQ = albumQuery.replace(/[\(\[].*?[\)\]]/g, "").trim();
  if (!cleanQ) return [];

  // 1) Try iTunes Album search -> lookup songs
  try {
    const searchRes = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQ)}&entity=album&limit=3`,
      { cache: "no-store" }
    );
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      const firstAlbum = searchData?.results?.[0];
      if (firstAlbum?.collectionId) {
        const lookupRes = await fetch(
          `https://itunes.apple.com/lookup?id=${firstAlbum.collectionId}&entity=song&limit=20`,
          { cache: "no-store" }
        );
        if (lookupRes.ok) {
          const lookupData = await lookupRes.json();
          const songs = (lookupData?.results || []).filter(
            (r: any) => r.wrapperType === "track" && r.trackName
          );
          if (songs.length > 0) {
            return songs.slice(0, 20).map((item: any, idx: number) => ({
              id: `itunes_alb_${item.trackId || idx}`,
              title: item.trackName || `Track ${idx + 1}`,
              artist: item.artistName || firstAlbum.artistName || "Artist",
              artwork:
                (item.artworkUrl100 || firstAlbum.artworkUrl100 || "").replace(
                  "100x100bb.jpg",
                  "400x400bb.jpg"
                ) ||
                fallbackArtwork ||
                "",
              previewUrl: item.previewUrl || null,
              spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(
                `${item.trackName} ${item.artistName || ""}`
              )}`,
              source: "itunes" as const,
            }));
          }
        }
      }
    }
  } catch {
    // Fall through to Deezer
  }

  // 2) Fallback to Deezer album search -> album tracks
  try {
    const dzSearch = await fetch(
      `https://api.deezer.com/search/album?q=${encodeURIComponent(cleanQ)}&limit=3`,
      { cache: "no-store" }
    );
    if (dzSearch.ok) {
      const dzData = await dzSearch.json();
      const firstAlbum = dzData?.data?.[0];
      if (firstAlbum?.id) {
        const tracksRes = await fetch(
          `https://api.deezer.com/album/${firstAlbum.id}/tracks?limit=20`,
          { cache: "no-store" }
        );
        if (tracksRes.ok) {
          const tracksData = await tracksRes.json();
          const songs = tracksData?.data || [];
          if (songs.length > 0) {
            const cover =
              firstAlbum.cover_big ||
              firstAlbum.cover_medium ||
              fallbackArtwork ||
              "";
            return songs.slice(0, 20).map((item: any, idx: number) => ({
              id: `deezer_alb_${item.id || idx}`,
              title: item.title_short || item.title || `Track ${idx + 1}`,
              artist: item.artist?.name || firstAlbum.artist?.name || "Artist",
              artwork: cover,
              previewUrl: item.preview || null,
              spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(
                `${item.title_short || item.title} ${item.artist?.name || ""}`
              )}`,
              source: "deezer" as const,
            }));
          }
        }
      }
    }
  } catch {
    // Ignore fallback failure
  }

  return [];
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const inputUrl = (body.url || "").trim();

    if (!inputUrl) {
      return NextResponse.json({ error: "Spotify URL is required" }, { status: 400 });
    }

    // Normalize spotify:track:xxx or international open.spotify.com/intl-xx/... URL
    let cleanUrl = inputUrl.replace(/open\.spotify\.com\/intl-[a-z-]+\//i, "open.spotify.com/");
    if (cleanUrl.startsWith("spotify:track:")) {
      cleanUrl = `https://open.spotify.com/track/${cleanUrl.replace("spotify:track:", "")}`;
    } else if (cleanUrl.startsWith("spotify:album:")) {
      cleanUrl = `https://open.spotify.com/album/${cleanUrl.replace("spotify:album:", "")}`;
    } else if (cleanUrl.startsWith("spotify:playlist:")) {
      cleanUrl = `https://open.spotify.com/playlist/${cleanUrl.replace("spotify:playlist:", "")}`;
    }

    // Call Spotify official oEmbed API
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(cleanUrl)}`;
    const res = await fetch(oembedUrl);

    if (!res.ok) {
      return NextResponse.json(
        { error: "Could not fetch track from Spotify. Make sure the link is valid." },
        { status: 400 }
      );
    }

    const data = await res.json();

    const trackIdMatch = cleanUrl.match(/\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
    const itemType = trackIdMatch ? trackIdMatch[1] : "track";
    const itemId = trackIdMatch ? trackIdMatch[2] : "";

    const iframeUrl =
      itemId
        ? `https://open.spotify.com/embed/${itemType}/${itemId}?utm_source=generator`
        : data.iframe_url || null;

    // Extract richer creator/playlist subtitle from Spotify page title if available
    let subtitle: string | null = null;
    if (itemType === "playlist" || itemType === "album") {
      try {
        const pageRes = await fetch(cleanUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; BioSpaceBot/1.0)",
            "Accept-Language": "en-US,en;q=0.9",
          },
          cache: "no-store",
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          const ogTitle =
            html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] ||
            html.match(/<title>([^<]+)<\/title>/i)?.[1] ||
            "";
          const byMatch = ogTitle.match(/-\s*(playlist\s+by\s+[^|]+|Album\s+by\s+[^|]+)/i);
          if (byMatch?.[1]) {
            subtitle = byMatch[1].replace(/\s*\|\s*Spotify.*$/i, "").trim();
          } else {
            const ogDesc = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i)?.[1];
            if (ogDesc) {
              const parts = ogDesc.split("·").map((s) => s.trim()).filter(Boolean);
              if (parts.length >= 2) {
                subtitle = `${itemType === "playlist" ? "playlist by " : ""}${parts[0]}`;
              }
            }
          }
        }
      } catch {
        // Optional metadata enhancement; ignore failures
      }
    }

    // Attempt to resolve direct playable audio preview (and album tracks if album URL)
    let previewUrl: string | null = null;
    let albumTracks: ResolvedTrackItem[] = [];
    if (data.title && itemType !== "playlist") {
      if (itemType === "album") {
        albumTracks = await searchAlbumTracks(data.title, data.thumbnail_url || null);
        if (albumTracks[0]?.previewUrl) {
          previewUrl = albumTracks[0].previewUrl;
        }
      }
      if (!previewUrl) {
        const searchTitle = data.title.replace(/[\(\[].*?[\)\]]/g, "").trim();
        const itunesMatches = await searchItunesTracks(searchTitle, 1, 0);
        if (itunesMatches[0]?.previewUrl) {
          previewUrl = itunesMatches[0].previewUrl;
        } else {
          const deezerMatches = await searchDeezerTracks(searchTitle, 1, 0);
          if (deezerMatches.items[0]?.previewUrl) {
            previewUrl = deezerMatches.items[0].previewUrl;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      title: data.title || "Spotify Track",
      subtitle: subtitle || (itemType === "playlist" ? "Spotify Playlist" : null),
      thumbnailUrl: data.thumbnail_url || null,
      iframeUrl,
      previewUrl,
      trackUrl: itemId ? `https://open.spotify.com/${itemType}/${itemId}` : cleanUrl,
      type: itemType,
      tracks: albumTracks,
      width: data.width,
      height: data.height,
    });
  } catch (error: any) {
    console.error("Spotify resolve error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to resolve Spotify track" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();
    const limitParam = parseInt(searchParams.get("limit") || "30", 10);
    const offsetParam = parseInt(searchParams.get("offset") || "0", 10);

    const perSourceLimit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 30, 6), 50);
    const offset = Math.max(Number.isFinite(offsetParam) ? offsetParam : 0, 0);

    if (!query) {
      return NextResponse.json({ results: [], hasMore: false, nextOffset: 0 });
    }

    // Query iTunes Global, iTunes UZ, and Deezer simultaneously so CIS/Uzbek & global tracks all appear
    const [itunesGlobal, itunesUz, deezerRes] = await Promise.all([
      searchItunesTracks(query, perSourceLimit, offset),
      offset === 0
        ? searchItunesTracks(query, 20, 0, "uz")
        : Promise.resolve([] as ResolvedTrackItem[]),
      searchDeezerTracks(query, perSourceLimit, offset),
    ]);

    const seen = new Map<string, ResolvedTrackItem>();

    // Prefer iTunes entries first (stable non-expiring audio previews), then add Deezer catalog tracks
    const orderedSources = [...itunesGlobal, ...itunesUz, ...deezerRes.items];
    for (const item of orderedSources) {
      const key = normalizeTrackKey(item.title, item.artist);
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, item);
      } else if (!existing.previewUrl && item.previewUrl) {
        seen.set(key, item);
      }
    }

    const results = Array.from(seen.values());
    const hasMore =
      itunesGlobal.length >= perSourceLimit ||
      deezerRes.hasNext ||
      deezerRes.items.length >= perSourceLimit;

    return NextResponse.json({
      results,
      hasMore,
      nextOffset: offset + perSourceLimit,
    });
  } catch (error: any) {
    console.error("Spotify search error:", error);
    return NextResponse.json({ results: [], hasMore: false, nextOffset: 0 });
  }
}
