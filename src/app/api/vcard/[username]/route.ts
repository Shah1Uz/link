import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildVCardString, sanitizeVCardFilename } from "@/lib/vcard";

export const dynamic = "force-dynamic";

function resolveOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "https://biospace.site").replace(/\/+$/, "");
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await context.params;
    const cleanUsername = decodeURIComponent(username || "").trim().toLowerCase();
    if (!cleanUsername) {
      return NextResponse.json({ error: "Username required" }, { status: 400 });
    }

    const profile = await prisma.profile.findUnique({
      where: { username: cleanUsername },
      select: {
        username: true,
        displayName: true,
        bio: true,
        category: true,
        isPublished: true,
        contactDropEnabled: true,
        contactDropPhone: true,
        contactDropEmail: true,
        contactDropRole: true,
        socialAccounts: {
          where: { isEnabled: true },
          orderBy: { position: "asc" },
          select: { platform: true, username: true, profileUrl: true },
        },
        user: { select: { isBanned: true, isSuspended: true } },
      },
    });

    if (!profile || !profile.isPublished || profile.user.isBanned || profile.user.isSuspended) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const origin = resolveOrigin(request);
    const bioUrl = `${origin}/${encodeURIComponent(profile.username)}`;

    const vcard = buildVCardString({
      fullName: profile.displayName || profile.username,
      username: profile.username,
      role: profile.contactDropRole || profile.category,
      bio: profile.bio,
      phone: profile.contactDropPhone,
      email: profile.contactDropEmail,
      bioUrl,
      socials: profile.socialAccounts.map((s) => ({
        platform: s.platform,
        handle: s.username,
        url: s.profileUrl,
      })),
    });

    const filename = sanitizeVCardFilename(profile.username);

    return new NextResponse(vcard, {
      status: 200,
      headers: {
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/vcard/[username] error:", error);
    return NextResponse.json({ error: "Failed to build contact card" }, { status: 500 });
  }
}
