import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const exchangeSchema = z.object({
  recipientUsername: z.string().trim().toLowerCase().min(2).max(60),
  sessionToken: z.string().trim().max(100).optional().nullable(),
  useMyBioSpace: z.boolean().optional().default(false),
  senderName: z.string().trim().max(80).optional().nullable(),
  senderPhone: z.string().trim().max(40).optional().nullable(),
  senderEmail: z.string().trim().max(120).optional().nullable(),
  senderTelegram: z.string().trim().max(60).optional().nullable(),
  senderInstagram: z.string().trim().max(60).optional().nullable(),
  senderBioUrl: z.string().trim().max(240).optional().nullable(),
  note: z.string().trim().max(240).optional().nullable(),
});

function resolveOrigin(req: NextRequest): string {
  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "https://biospace.site").replace(/\/+$/, "");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = exchangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Noto'g'ri ma'lumot" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const origin = resolveOrigin(request);

    const recipient = await prisma.profile.findUnique({
      where: { username: data.recipientUsername },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        contactDropEnabled: true,
        contactDropPhone: true,
        contactDropEmail: true,
        socialAccounts: {
          where: { isEnabled: true },
          select: { platform: true, username: true },
        },
      },
    });

    if (!recipient) {
      return NextResponse.json({ error: "Profil topilmadi" }, { status: 404 });
    }

    // Optional live session match
    let matchedSessionId: string | null = null;
    if (data.sessionToken) {
      const session = await prisma.contactDropSession.findFirst({
        where: {
          token: data.sessionToken,
          profileId: recipient.id,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      });
      if (session) matchedSessionId = session.id;
    }

    // Check if sender is logged into BioSpace
    const authUser = await getAuthenticatedUser().catch(() => null);
    let senderProfile: {
      id: string;
      username: string;
      displayName: string | null;
      avatarUrl: string | null;
      bio: string | null;
      contactDropPhone: string | null;
      contactDropEmail: string | null;
      socialAccounts: Array<{ platform: string; username: string }>;
    } | null = null;

    if (authUser?.profile?.id) {
      senderProfile = await prisma.profile.findUnique({
        where: { id: authUser.profile.id },
        select: {
          id: true,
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
    }

    const useProfile = Boolean(data.useMyBioSpace && senderProfile);

    const senderTelegram =
      data.senderTelegram?.trim() ||
      (useProfile
        ? senderProfile?.socialAccounts.find((s) => s.platform.toLowerCase() === "telegram")
            ?.username || null
        : null);

    const senderInstagram =
      data.senderInstagram?.trim() ||
      (useProfile
        ? senderProfile?.socialAccounts.find((s) => s.platform.toLowerCase() === "instagram")
            ?.username || null
        : null);

    const resolvedName =
      (useProfile ? senderProfile?.displayName || senderProfile?.username : null) ||
      data.senderName?.trim() ||
      "";

    if (resolvedName.length < 1) {
      return NextResponse.json(
        { error: "Ismingizni kiriting" },
        { status: 400 }
      );
    }

    const resolvedBioUrl =
      (useProfile && senderProfile
        ? `${origin}/${encodeURIComponent(senderProfile.username)}`
        : null) ||
      data.senderBioUrl?.trim() ||
      null;

    const exchange = await prisma.contactExchange.create({
      data: {
        recipientProfileId: recipient.id,
        sessionId: matchedSessionId,
        senderProfileId: useProfile ? senderProfile?.id || null : null,
        senderUsername: useProfile ? senderProfile?.username || null : null,
        senderName: resolvedName,
        senderAvatarUrl: useProfile ? senderProfile?.avatarUrl || null : null,
        senderBio: useProfile ? senderProfile?.bio || null : null,
        senderPhone:
          data.senderPhone?.trim() ||
          (useProfile ? senderProfile?.contactDropPhone || null : null),
        senderEmail:
          data.senderEmail?.trim() ||
          (useProfile ? senderProfile?.contactDropEmail || authUser?.email || null : null),
        senderTelegram,
        senderInstagram,
        senderBioUrl: resolvedBioUrl,
        note: data.note?.trim() || null,
      },
    });

    // True 2-way mutual save: if sender also has a BioSpace profile (different from recipient), save recipient into sender's Contacts inbox too!
    if (senderProfile && senderProfile.id !== recipient.id) {
      const recipTg =
        recipient.socialAccounts.find((s) => s.platform.toLowerCase() === "telegram")?.username ||
        null;
      const recipIg =
        recipient.socialAccounts.find((s) => s.platform.toLowerCase() === "instagram")?.username ||
        null;

      await prisma.contactExchange
        .create({
          data: {
            recipientProfileId: senderProfile.id,
            senderProfileId: recipient.id,
            senderUsername: recipient.username,
            senderName: recipient.displayName || recipient.username,
            senderAvatarUrl: recipient.avatarUrl,
            senderBio: recipient.bio,
            senderPhone: recipient.contactDropPhone,
            senderEmail: recipient.contactDropEmail,
            senderTelegram: recipTg,
            senderInstagram: recipIg,
            senderBioUrl: `${origin}/${encodeURIComponent(recipient.username)}`,
            note: "Contact Drop orqali almashildi",
            isRead: true,
          },
        })
        .catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        exchangeId: exchange.id,
        mutualSaved: Boolean(senderProfile && senderProfile.id !== recipient.id),
        recipientVCardUrl: `/api/vcard/${encodeURIComponent(recipient.username)}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/contact-drop/exchange error:", error);
    return NextResponse.json({ error: "Kontakt almashib bo'lmadi" }, { status: 500 });
  }
}
