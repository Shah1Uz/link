import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { isValidSecureUrl } from "@/lib/utils";
import { normalizeTargetUrl } from "@/lib/short-links";

const patchSchema = z.object({
  title: z.string().trim().max(100).nullable().optional(),
  targetUrl: z.string().trim().min(1).max(1500).optional(),
  utmSource: z.string().trim().max(60).nullable().optional(),
  utmMedium: z.string().trim().max(60).nullable().optional(),
  utmCampaign: z.string().trim().max(80).nullable().optional(),
  isEnabled: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const existing = await prisma.shortLink.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Short link not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = patchSchema.parse(body);

    const data: Record<string, any> = {};
    if (parsed.title !== undefined) data.title = parsed.title || null;
    if (parsed.isEnabled !== undefined) data.isEnabled = parsed.isEnabled;
    if (parsed.utmSource !== undefined) data.utmSource = parsed.utmSource || null;
    if (parsed.utmMedium !== undefined) data.utmMedium = parsed.utmMedium || null;
    if (parsed.utmCampaign !== undefined) data.utmCampaign = parsed.utmCampaign || null;
    if (parsed.targetUrl !== undefined) {
      const normalized = normalizeTargetUrl(parsed.targetUrl);
      if (!isValidSecureUrl(normalized)) {
        return NextResponse.json({ error: "Invalid destination URL" }, { status: 400 });
      }
      data.targetUrl = normalized;
    }

    const updated = await prisma.shortLink.update({
      where: { id },
      data,
    });

    return NextResponse.json({ shortLink: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update short link" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    await prisma.shortLink.deleteMany({
      where: { id, profileId: profile.id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to delete short link" },
      { status: 400 }
    );
  }
}
