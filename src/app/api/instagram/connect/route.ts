import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getMetaConfig } from "@/lib/instagram-autodm";
import { getSiteBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.redirect(new URL("/sign-in", getSiteBaseUrl()));
    }

    const meta = await getMetaConfig();
    const baseUrl = getSiteBaseUrl().replace(/\/$/, "");

    if (!meta.appId || !meta.appSecret) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/instagram?error=meta_not_configured`
      );
    }

    const state = crypto.randomBytes(20).toString("hex");
    const redirectUri = `${baseUrl}/api/instagram/callback`;
    const scopes = [
      "instagram_business_basic",
      "instagram_business_manage_messages",
      "instagram_business_manage_comments",
    ].join(",");

    const authUrl = new URL("https://www.instagram.com/oauth/authorize");
    authUrl.searchParams.set("enable_fb_login", "0");
    authUrl.searchParams.set("force_authentication", "1");
    authUrl.searchParams.set("client_id", meta.appId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", scopes);
    authUrl.searchParams.set("state", state);

    const res = NextResponse.redirect(authUrl.toString());
    res.cookies.set("biospace_ig_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/",
    });
    return res;
  } catch (err) {
    console.error("Instagram OAuth connect error:", err);
    return NextResponse.redirect(
      `${getSiteBaseUrl().replace(/\/$/, "")}/dashboard/instagram?error=oauth_start_failed`
    );
  }
}
