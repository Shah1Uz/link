import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const sendMessageSchema = z.object({
  profileId: z.string().min(1),
  senderName: z.string().trim().max(80).optional(),
  senderContact: z.string().trim().max(120).optional(),
  content: z.string().trim().min(1, "Please write a message").max(1000),
  source: z.enum(["profile", "short_link"]).optional(),
  referrer: z.string().max(300).optional(),
});

function detectDevice(ua: string): "mobile" | "tablet" | "desktop" {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(lower)) return "tablet";
  if (/mobi|android|iphone|ipod/.test(lower)) return "mobile";
  return "desktop";
}

function cleanReferrerHost(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.hostname.replace(/^www\./, "").slice(0, 80);
  } catch {
    return raw.trim().slice(0, 80) || null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = sendMessageSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { id: parsed.profileId },
      select: { id: true, isPublished: true, messageMeEnabled: true },
    });

    if (!profile || !profile.isPublished || !profile.messageMeEnabled) {
      return NextResponse.json(
        { error: "Messaging is currently disabled for this profile" },
        { status: 404 }
      );
    }

    const country =
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      request.headers.get("x-country-code") ||
      null;
    const device = detectDevice(request.headers.get("user-agent") || "");
    const referrer = cleanReferrerHost(
      parsed.referrer || request.headers.get("referer")
    );
    const source = parsed.source === "short_link" ? "short_link" : "profile";

    const [createdMessage] = await prisma.$transaction([
      prisma.profileMessage.create({
        data: {
          profileId: profile.id,
          senderName: parsed.senderName || null,
          senderContact: parsed.senderContact || null,
          content: parsed.content,
          country: country ? country.toUpperCase().slice(0, 8) : null,
          device,
          referrer,
        },
        select: { id: true, createdAt: true },
      }),
      prisma.messageMeClick.create({
        data: {
          profileId: profile.id,
          source,
          country: country ? country.toUpperCase().slice(0, 8) : null,
          device,
          referrer,
        },
      }),
      prisma.profile.update({
        where: { id: profile.id },
        data: {
          messageMeClicksCount: { increment: 1 },
          ...(source === "short_link"
            ? { messageMeShortClicksCount: { increment: 1 } }
            : {}),
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      id: createdMessage.id,
      message: "Message sent!",
    });
  } catch (error: any) {
    console.error("MessageMe send error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to send message" },
      { status: 400 }
    );
  }
}
