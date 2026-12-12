import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  buildDefaultRules,
  encryptToken,
  getInstagramWorkspace,
  getMetaConfig,
  saveInstagramWorkspace,
} from "@/lib/instagram-autodm";
import { getSiteBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const baseUrl = getSiteBaseUrl().replace(/\/$/, "");
  const dashUrl = `${baseUrl}/dashboard/instagram`;

  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.redirect(`${baseUrl}/sign-in`);
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, username: true },
    });
    if (!profile) {
      return NextResponse.redirect(`${dashUrl}?error=profile_not_found`);
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const oauthError = searchParams.get("error");

    if (oauthError || !code) {
      return NextResponse.redirect(
        `${dashUrl}?error=${encodeURIComponent(oauthError || "missing_code")}`
      );
    }

    const cookieState = request.cookies.get("biospace_ig_oauth_state")?.value;
    if (!cookieState || !state || cookieState !== state) {
      return NextResponse.redirect(`${dashUrl}?error=invalid_state`);
    }

    const meta = await getMetaConfig();
    if (!meta.appId || !meta.appSecret) {
      return NextResponse.redirect(`${dashUrl}?error=meta_not_configured`);
    }

    const redirectUri = `${baseUrl}/api/instagram/callback`;

    // 1) Exchange authorization code for short-lived Instagram User Access Token
    const form = new URLSearchParams();
    form.set("client_id", meta.appId);
    form.set("client_secret", meta.appSecret);
    form.set("grant_type", "authorization_code");
    form.set("redirect_uri", redirectUri);
    form.set("code", code);

    const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson?.access_token) {
      console.error("Instagram token exchange failed:", tokenJson);
      return NextResponse.redirect(`${dashUrl}?error=token_exchange_failed`);
    }

    let finalToken: string = tokenJson.access_token;
    let expiresAt: string | null = null;

    // 2) Upgrade to 60-day long-lived token
    try {
      const longUrl = new URL("https://graph.instagram.com/access_token");
      longUrl.searchParams.set("grant_type", "ig_exchange_token");
      longUrl.searchParams.set("client_secret", meta.appSecret);
      longUrl.searchParams.set("access_token", finalToken);
      const longRes = await fetch(longUrl.toString());
      if (longRes.ok) {
        const longJson = await longRes.json();
        if (longJson.access_token) {
          finalToken = longJson.access_token;
          const ttlSec = Number(longJson.expires_in) || 60 * 24 * 3600;
          expiresAt = new Date(Date.now() + ttlSec * 1000).toISOString();
        }
      }
    } catch {
      // Keep short-lived token if long-lived exchange fails
    }

    // 3) Fetch Instagram Business/Creator profile identity
    const meUrl = new URL(`https://graph.instagram.com/${meta.graphVersion}/me`);
    meUrl.searchParams.set(
      "fields",
      "user_id,username,name,profile_picture_url,followers_count"
    );
    meUrl.searchParams.set("access_token", finalToken);

    const meRes = await fetch(meUrl.toString());
    const meJson = await meRes.json().catch(() => ({}));

    const igAccountId = String(meJson.user_id || meJson.id || tokenJson.user_id || "");
    const igUsername = String(meJson.username || profile.username);
    const igName = String(meJson.name || igUsername);

    const workspace = await getInstagramWorkspace(profile.id);
    workspace.connection = {
      connected: true,
      mode: "live",
      igAccountId,
      igUsername,
      igName,
      igAvatarUrl: meJson.profile_picture_url || null,
      followersCount:
        typeof meJson.followers_count === "number" ? meJson.followers_count : undefined,
      accessTokenEnc: encryptToken(finalToken),
      tokenExpiresAt: expiresAt,
      connectedAt: new Date().toISOString(),
    };
    if (workspace.rules.length === 0) {
      workspace.rules = buildDefaultRules(profile.username);
    }

    await saveInstagramWorkspace(profile.id, workspace);

    const res = NextResponse.redirect(`${dashUrl}?connected=1`);
    res.cookies.delete("biospace_ig_oauth_state");
    return res;
  } catch (err) {
    console.error("Instagram OAuth callback error:", err);
    return NextResponse.redirect(`${dashUrl}?error=callback_exception`);
  }
}
