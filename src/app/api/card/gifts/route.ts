import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLiveExchangeMarket } from "@/lib/username-exchange";

export const dynamic = "force-dynamic";

const claimSchema = z.object({
  donationIds: z.array(z.string().min(1)).min(1).max(100),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [profile, unclaimed, market] = await Promise.all([
      prisma.profile.findUnique({
        where: { id: user.profile.id },
        select: {
          id: true,
          username: true,
          displayName: true,
          cardBalanceUzs: true,
          cardCurrencyMode: true,
        },
      }),
      prisma.profileDonation.findMany({
        where: {
          profileId: user.profile.id,
          status: "COMPLETED",
          claimedAt: null,
        },
        orderBy: { completedAt: "asc" },
        take: 25,
        select: {
          id: true,
          grossAmountUzs: true,
          netCreatorUzs: true,
          donorName: true,
          message: true,
          completedAt: true,
          createdAt: true,
        },
      }),
      getLiveExchangeMarket().catch(() => null),
    ]);

    if (!profile) {
      return NextResponse.json({ gifts: [], totalUnclaimedNetUzs: 0 });
    }

    const totalUnclaimedNetUzs = unclaimed.reduce((sum, d) => sum + d.netCreatorUzs, 0);
    const currentBalanceUzs = profile.cardBalanceUzs || 0;
    const previousBalanceUzs = Math.max(0, currentBalanceUzs - totalUnclaimedNetUzs);

    return NextResponse.json({
      gifts: unclaimed.map((g) => ({
        id: g.id,
        grossAmountUzs: g.grossAmountUzs,
        netCreatorUzs: g.netCreatorUzs,
        donorName: g.donorName,
        message: g.message,
        completedAt: (g.completedAt || g.createdAt).toISOString(),
      })),
      totalUnclaimedNetUzs,
      previousBalanceUzs,
      newBalanceUzs: currentBalanceUzs,
      cardCurrencyMode: profile.cardCurrencyMode || "UZS_USD",
      usdUzsRate: market?.usdUzsRate || 12800,
    });
  } catch (error) {
    console.error("GET /api/card/gifts error:", error);
    return NextResponse.json({ error: "Failed to load donation gifts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid donation IDs" }, { status: 400 });
    }

    const result = await prisma.profileDonation.updateMany({
      where: {
        id: { in: parsed.data.donationIds },
        profileId: user.profile.id,
        status: "COMPLETED",
        claimedAt: null,
      },
      data: {
        claimedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      claimedCount: result.count,
    });
  } catch (error) {
    console.error("POST /api/card/gifts error:", error);
    return NextResponse.json({ error: "Failed to claim donation gift" }, { status: 500 });
  }
}
