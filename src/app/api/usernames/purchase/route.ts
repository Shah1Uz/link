import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, ensureUserProfile } from "@/lib/auth";
import {
  checkUsernameMarketplaceStatus,
  fulfillPremiumUsernameOrder,
  usdToUzs,
} from "@/lib/premium-usernames";
import { getStripeClient, isStripeConfigured } from "@/lib/store/payment";
import { buildClickCheckoutUrl, getClickConfig } from "@/lib/click";
import {
  assertCanAcquireExtraSlot,
  swapPrimaryWithExtraHandle,
} from "@/lib/username-handles";
import { recordPriceSnapshotTick } from "@/lib/username-exchange";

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

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clickTxParam = request.nextUrl.searchParams.get("click_tx")?.trim();
    if (clickTxParam) {
      const tx = await prisma.clickTransaction.findFirst({
        where: { merchantTransId: clickTxParam, userId: user.id },
        select: {
          merchantTransId: true,
          purpose: true,
          amount: true,
          status: true,
          metadata: true,
        },
      });
      return NextResponse.json({
        clickTransaction: tx,
        paid: tx?.status === "PAID",
      });
    }

    const sessionId = request.nextUrl.searchParams.get("session_id");
    if (!sessionId) {
      return NextResponse.json({ error: "session_id or click_tx is required" }, { status: 400 });
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json({ error: "Stripe is not configured" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
      return NextResponse.json({ paid: false, status: session.payment_status });
    }

    const orderId = session.metadata?.orderId || session.client_reference_id;
    if (!orderId || session.metadata?.userId !== user.id) {
      return NextResponse.json({ error: "Order does not belong to current user" }, { status: 403 });
    }

    const fulfilled = await fulfillPremiumUsernameOrder(orderId, {
      stripeSessionId: session.id,
      paymentReference: (session.payment_intent as string) || session.id,
    });

    return NextResponse.json({
      paid: true,
      fulfilled: true,
      username: fulfilled.order.username,
      order: fulfilled.order,
    });
  } catch (error: any) {
    console.error("Verify username checkout session error:", error);
    return NextResponse.json({ error: error.message || "Verification failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Iltimos, avval tizimga kiring" }, { status: 401 });
    }

    const body = await request.json();
    const cleanUsername = (body.username || "").trim().toLowerCase();
    const action = body.action || "PURCHASE"; // "PURCHASE" | "ACTIVATE"
    const requestedMethod =
      body.paymentMethod === "STRIPE"
        ? "STRIPE"
        : body.paymentMethod === "CLICK"
          ? "CLICK"
          : "ORDER_REQUEST";
    const buyerNote =
      typeof body.buyerNote === "string" ? body.buyerNote.trim().slice(0, 300) : null;
    const returnPath = body.returnTo === "/auction" ? "/auction" : "/dashboard/usernames";

    if (!cleanUsername) {
      return NextResponse.json({ error: "Username kiritilmagan" }, { status: 400 });
    }

    const status = await checkUsernameMarketplaceStatus(cleanUsername, user.id);

    if (!status.available) {
      return NextResponse.json({ error: status.message || "Bu username mavjud emas" }, { status: 400 });
    }

    // 1. Activate an already-owned handle onto the user's primary Profile (preserving extra handles via Swap!)
    if (action === "ACTIVATE" || status.ownedByUser) {
      if (!status.ownedByUser && status.isPremium) {
        return NextResponse.json({ error: "Bu noyob username sizga tegishli emas" }, { status: 403 });
      }

      await ensureUserProfile(user);

      // Check if it lives in UserHandle -> swap cleanly so previous primary becomes a collectible alias!
      const ownedExtraHandle = await prisma.userHandle.findFirst({
        where: { userId: user.id, username: cleanUsername },
      });
      if (ownedExtraHandle) {
        const swapped = await swapPrimaryWithExtraHandle(user.id, ownedExtraHandle.id);
        return NextResponse.json({
          success: true,
          activated: true,
          swapped: true,
          username: swapped.primaryUsername,
          message: `"@${cleanUsername}" asosiy profilingizga o'tkazildi (oldingi "@${swapped.demotedAlias}" qo'shimcha slotda saqlandi)!`,
        });
      }

      const updatedProfile = await prisma.profile.update({
        where: { userId: user.id },
        data: {
          username: cleanUsername,
          primaryHandleSource: status.isPremium ? "PURCHASED" : "FREE",
        },
      });

      return NextResponse.json({
        success: true,
        activated: true,
        username: updatedProfile.username,
        message: `"@${cleanUsername}" asosiy profilingizga muvaffaqiyatli biriktirildi!`,
      });
    }

    // Standard free primary replacement
    if (!status.isPremium) {
      await ensureUserProfile(user);
      const updatedProfile = await prisma.profile.update({
        where: { userId: user.id },
        data: { username: cleanUsername, primaryHandleSource: "FREE" },
      });

      return NextResponse.json({
        success: true,
        activated: true,
        isFree: true,
        username: updatedProfile.username,
        message: `"@${cleanUsername}" bepul edi va asosiy profilingizga ulandi!`,
      });
    }

    // Enforce max 3 extra handles cap BEFORE creating paid order!
    const userProfile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (userProfile) {
      await assertCanAcquireExtraSlot(user.id);
    }

    // 2. Paid Rare Username Purchase / Order flow (preserve base anchor if listing created from AUTO)
    const baseUsd = status.basePrice ?? status.price;
    const baseUzs = status.basePriceUzs ?? usdToUzs(baseUsd);
    const listing = await prisma.premiumUsername.upsert({
      where: { username: cleanUsername },
      update: {},
      create: {
        username: cleanUsername,
        price: baseUsd,
        priceUzs: baseUzs,
        tier: (status.tier as string) || "RARE",
        category: (status.category as string) || "BRAND",
        status: "AVAILABLE",
      },
    });

    if (listing.status !== "AVAILABLE") {
      return NextResponse.json({ error: "Bu username allaqachon band qilingan" }, { status: 400 });
    }

    // Lock authoritative hybrid exchange quote for 10 minutes across checkout gateways
    const lockedUsdAmount = status.price;
    const lockedUzsAmount = status.priceUzs || usdToUzs(status.price);
    const lockExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    void recordPriceSnapshotTick({
      username: cleanUsername,
      priceUsd: lockedUsdAmount,
      priceUzs: lockedUzsAmount,
    });

    if (requestedMethod === "CLICK") {
      const clickCfg = getClickConfig();
      if (!clickCfg.configured) {
        return NextResponse.json(
          { error: "Click Merchant sozlanmagan — karta/admin buyurtma orqali davom eting" },
          { status: 400 }
        );
      }

      const amountUzs = lockedUzsAmount;
      const orderNumber = `USR-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

      const order = await prisma.premiumUsernameOrder.create({
        data: {
          orderNumber,
          username: cleanUsername,
          premiumUsernameId: listing.id,
          userId: user.id,
          amount: lockedUsdAmount,
          currency: "UZS",
          lockedUzsAmount,
          lockedUsdAmount,
          lockExpiresAt,
          paymentMethod: "CLICK",
          status: "PENDING",
          buyerNote: buyerNote || `Click to'lov (${amountUzs.toLocaleString("ru-RU")} so'm)`,
        },
      });

      const suffix = Math.floor(1000 + Math.random() * 9000);
      const merchantTransId = `UST_${Date.now()}_${suffix}`;

      await prisma.clickTransaction.create({
        data: {
          userId: user.id,
          merchantTransId,
          purpose: "USERNAME_STORE",
          billingCycle: "monthly",
          amount: amountUzs,
          currency: "UZS",
          status: "PENDING",
          metadata: JSON.stringify({
            kind: "USERNAME_STORE",
            orderId: order.id,
            username: cleanUsername,
            lockedUzsAmount,
            lockExpiresAt: lockExpiresAt.toISOString(),
          }),
        },
      });

      const origin = resolveRequestOrigin(request);
      const returnUrl = `${origin}${returnPath}?click_tx=${encodeURIComponent(merchantTransId)}`;
      const checkoutUrl = buildClickCheckoutUrl({
        merchantTransId,
        amountUzs,
        returnUrl,
      });

      return NextResponse.json({
        success: true,
        mode: "CLICK",
        checkoutUrl,
        merchantTransId,
        amountUzs,
        lockedUntil: lockExpiresAt.toISOString(),
        order,
      });
    }

    const stripe = getStripeClient();
    const useStripe = requestedMethod === "STRIPE" && Boolean(stripe) && isStripeConfigured();

    if (useStripe && stripe) {
      const orderNumber = `USR-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const order = await prisma.premiumUsernameOrder.create({
        data: {
          orderNumber,
          username: cleanUsername,
          premiumUsernameId: listing.id,
          userId: user.id,
          amount: lockedUsdAmount,
          currency: "USD",
          lockedUzsAmount,
          lockedUsdAmount,
          lockExpiresAt,
          paymentMethod: "STRIPE",
          status: "PENDING",
          buyerNote,
        },
      });

      const origin = resolveRequestOrigin(request);
      const session = await (stripe.checkout.sessions.create as any)({
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: user.email,
        client_reference_id: order.id,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `BioSpace Noyob Username: @${cleanUsername}`,
                description: `${listing.tier} toifadagi umrbod noyob BioSpace manzili (${listing.category})`,
              },
              unit_amount: Math.round(lockedUsdAmount * 100),
            },
            quantity: 1,
          },
        ],
        metadata: {
          kind: "PREMIUM_USERNAME",
          orderId: order.id,
          orderNumber,
          userId: user.id,
          username: cleanUsername,
          premiumUsernameId: listing.id,
          lockedUsdAmount: String(lockedUsdAmount),
        },
        success_url: `${origin}${returnPath}?session_id={CHECKOUT_SESSION_ID}&status=success`,
        cancel_url: `${origin}${returnPath}?status=cancelled`,
      });

      await prisma.premiumUsernameOrder.update({
        where: { id: order.id },
        data: { stripeSessionId: session.id },
      });

      return NextResponse.json({
        success: true,
        mode: "STRIPE",
        checkoutUrl: session.url,
        lockedUntil: lockExpiresAt.toISOString(),
        order,
      });
    }

    const existingPending = await prisma.premiumUsernameOrder.findFirst({
      where: {
        userId: user.id,
        username: cleanUsername,
        status: "PENDING",
      },
    });

    if (existingPending) {
      const updated = await prisma.premiumUsernameOrder.update({
        where: { id: existingPending.id },
        data: {
          amount: lockedUsdAmount,
          lockedUzsAmount,
          lockedUsdAmount,
          lockExpiresAt,
          buyerNote: buyerNote || existingPending.buyerNote,
        },
      });
      return NextResponse.json({
        success: true,
        mode: "ORDER_REQUEST",
        alreadyPending: true,
        lockedUntil: lockExpiresAt.toISOString(),
        order: updated,
        stripeConfigured: isStripeConfigured(),
        message: `Buyurtmangiz (#${updated.orderNumber}) allaqachon navbatda — admin tasdiqlashini kutyapti.`,
      });
    }

    const orderNumber = `USR-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const order = await prisma.premiumUsernameOrder.create({
      data: {
        orderNumber,
        username: cleanUsername,
        premiumUsernameId: listing.id,
        userId: user.id,
        amount: lockedUsdAmount,
        currency: "USD",
        lockedUzsAmount,
        lockedUsdAmount,
        lockExpiresAt,
        paymentMethod: "ORDER_REQUEST",
        status: "PENDING",
        buyerNote,
      },
    });

    return NextResponse.json({
      success: true,
      mode: "ORDER_REQUEST",
      order,
      stripeConfigured: isStripeConfigured(),
      message: `Buyurtmangiz (#${order.orderNumber}) yuborildi! Admin tasdiqlashi bilan "@${cleanUsername}" qo'shimcha slotlaringizga qo'shiladi.`,
    });
  } catch (error: any) {
    console.error("Username purchase error:", error);
    return NextResponse.json(
      { error: error.message || "Xaridni rasmiylashtirishda xatolik" },
      { status: 400 }
    );
  }
}
