import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function generateShortCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function POST() {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
    const token = crypto.randomBytes(16).toString("hex");
    let shortCode = generateShortCode();

    // Ensure unique active 4-digit shortCode
    for (let i = 0; i < 6; i++) {
      const collision = await prisma.contactDropSession.findFirst({
        where: { shortCode, expiresAt: { gt: now } },
        select: { id: true },
      });
      if (!collision) break;
      shortCode = generateShortCode();
    }

    const session = await prisma.contactDropSession.create({
      data: {
        profileId: user.profile.id,
        token,
        shortCode,
        expiresAt,
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      token: session.token,
      shortCode: session.shortCode,
      expiresAt: session.expiresAt.toISOString(),
      username: user.profile.username,
    });
  } catch (error) {
    console.error("POST /api/contact-drop/session error:", error);
    return NextResponse.json({ error: "Failed to start Contact Drop session" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code")?.trim();
    const token = request.nextUrl.searchParams.get("token")?.trim();
    const pollToken = request.nextUrl.searchParams.get("pollToken")?.trim();
    const now = new Date();

    // Creator polling their active Contact Drop session for newly received exchanges
    if (pollToken) {
      const user = await getAuthenticatedUser();
      if (!user || !user.profile) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const session = await prisma.contactDropSession.findFirst({
        where: {
          token: pollToken,
          profileId: user.profile.id,
        },
        include: {
          exchanges: {
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      });

      if (!session) {
        return NextResponse.json({ error: "Session not found" }, { status: 404 });
      }

      return NextResponse.json({
        active: session.expiresAt > now,
        expiresAt: session.expiresAt.toISOString(),
        shortCode: session.shortCode,
        exchanges: session.exchanges.map((ex) => ({
          id: ex.id,
          senderUsername: ex.senderUsername,
          senderName: ex.senderName,
          senderAvatarUrl: ex.senderAvatarUrl,
          senderBio: ex.senderBio,
          senderPhone: ex.senderPhone,
          senderEmail: ex.senderEmail,
          senderTelegram: ex.senderTelegram,
          senderInstagram: ex.senderInstagram,
          senderBioUrl: ex.senderBioUrl,
          note: ex.note,
          createdAt: ex.createdAt.toISOString(),
        })),
      });
    }

    // Public lookup by 4-digit nearby Drop Code or QR session token
    if (!code && !token) {
      return NextResponse.json({ error: "Code or token is required" }, { status: 400 });
    }

    const session = await prisma.contactDropSession.findFirst({
      where: {
        ...(code ? { shortCode: code } : {}),
        ...(token ? { token } : {}),
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
      include: {
        profile: {
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
            contactDropPhone: true,
            contactDropEmail: true,
            contactDropRole: true,
          },
        },
      },
    });

    if (!session || !session.profile) {
      return NextResponse.json(
        { error: "Drop kodi topilmadi yoki muddati tugagan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      token: session.token,
      shortCode: session.shortCode,
      profile: session.profile,
    });
  } catch (error) {
    console.error("GET /api/contact-drop/session error:", error);
    return NextResponse.json({ error: "Session lookup failed" }, { status: 500 });
  }
}
