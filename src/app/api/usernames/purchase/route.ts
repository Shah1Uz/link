import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, ensureUserProfile } from "@/lib/auth";
import {
  checkUsernameMarketplaceStatus,
  fulfillPremiumUsernameOrder,
  usdToUzs,
} from "@/lib/premium-usernames";
import { getStripeClient, isStripeConfigured } from "@/lib/store/payment";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessionId = request.nextUrl.searchParams.get("session_id");
    if (!sessionId) {
      return NextResponse.json({ error: "session_id is required" }, { status: 400 });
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
    const requestedMethod = body.paymentMethod === "STRIPE" ? "STRIPE" : "ORDER_REQUEST";
    const buyerNote = typeof body.buyerNote === "string" ? body.buyerNote.trim().slice(0, 300) : null;

    if (!cleanUsername) {
      return NextResponse.json({ error: "Username kiritilmagan" }, { status: 400 });
    }

    const status = await checkUsernameMarketplaceStatus(cleanUsername, user.id);

    if (!status.available) {
      return NextResponse.json({ error: status.message || "Bu username mavjud emas" }, { status: 400 });
    }

    // 1. Activate an already-owned (or current) handle onto the user's Profile
    if (action === "ACTIVATE" || status.ownedByUser) {
      if (!status.ownedByUser && status.isPremium) {
        return NextResponse.json({ error: "Bu noyob username sizga tegishli emas" }, { status: 403 });
      }

      await ensureUserProfile(user);
      const updatedProfile = await prisma.profile.update({
        where: { userId: user.id },
        data: { username: cleanUsername },
      });

      return NextResponse.json({
        success: true,
        activated: true,
        username: updatedProfile.username,
        message: `"@${cleanUsername}" profilingizga muvaffaqiyatli biriktirildi!`,
      });
    }

    if (!status.isPremium) {
      await ensureUserProfile(user);
      const updatedProfile = await prisma.profile.update({
        where: { userId: user.id },
        data: { username: cleanUsername },
      });

      return NextResponse.json({
        success: true,
        activated: true,
        isFree: true,
        username: updatedProfile.username,
        message: `"@${cleanUsername}" bepul edi va profilingizga ulandi!`,
      });
    }

    // 2. Paid Rare Username Purchase / Order flow
    const listing = await prisma.premiumUsername.upsert({
      where: { username: cleanUsername },
      update: {},
      create: {
        username: cleanUsername,
        price: status.price,
        priceUzs: status.priceUzs || usdToUzs(status.price),
        tier: (status.tier as string) || "RARE",
        category: (status.category as string) || "BRAND",
        status: "AVAILABLE",
      },
    });

    if (listing.status !== "AVAILABLE") {
      return NextResponse.json({ error: "Bu username allaqachon band qilingan" }, { status: 400 });
    }

    // Check existing pending request by this same user
    const existingPending = await prisma.premiumUsernameOrder.findFirst({
      where: {
        userId: user.id,
        username: cleanUsername,
        status: "PENDING",
      },
    });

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
          amount: listing.price,
          currency: "USD",
          paymentMethod: "STRIPE",
          status: "PENDING",
          buyerNote,
        },
      });

      const origin = request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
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
              unit_amount: Math.round(listing.price * 100),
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
        },
        success_url: `${origin}/dashboard/usernames?session_id={CHECKOUT_SESSION_ID}&status=success`,
        cancel_url: `${origin}/dashboard/usernames?status=cancelled`,
      });

      await prisma.premiumUsernameOrder.update({
        where: { id: order.id },
        data: { stripeSessionId: session.id },
      });

      return NextResponse.json({
        success: true,
        mode: "STRIPE",
        checkoutUrl: session.url,
        order,
      });
    }

    // Order Request / Manual Card & Admin Approval mode
    if (existingPending) {
      const updated = await prisma.premiumUsernameOrder.update({
        where: { id: existingPending.id },
        data: {
          amount: listing.price,
          buyerNote: buyerNote || existingPending.buyerNote,
        },
      });
      return NextResponse.json({
        success: true,
        mode: "ORDER_REQUEST",
        alreadyPending: true,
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
        amount: listing.price,
        currency: "USD",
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
      message: `Buyurtmangiz (#${order.orderNumber}) yuborildi! Admin tasdiqlashi bilan "@${cleanUsername}" avtomatik profilingizga ulanadi.`,
    });
  } catch (error: any) {
    console.error("Username purchase error:", error);
    return NextResponse.json({ error: error.message || "Xaridni rasmiylashtirishda xatolik" }, { status: 500 });
  }
}
