import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getOfficialPageConfig,
  saveOfficialPageConfig,
  type OfficialPageConfig,
} from "@/lib/official-page";

export const dynamic = "force-dynamic";

const officialConfigSchema = z.object({
  title: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(240),
  logoUrl: z.string().trim().max(2000).default(""),
  bgColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#c8e600"),
  textColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#0e1012"),
  showPlayfulEyes: z.boolean().default(true),
  verifiedEnabled: z.boolean().default(true),
  showShopTab: z.boolean().default(true),
  socials: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        platform: z.string().trim().min(1).max(40),
        url: z.string().trim().min(1).max(400),
      })
    )
    .max(12),
  sections: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        type: z.enum(["NEWS_CAROUSEL", "FEATURED_USERS", "MEDIA_CAROUSEL", "BUTTON_LIST"]),
        title: z.string().trim().max(100),
        isEnabled: z.boolean(),
        items: z
          .array(
            z.object({
              id: z.string().min(1).max(60),
              title: z.string().trim().min(1).max(160),
              subtitle: z.string().trim().max(240).optional(),
              url: z.string().trim().min(1).max(500),
              imageUrl: z.string().trim().max(2000).optional(),
              username: z.string().trim().max(60).optional(),
              cardTopBg: z.string().trim().max(40).optional(),
              badgeText: z.string().trim().max(30).optional(),
            })
          )
          .max(30),
      })
    )
    .max(20),
  shopItems: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        title: z.string().trim().min(1).max(140),
        priceLabel: z.string().trim().max(40),
        imageUrl: z.string().trim().max(2000).optional(),
        url: z.string().trim().min(1).max(500),
        badge: z.string().trim().max(30).optional(),
      })
    )
    .max(30),
  footerCtaText: z.string().trim().max(120).default("Join BioSpace on biospace.site"),
  footerCtaUrl: z.string().trim().max(300).default("/sign-up"),
});

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const lookupUsername = request.nextUrl.searchParams
      .get("lookupUsername")
      ?.trim()
      .toLowerCase()
      .replace(/^@/, "");

    if (lookupUsername) {
      const profile = await prisma.profile.findUnique({
        where: { username: lookupUsername },
        select: {
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          verified: true,
          biospaceVerified: true,
        },
      });

      if (!profile) {
        return NextResponse.json(
          { error: `@${lookupUsername} profili topilmadi` },
          { status: 404 }
        );
      }

      return NextResponse.json({ profile });
    }

    const config = await getOfficialPageConfig();
    return NextResponse.json({ config });
  } catch (error) {
    console.error("GET /api/admin/official-page error:", error);
    return NextResponse.json({ error: "Failed to load official page config" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = officialConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid configuration" },
        { status: 400 }
      );
    }

    const saved = await saveOfficialPageConfig(parsed.data as OfficialPageConfig);

    await prisma.adminAuditLog
      .create({
        data: {
          adminId: admin.id,
          adminEmail: admin.email,
          action: "OFFICIAL_BIOSPACE_PAGE_UPDATED",
          targetResource: "OFFICIAL_PAGE",
          targetId: "biospace",
          details: JSON.stringify({
            sectionsCount: saved.sections.length,
            shopItemsCount: saved.shopItems.length,
            bgColor: saved.bgColor,
          }),
        },
      })
      .catch(() => {});

    return NextResponse.json({ success: true, config: saved });
  } catch (error) {
    console.error("PUT /api/admin/official-page error:", error);
    return NextResponse.json({ error: "Failed to save official page config" }, { status: 500 });
  }
}
