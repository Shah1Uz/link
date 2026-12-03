import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  buildClickCheckoutUrl,
  getClickConfig,
  getDynamicProPlanDetails,
  getDynamicProPricing,
  type ClickBillingCycle,
} from "@/lib/click";

const checkoutSchema = z.object({
  billingCycle: z.enum(["monthly", "yearly"]).default("yearly"),
});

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

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Avtorizatsiya talab qilinadi" }, { status: 401 });
    }

    const cfg = getClickConfig();
    const clickTxParam = req.nextUrl.searchParams.get("click_tx")?.trim();

    const [pricing, dbUser, transactions, activeTx] = await Promise.all([
      getDynamicProPricing(),
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          subscriptionTier: true,
          subscription: {
            select: {
              plan: true,
              status: true,
              provider: true,
              billingCycle: true,
              lastAmountUzs: true,
              currentPeriodStart: true,
              currentPeriodEnd: true,
            },
          },
        },
      }),
      prisma.clickTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          merchantTransId: true,
          clickTransId: true,
          billingCycle: true,
          amount: true,
          currency: true,
          status: true,
          errorNote: true,
          paidAt: true,
          createdAt: true,
        },
      }),
      clickTxParam
        ? prisma.clickTransaction.findFirst({
            where: {
              merchantTransId: clickTxParam,
              userId: user.id,
            },
            select: {
              id: true,
              merchantTransId: true,
              clickTransId: true,
              billingCycle: true,
              amount: true,
              status: true,
              errorNote: true,
              paidAt: true,
              createdAt: true,
            },
          })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      configured: cfg.configured,
      serviceId: cfg.serviceId || null,
      merchantId: cfg.merchantId || null,
      subscriptionTier: dbUser?.subscriptionTier || user.subscriptionTier,
      subscription: dbUser?.subscription || null,
      plans: {
        monthly: pricing.monthly,
        yearly: pricing.yearly,
      },
      activeTransaction: activeTx,
      transactions,
    });
  } catch (error) {
    console.error("Click billing info error:", error);
    return NextResponse.json(
      { error: "Click billing ma'lumotlarini yuklashda xatolik" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Tizimga kiring" }, { status: 401 });
    }

    const cfg = getClickConfig();
    if (!cfg.configured) {
      return NextResponse.json(
        { error: "Click Merchant sozlamalari (.env) kiritilmagan" },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { billingCycle } = checkoutSchema.parse(body);
    const plan = await getDynamicProPlanDetails(billingCycle as ClickBillingCycle);

    const suffix = Math.floor(1000 + Math.random() * 9000);
    const merchantTransId = `PRO_${billingCycle === "yearly" ? "Y" : "M"}_${Date.now()}_${suffix}`;

    const tx = await prisma.clickTransaction.create({
      data: {
        userId: user.id,
        merchantTransId,
        purpose: "PRO_SUBSCRIPTION",
        billingCycle: plan.billingCycle,
        amount: plan.amountUzs,
        currency: "UZS",
        status: "PENDING",
        metadata: JSON.stringify({
          planKey: plan.planKey,
          durationDays: plan.durationDays,
          baseAmountUzs: plan.baseAmountUzs,
          discountPercent: plan.discountPercent,
          discountLabel: plan.discountLabel,
          email: user.email,
        }),
      },
    });

    const origin = resolveRequestOrigin(req);
    const returnUrl = `${origin}/dashboard/upgrade?click_tx=${encodeURIComponent(merchantTransId)}`;
    const checkoutUrl = buildClickCheckoutUrl({
      merchantTransId: tx.merchantTransId,
      amountUzs: plan.amountUzs,
      returnUrl,
    });

    return NextResponse.json(
      {
        success: true,
        merchantTransId: tx.merchantTransId,
        amount: plan.amountUzs,
        currency: "UZS",
        billingCycle: plan.billingCycle,
        checkoutUrl,
        returnUrl,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create Click checkout error:", error);
    return NextResponse.json(
      { error: error?.message || "Click to'lovini boshlashda xatolik" },
      { status: 400 }
    );
  }
}
