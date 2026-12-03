import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { buildClickCheckoutUrl, getClickConfig } from "@/lib/click";
import {
  assertCanAcquireExtraSlot,
  finalizeExpiredAuctions,
  placeUserAuctionBid,
} from "@/lib/username-handles";

const auctionActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("BID"),
    amountUzs: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("CANCEL"),
  }),
  z.object({
    action: z.literal("BUY_NOW"),
    paymentMethod: z.enum(["CLICK", "ORDER_REQUEST"]).default("CLICK"),
    buyerNote: z.string().max(240).optional().nullable(),
    returnTo: z.enum(["/auction", "/dashboard/usernames"]).optional(),
  }),
  z.object({
    action: z.literal("PAY_WIN"),
    paymentMethod: z.enum(["CLICK", "ORDER_REQUEST"]).default("CLICK"),
    buyerNote: z.string().max(240).optional().nullable(),
    returnTo: z.enum(["/auction", "/dashboard/usernames"]).optional(),
  }),
]);

function resolveRequestOrigin(req: NextRequest): string {
  const originHeader = req.headers.get("origin");
  if (originHeader) return originHeader.replace(/\/+$/, "");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  }

  return (process.env.NEXT_PUBLIC_APP_URL || "https://biospace.site").replace(/\/+$/, "");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Iltimos, avval tizimga kiring" }, { status: 401 });
    }

    const { id: auctionId } = await context.params;
    const body = await request.json();
    const parsed = auctionActionSchema.parse(body);

    await finalizeExpiredAuctions();

    if (parsed.action === "BID") {
      const updated = await placeUserAuctionBid(user.id, auctionId, parsed.amountUzs);
      return NextResponse.json({
        success: true,
        auction: updated,
        message: `"@${updated.username}" uchun ${updated.currentBidUzs.toLocaleString("ru-RU")} so'm stavka qabul qilindi!`,
      });
    }

    const auction = await prisma.usernameAuction.findUnique({
      where: { id: auctionId },
      include: { _count: { select: { bids: true } } },
    });

    if (!auction) {
      return NextResponse.json({ error: "Auksion topilmadi" }, { status: 404 });
    }

    if (parsed.action === "CANCEL") {
      if (auction.sellerId !== user.id) {
        return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
      }
      if (auction.status !== "ACTIVE") {
        return NextResponse.json({ error: "Faqat faol auksionni bekor qilish mumkin" }, { status: 400 });
      }
      if (auction._count.bids > 0) {
        return NextResponse.json(
          { error: "Stavka tushgan auksionni bekor qilib bo'lmaydi" },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.usernameAuction.update({
          where: { id: auction.id },
          data: { status: "CANCELLED", settledAt: new Date() },
        });
        if (auction.handleId) {
          await tx.userHandle.updateMany({
            where: { id: auction.handleId, userId: user.id },
            data: { isAttached: true },
          });
        }
      });

      return NextResponse.json({
        success: true,
        message: `"@${auction.username}" auksioni bekor qilindi va profilingizga qayta ulandi`,
      });
    }

    // BUY_NOW or PAY_WIN checkout
    if (auction.sellerId === user.id) {
      return NextResponse.json(
        { error: "O'zingizning username'ingizni sotib ola olmaysiz" },
        { status: 400 }
      );
    }

    await assertCanAcquireExtraSlot(user.id);

    let payableUzs = 0;
    if (parsed.action === "BUY_NOW") {
      if (auction.status !== "ACTIVE" || auction.endsAt <= new Date()) {
        return NextResponse.json({ error: "Auksion allaqachon yakunlangan" }, { status: 400 });
      }
      if (!auction.buyNowPriceUzs || auction.buyNowPriceUzs <= 0) {
        return NextResponse.json(
          { error: "Ushbu auksionda tezkor sotib olish narxi belgilanmagan" },
          { status: 400 }
        );
      }
      payableUzs = Math.max(auction.buyNowPriceUzs, auction.currentBidUzs);
    } else {
      if (auction.status !== "AWAITING_PAYMENT") {
        return NextResponse.json({ error: "Auksion to'lov bosqichida emas" }, { status: 400 });
      }
      if (auction.winnerId !== user.id) {
        return NextResponse.json(
          { error: "Faqat auksion g'olibi to'lov qila oladi" },
          { status: 403 }
        );
      }
      payableUzs = auction.currentBidUzs > 0 ? auction.currentBidUzs : auction.startPriceUzs;
    }

    if (parsed.paymentMethod === "CLICK") {
      const cfg = getClickConfig();
      if (!cfg.configured) {
        return NextResponse.json(
          { error: "Click Merchant sozlanmagan — karta/admin buyurtma orqali yuboring" },
          { status: 400 }
        );
      }

      const suffix = Math.floor(1000 + Math.random() * 9000);
      const merchantTransId = `AUC_${Date.now()}_${suffix}`;

      await prisma.clickTransaction.create({
        data: {
          userId: user.id,
          merchantTransId,
          purpose: "USERNAME_AUCTION",
          billingCycle: "monthly",
          amount: payableUzs,
          currency: "UZS",
          status: "PENDING",
          metadata: JSON.stringify({
            kind: "USERNAME_AUCTION",
            auctionId: auction.id,
            username: auction.username,
            action: parsed.action,
          }),
        },
      });

      const origin = resolveRequestOrigin(request);
      const returnPath = parsed.returnTo === "/auction" ? "/auction" : "/dashboard/usernames";
      const returnUrl = `${origin}${returnPath}?click_tx=${encodeURIComponent(merchantTransId)}`;
      const checkoutUrl = buildClickCheckoutUrl({
        merchantTransId,
        amountUzs: payableUzs,
        returnUrl,
      });

      return NextResponse.json({
        success: true,
        mode: "CLICK",
        merchantTransId,
        amountUzs: payableUzs,
        checkoutUrl,
      });
    }

    // Fallback: ORDER_REQUEST approved by Admin
    const cleanNote =
      typeof parsed.buyerNote === "string" && parsed.buyerNote.trim()
        ? parsed.buyerNote.trim().slice(0, 220)
        : "";
    const orderNumber = `AUC-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const amountUsd = Math.max(1, Number((payableUzs / 12800).toFixed(2)));

    const order = await prisma.premiumUsernameOrder.create({
      data: {
        orderNumber,
        username: auction.username,
        userId: user.id,
        amount: amountUsd,
        currency: "UZS",
        paymentMethod: "ORDER_REQUEST",
        status: "PENDING",
        buyerNote: `AUCTION:${auction.id}${cleanNote ? ` · ${cleanNote}` : ""} (${payableUzs.toLocaleString("ru-RU")} so'm)`,
      },
    });

    return NextResponse.json({
      success: true,
      mode: "ORDER_REQUEST",
      order,
      message: `Auksion buyurtmasi (#${order.orderNumber}) yuborildi! Admin tasdiqlashi bilan @${auction.username} sizning hisobingizga o'tadi.`,
    });
  } catch (error: any) {
    const zodMsg = error?.issues?.[0]?.message || error?.errors?.[0]?.message;
    return NextResponse.json(
      { error: zodMsg || error?.message || "Auksion amalida xatolik" },
      { status: 400 }
    );
  }
}
