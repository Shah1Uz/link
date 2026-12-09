import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ loggedIn: false, profile: null });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.profile.id },
      select: {
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        contactDropPhone: true,
        contactDropEmail: true,
        socialAccounts: {
          where: { isEnabled: true },
          select: { platform: true, username: true },
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ loggedIn: false, profile: null });
    }

    return NextResponse.json({
      loggedIn: true,
      profile: {
        username: profile.username,
        displayName: profile.displayName || profile.username,
        avatarUrl: profile.avatarUrl,
        bio: profile.bio,
        phone: profile.contactDropPhone,
        email: profile.contactDropEmail || user.email,
        telegram:
          profile.socialAccounts.find((s) => s.platform.toLowerCase() === "telegram")?.username ||
          null,
        instagram:
          profile.socialAccounts.find((s) => s.platform.toLowerCase() === "instagram")?.username ||
          null,
      },
    });
  } catch {
    return NextResponse.json({ loggedIn: false, profile: null });
  }
}
