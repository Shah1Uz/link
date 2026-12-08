import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const clickSchema = z.object({
  profileId: z.string().min(1),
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
    const parsed = clickSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { id: parsed.profileId },
      select: { id: true, messageMeEnabled: true },
    });

    if (!profile || !profile.messageMeEnabled) {
      return NextResponse.json({ ok: false }, { status: 404 });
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

    await prisma.$transaction([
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

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
