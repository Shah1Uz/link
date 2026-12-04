import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { fulfillPremiumUsernameOrder } from "@/lib/premium-usernames";
import { settleUsernameAuctionTransfer } from "@/lib/username-handles";
import { cancelProfileDonation, settleProfileDonation } from "@/lib/creator-card";
import {
  calculateProPricing,
  DEFAULT_PRO_MONTHLY_UZS,
  DEFAULT_PRO_YEARLY_UZS,
  type ProBillingCycle,
  type ProPlanDetails,
  type ProPricingConfigSnapshot,
} from "@/lib/pro-pricing";

export type ClickBillingCycle = ProBillingCycle;
export type { ProPlanDetails, ProPricingConfigSnapshot };

export interface ClickConfig {
  serviceId: string;
  merchantId: string;
  secretKey: string;
  merchantUserId: string;
  monthlyPriceUzs: number;
  yearlyPriceUzs: number;
  configured: boolean;
}

export function getClickConfig(): ClickConfig {
  const serviceId = (process.env.CLICK_SERVICE_ID || "").trim();
  const merchantId = (process.env.CLICK_MERCHANT_ID || "").trim();
  const secretKey = (process.env.CLICK_SECRET_KEY || "").trim();
  const merchantUserId = (process.env.CLICK_MERCHANT_USER_ID || "").trim();

  const parsedMonthly = Number(process.env.CLICK_PRO_MONTHLY_UZS || DEFAULT_PRO_MONTHLY_UZS);
  const parsedYearly = Number(process.env.CLICK_PRO_YEARLY_UZS || DEFAULT_PRO_YEARLY_UZS);

  return {
    serviceId,
    merchantId,
    secretKey,
    merchantUserId,
    monthlyPriceUzs:
      Number.isFinite(parsedMonthly) && parsedMonthly > 0
        ? Math.round(parsedMonthly)
        : DEFAULT_PRO_MONTHLY_UZS,
    yearlyPriceUzs:
      Number.isFinite(parsedYearly) && parsedYearly > 0
        ? Math.round(parsedYearly)
        : DEFAULT_PRO_YEARLY_UZS,
    configured: Boolean(serviceId && merchantId && secretKey),
  };
}

/** Resolves PRO subscription pricing & active discount from PlatformSettings (falling back to .env). */
export async function getDynamicProPricing(): Promise<ProPricingConfigSnapshot> {
  const cfg = getClickConfig();
  let settings: {
    proMonthlyPriceUzs: number;
    proYearlyPriceUzs: number | null;
    proDiscountPercent: number;
    proDiscountLabel: string | null;
  } | null = null;

  try {
    settings = await prisma.platformSettings.findUnique({
      where: { id: "default" },
      select: {
        proMonthlyPriceUzs: true,
        proYearlyPriceUzs: true,
        proDiscountPercent: true,
        proDiscountLabel: true,
      },
    });
  } catch {
    settings = null;
  }

  return calculateProPricing({
    proMonthlyPriceUzs: settings?.proMonthlyPriceUzs,
    proYearlyPriceUzs: settings?.proYearlyPriceUzs,
    proDiscountPercent: settings?.proDiscountPercent,
    proDiscountLabel: settings?.proDiscountLabel,
    envMonthlyUzs: cfg.monthlyPriceUzs,
    envYearlyUzs: cfg.yearlyPriceUzs,
  });
}

export async function getDynamicProPlanDetails(cycle: ClickBillingCycle): Promise<ProPlanDetails> {
  const pricing = await getDynamicProPricing();
  return cycle === "yearly" ? pricing.yearly : pricing.monthly;
}

export function getProPlanDetails(cycle: ClickBillingCycle): ProPlanDetails {
  const cfg = getClickConfig();
  const pricing = calculateProPricing({
    envMonthlyUzs: cfg.monthlyPriceUzs,
    envYearlyUzs: cfg.yearlyPriceUzs,
  });
  return cycle === "yearly" ? pricing.yearly : pricing.monthly;
}

