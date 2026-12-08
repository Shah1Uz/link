import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const validateSchema = z.object({
  profileId: z.string().min(1),
  code: z.string().trim().min(1).max(24),
  subtotal: z.number().min(0),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { profileId, code, subtotal } = validateSchema.parse(body);

    const cleanCode = code.toUpperCase();
    const coupon = await prisma.storeCoupon.findUnique({
      where: { profileId_code: { profileId, code: cleanCode } },
    });

    if (!coupon || !coupon.isEnabled) {
      return NextResponse.json({ valid: false, error: "Invalid promo code" }, { status: 404 });
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      return NextResponse.json({ valid: false, error: "Promo code has expired" }, { status: 400 });
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ valid: false, error: "Promo code usage limit reached" }, { status: 400 });
    }

    const rawDiscount =
      coupon.discountType === "PERCENT"
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;
    const discountAmount = Math.min(subtotal, Math.max(0, Number(rawDiscount.toFixed(2))));
    const finalPrice = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
      finalPrice,
      label:
        coupon.discountType === "PERCENT"
          ? `${coupon.discountValue}% OFF`
          : `-$${coupon.discountValue}`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { valid: false, error: error?.message || "Invalid coupon request" },
      { status: 400 }
    );
  }
}
