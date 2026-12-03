import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  ALLOWED_AUCTION_HOURS,
  createUserHandleAuction,
  finalizeExpiredAuctions,
  MAX_AUCTION_PRICE_UZS,
  MIN_AUCTION_START_UZS,
} from "@/lib/username-handles";

const createAuctionSchema = z.object({
  handleId: z.string().min(1),
  startPriceUzs: z.coerce
    .number()
    .int()
    .min(MIN_AUCTION_START_UZS, `Minimal boshlang'ich narx ${MIN_AUCTION_START_UZS.toLocaleString("ru-RU")} so'm`)
    .max(MAX_AUCTION_PRICE_UZS),
  buyNowPriceUzs: z
    .union([z.null(), z.literal(""), z.coerce.number().int().min(MIN_AUCTION_START_UZS).max(MAX_AUCTION_PRICE_UZS)])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : v)),
  durationHours: z.coerce
    .number()
    .int()
    .refine((v) => ALLOWED_AUCTION_HOURS.includes(v as any), {
      message: "Muddat 24, 72 yoki 168 soat bo'lishi kerak",
    }),
  sellerNote: z.string().max(240).optional().nullable(),
});

export async function GET(request: NextRequest) {
  try {
    await finalizeExpiredAuctions();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const user = await getAuthenticatedUser().catch(() => null);

    const [activeAuctions, myAuctions] = await Promise.all([
      prisma.usernameAuction.findMany({
        where: {
          status: "ACTIVE",
          ...(q ? { username: { contains: q, mode: "insensitive" } } : {}),
        },
        orderBy: [{ endsAt: "asc" }, { currentBidUzs: "desc" }],
        take: 60,
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              profile: { select: { username: true, displayName: true, verified: true } },
            },
          },
          handle: { select: { tier: true, source: true } },
          _count: { select: { bids: true } },
          bids: {
            orderBy: { createdAt: "desc" },
            take: 3,
            select: {
              id: true,
              amountUzs: true,
              createdAt: true,
              bidderId: true,
              bidder: {
                select: {
                  profile: { select: { username: true } },
                },
              },
            },
          },
        },
      }),
      user
        ? prisma.usernameAuction.findMany({
            where: {
              OR: [
                { sellerId: user.id },
                { winnerId: user.id },
                { bids: { some: { bidderId: user.id } } },
              ],
            },
            orderBy: { updatedAt: "desc" },
            take: 30,
            include: {
              handle: { select: { tier: true, source: true } },
              _count: { select: { bids: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      auctions: activeAuctions,
      myAuctions,
    });
  } catch (error) {
    console.error("Load username auctions error:", error);
    return NextResponse.json({ error: "Auksionlarni yuklashda xatolik" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Tizimga kiring" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createAuctionSchema.parse(body);

    const auction = await createUserHandleAuction(user.id, parsed);
    return NextResponse.json(
      {
        success: true,
        auction,
        message: `"@${auction.username}" P2P auksionga qo'yildi!`,
      },
      { status: 201 }
    );
  } catch (error: any) {
    const zodMsg = error?.issues?.[0]?.message || error?.errors?.[0]?.message;
    return NextResponse.json(
      { error: zodMsg || error?.message || "Auksion yaratishda xatolik" },
      { status: 400 }
    );
  }
}