export function buildClickCheckoutUrl(params: {
  merchantTransId: string;
  amountUzs: number;
  returnUrl: string;
}): string {
  const cfg = getClickConfig();
  if (!cfg.configured) {
    throw new Error("Click Merchant sozlanmagan (CLICK_SERVICE_ID / CLICK_MERCHANT_ID)");
  }

  const query = new URLSearchParams({
    service_id: cfg.serviceId,
    merchant_id: cfg.merchantId,
    amount: String(params.amountUzs),
    transaction_param: params.merchantTransId,
    return_url: params.returnUrl,
  });

  if (cfg.merchantUserId) {
    query.set("merchant_user_id", cfg.merchantUserId);
  }

  return `https://my.click.uz/services/pay?${query.toString()}`;
}

export interface ClickWebhookPayload {
  click_trans_id: string;
  service_id: string;
  click_paydoc_id: string;
  merchant_trans_id: string;
  merchant_prepare_id: string;
  rawAmount: string;
  action: number;
  error: number;
  error_note: string;
  sign_time: string;
  sign_string: string;
}

export async function parseClickWebhookBody(req: NextRequest): Promise<ClickWebhookPayload> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  let rawObj: Record<string, any> = {};

  if (contentType.includes("application/json")) {
    try {
      rawObj = await req.json();
    } catch {
      rawObj = {};
    }
  } else {
    const rawText = await req.text();
    const params = new URLSearchParams(rawText);
    rawObj = Object.fromEntries(params.entries());
    // Fallback if caller sent JSON without application/json header
    if (Object.keys(rawObj).length <= 1 && rawText.trim().startsWith("{")) {
      try {
        rawObj = JSON.parse(rawText);
      } catch {
        // Keep URLSearchParams result
      }
    }
  }

  return {
    click_trans_id: String(rawObj.click_trans_id ?? "").trim(),
    service_id: String(rawObj.service_id ?? "").trim(),
    click_paydoc_id: String(rawObj.click_paydoc_id ?? "").trim(),
    merchant_trans_id: String(rawObj.merchant_trans_id ?? "").trim(),
    merchant_prepare_id: String(rawObj.merchant_prepare_id ?? "").trim(),
    rawAmount: String(rawObj.amount ?? "").trim(),
    action: Number(rawObj.action),
    error: Number(rawObj.error ?? 0),
    error_note: String(rawObj.error_note ?? "").trim(),
    sign_time: String(rawObj.sign_time ?? "").trim(),
    sign_string: String(rawObj.sign_string ?? "").trim(),
  };
}

export function verifyClickSignature(payload: ClickWebhookPayload, secretKey: string): boolean {
  if (!secretKey || !payload.sign_string) return false;

  // Click SHOP-API MD5 signature format (keeping raw amount string unmodified):
  // action=0 (Prepare): click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time
  // action=1 (Complete): click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time
  const rawBase =
    payload.action === 1
      ? `${payload.click_trans_id}${payload.service_id}${secretKey}${payload.merchant_trans_id}${payload.merchant_prepare_id}${payload.rawAmount}${payload.action}${payload.sign_time}`
      : `${payload.click_trans_id}${payload.service_id}${secretKey}${payload.merchant_trans_id}${payload.rawAmount}${payload.action}${payload.sign_time}`;

  const expected = crypto.createHash("md5").update(rawBase).digest("hex").toLowerCase();
  const received = payload.sign_string.trim().toLowerCase();

  if (expected.length !== received.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(received, "utf8"));
  } catch {
    return false;
  }
}

