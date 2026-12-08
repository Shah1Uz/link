import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { formatUrlForHref, isValidSecureUrl } from "@/lib/utils";

const patchSocialSchema = z.object({
  platform: z.string().trim().min(1).max(40).optional(),
  url: z.string().trim().min(1).max(500).optional(),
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

    const existing = await prisma.socialAccount.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Social icon not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = patchSocialSchema.parse(body);

    const data: Record<string, any> = {};
    if (parsed.platform) data.platform = parsed.platform.toLowerCase();
    if (parsed.isEnabled !== undefined) data.isEnabled = parsed.isEnabled;
    if (parsed.url) {
      const formatted = formatUrlForHref(parsed.url, parsed.platform || existing.platform);
      if (!isValidSecureUrl(formatted)) {
        return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
      }
      data.profileUrl = formatted;
      data.username = parsed.url.replace(/^https?:\/\//i, "").slice(0, 60);
    }

    const updated = await prisma.socialAccount.update({
      where: { id },
      data,
    });

    return NextResponse.json({ socialAccount: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update social icon" },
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

    await prisma.socialAccount.deleteMany({
      where: { id, profileId: profile.id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to delete social icon" },
      { status: 400 }
    );
  }
}
