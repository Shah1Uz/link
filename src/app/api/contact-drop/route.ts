import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  contactDropEnabled: z.boolean().optional(),
  contactDropPhone: z.string().trim().max(40).nullable().optional(),
  contactDropEmail: z
    .string()
    .trim()
    .max(120)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address")
    .nullable()
    .optional(),
  contactDropRole: z.string().trim().max(80).nullable().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [profile, exchanges] = await Promise.all([
      prisma.profile.findUnique({
        where: { id: user.profile.id },
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          category: true,
          contactDropEnabled: true,
          contactDropPhone: true,
          contactDropEmail: true,
          contactDropRole: true,
        },
      }),
      prisma.contactExchange.findMany({
        where: { recipientProfileId: user.profile.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile,
      exchanges: exchanges.map((ex) => ({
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
        isRead: ex.isRead,
        createdAt: ex.createdAt.toISOString(),
      })),
      unreadCount: exchanges.filter((ex) => !ex.isRead).length,
    });
  } catch (error) {
    console.error("GET /api/contact-drop error:", error);
    return NextResponse.json({ error: "Failed to load Contact Drop" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings" },
        { status: 400 }
      );
    }

    const updated = await prisma.profile.update({
      where: { id: user.profile.id },
      data: {
        ...(typeof parsed.data.contactDropEnabled === "boolean"
          ? { contactDropEnabled: parsed.data.contactDropEnabled }
          : {}),
        ...(parsed.data.contactDropPhone !== undefined
          ? { contactDropPhone: parsed.data.contactDropPhone || null }
          : {}),
        ...(parsed.data.contactDropEmail !== undefined
          ? { contactDropEmail: parsed.data.contactDropEmail || null }
          : {}),
        ...(parsed.data.contactDropRole !== undefined
          ? { contactDropRole: parsed.data.contactDropRole || null }
          : {}),
      },
      select: {
        contactDropEnabled: true,
        contactDropPhone: true,
        contactDropEmail: true,
        contactDropRole: true,
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    console.error("PUT /api/contact-drop error:", error);
    return NextResponse.json({ error: "Failed to save Contact Drop settings" }, { status: 500 });
  }
}