async function generateUniqueMerchantPrepareId(): Promise<number> {
  for (let i = 0; i < 6; i++) {
    const candidate = Math.floor(100000000 + Math.random() * 899999999);
    const existing = await prisma.clickTransaction.findUnique({
      where: { merchantPrepareId: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  return Math.floor(Date.now() % 1000000000) + 1000000;
}

export async function handleClickPrepare(payload: ClickWebhookPayload) {
  const cfg = getClickConfig();
  const clickTransIdResp = payload.click_trans_id || "";
  const merchantTransId = payload.merchant_trans_id || "";

  if (!cfg.configured) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -8,
      error_note: "Click merchant is not configured",
    };
  }

  if (payload.service_id !== cfg.serviceId) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -8,
      error_note: "Service ID mismatch",
    };
  }

  if (payload.action !== 0) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -3,
      error_note: "Action not found",
    };
  }

  if (!verifyClickSignature(payload, cfg.secretKey)) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -1,
      error_note: "SIGN CHECK FAILED!",
    };
  }

  if (!merchantTransId) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -5,
      error_note: "Order ID missing",
    };
  }

  const tx = await prisma.clickTransaction.findUnique({
    where: { merchantTransId },
  });

  if (!tx) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -5,
      error_note: "User or order does not exist",
    };
  }

  if (tx.status === "PAID") {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -4,
      error_note: "Already paid",
    };
  }

  if (tx.status === "CANCELLED") {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -9,
      error_note: "Transaction cancelled",
    };
  }

  const receivedAmount = Number(payload.rawAmount);
  if (!Number.isFinite(receivedAmount) || Math.abs(receivedAmount - tx.amount) > 0.01) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -2,
      error_note: "Incorrect parameter amount",
    };
  }

  if (payload.error < 0) {
    await prisma.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "FAILED",
        clickTransId: clickTransIdResp || tx.clickTransId,
        errorCode: payload.error,
        errorNote: payload.error_note || "Failed on Click Prepare",
      },
    });
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -9,
      error_note: "Transaction cancelled",
    };
  }

  const prepareId = tx.merchantPrepareId || (await generateUniqueMerchantPrepareId());

  await prisma.clickTransaction.update({
    where: { id: tx.id },
    data: {
      status: "PREPARED",
      merchantPrepareId: prepareId,
      clickTransId: clickTransIdResp || tx.clickTransId,
      clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
      errorCode: 0,
      errorNote: "Prepared",
    },
  });

  return {
    click_trans_id: clickTransIdResp,
    merchant_trans_id: merchantTransId,
    merchant_prepare_id: prepareId,
    error: 0,
    error_note: "Success",
  };
}

export async function handleClickComplete(payload: ClickWebhookPayload) {
  const cfg = getClickConfig();
  const clickTransIdResp = payload.click_trans_id || "";
  const merchantTransId = payload.merchant_trans_id || "";

  if (!cfg.configured) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -8,
      error_note: "Click merchant is not configured",
    };
  }

  if (payload.service_id !== cfg.serviceId) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -8,
      error_note: "Service ID mismatch",
    };
  }

  if (payload.action !== 1) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -3,
      error_note: "Action not found",
    };
  }

  if (!verifyClickSignature(payload, cfg.secretKey)) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -1,
      error_note: "SIGN CHECK FAILED!",
    };
  }

  const tx = await prisma.clickTransaction.findUnique({
    where: { merchantTransId },
    include: {
      user: {
        include: { subscription: true },
      },
    },
  });

  if (!tx) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -5,
      error_note: "User or order does not exist",
    };
  }

  const incomingPrepareId = Number(payload.merchant_prepare_id);
  if (!tx.merchantPrepareId || incomingPrepareId !== tx.merchantPrepareId) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -6,
      error_note: "Transaction does not exist",
    };
  }

  if (tx.status === "PAID") {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: -4,
      error_note: "Already paid",
    };
  }

  if (tx.status === "CANCELLED") {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: -9,
      error_note: "Transaction cancelled",
    };
  }

  const receivedAmount = Number(payload.rawAmount);
  if (!Number.isFinite(receivedAmount) || Math.abs(receivedAmount - tx.amount) > 0.01) {
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      error: -2,
      error_note: "Incorrect parameter amount",
    };
  }

  // Click reported cancellation or error
  if (payload.error < 0) {
    await prisma.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "CANCELLED",
        clickTransId: clickTransIdResp || tx.clickTransId,
        clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
        errorCode: payload.error,
        errorNote: payload.error_note || "Cancelled by user or Click",
      },
    });
    if (tx.purpose === "PROFILE_DONATION" && tx.metadata) {
      try {
        const cancelMeta = JSON.parse(tx.metadata);
        if (cancelMeta?.donationId) {
          await cancelProfileDonation(String(cancelMeta.donationId), "CANCELLED");
        }
      } catch {}
    }
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: -9,
      error_note: "Transaction cancelled",
    };
  }

  const now = new Date();
  let parsedMeta: Record<string, any> = {};
  try {
    parsedMeta = tx.metadata ? JSON.parse(tx.metadata) : {};
  } catch {
    parsedMeta = {};
  }

  if (tx.purpose === "USERNAME_AUCTION" && parsedMeta.auctionId) {
    await prisma.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "PAID",
        clickTransId: clickTransIdResp || tx.clickTransId,
        clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
        errorCode: 0,
        errorNote: "Success",
        paidAt: now,
      },
    });
    await settleUsernameAuctionTransfer({
      auctionId: String(parsedMeta.auctionId),
      buyerId: tx.userId,
      paidAmountUzs: tx.amount,
      paymentReference: clickTransIdResp || tx.merchantTransId,
    });
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: 0,
      error_note: "Success",
    };
  }

  if (tx.purpose === "USERNAME_STORE" && parsedMeta.orderId) {
    await prisma.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "PAID",
        clickTransId: clickTransIdResp || tx.clickTransId,
        clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
        errorCode: 0,
        errorNote: "Success",
        paidAt: now,
      },
    });
    await fulfillPremiumUsernameOrder(String(parsedMeta.orderId), {
      paymentReference: clickTransIdResp || tx.merchantTransId,
    });
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: 0,
      error_note: "Success",
    };
  }

  if (tx.purpose === "PROFILE_DONATION" && parsedMeta.donationId) {
    await prisma.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "PAID",
        clickTransId: clickTransIdResp || tx.clickTransId,
        clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
        errorCode: 0,
        errorNote: "Success",
        paidAt: now,
      },
    });
    await settleProfileDonation({
      donationId: String(parsedMeta.donationId),
      paymentReference: clickTransIdResp || tx.merchantTransId,
    });
    return {
      click_trans_id: clickTransIdResp,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: tx.merchantPrepareId,
      error: 0,
      error_note: "Success",
    };
  }

  const durationDays = tx.billingCycle === "yearly" ? 365 : 30;
  const existingSub = tx.user.subscription;
  const anchorDate =
    existingSub?.status === "ACTIVE" &&
    existingSub.currentPeriodEnd &&
    existingSub.currentPeriodEnd > now
      ? existingSub.currentPeriodEnd
      : now;
  const periodEnd = new Date(anchorDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (prismaTx) => {
    await prismaTx.clickTransaction.update({
      where: { id: tx.id },
      data: {
        status: "PAID",
        clickTransId: clickTransIdResp || tx.clickTransId,
        clickPaydocId: payload.click_paydoc_id || tx.clickPaydocId,
        errorCode: 0,
        errorNote: "Success",
        paidAt: now,
      },
    });

    await prismaTx.user.update({
      where: { id: tx.userId },
      data: { subscriptionTier: "PRO" },
    });

    await prismaTx.subscription.upsert({
      where: { userId: tx.userId },
      create: {
        userId: tx.userId,
        plan: "PRO",
        status: "ACTIVE",
        provider: "CLICK",
        billingCycle: tx.billingCycle,
        lastAmountUzs: tx.amount,
        lastClickTransId: clickTransIdResp || String(tx.merchantPrepareId),
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      update: {
        plan: "PRO",
        status: "ACTIVE",
        provider: "CLICK",
        billingCycle: tx.billingCycle,
        lastAmountUzs: tx.amount,
        lastClickTransId: clickTransIdResp || String(tx.merchantPrepareId),
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    });

    await prismaTx.notification.create({
      data: {
        userId: tx.userId,
        title: "Creator PRO faollashtirildi",
        message: `Click orqali ${tx.amount.toLocaleString("ru-RU")} so'm to'lov tasdiqlandi. PRO obunangiz ${periodEnd.toLocaleDateString()} gacha faol.`,
        type: "SUCCESS",
        link: "/dashboard/upgrade",
      },
    });

    await prismaTx.activityLog.create({
      data: {
        userId: tx.userId,
        action: "SUBSCRIPTION_UPGRADED_CLICK",
        resource: "Subscription",
        details: `PRO (${tx.billingCycle}) — ${tx.amount} UZS via Click (#${tx.merchantTransId})`,
      },
    });
  });

  return {
    click_trans_id: clickTransIdResp,
    merchant_trans_id: merchantTransId,
    merchant_confirm_id: tx.merchantPrepareId,
    error: 0,
    error_note: "Success",
  };
}
