import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Promo code must be at least 2 characters")
    .max(24, "Promo code max 24 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Only letters, numbers, - and _ allowed"),
  discountType: z.enum(["PERCENT", "FIXED"]).default("PERCENT"),
  discountValue: z.number().positive("Discount must be greater than 0"),
  maxUses: z.number().int().positive().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const coupons = await prisma.storeCoupon.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ coupons });
  } catch {
    return NextResponse.json({ error: "Failed to load coupons" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await request.json();
    const parsed = createCouponSchema.parse(body);

    if (parsed.discountType === "PERCENT" && parsed.discountValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%" },
        { status: 400 }
      );
    }

    const code = parsed.code.toUpperCase();
    const existing = await prisma.storeCoupon.findUnique({
      where: { profileId_code: { profileId: profile.id, code } },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Promo code "${code}" already exists` },
        { status: 409 }
      );
    }

    const created = await prisma.storeCoupon.create({
      data: {
        profileId: profile.id,
        code,
        discountType: parsed.discountType,
        discountValue: parsed.discountValue,
        maxUses: parsed.maxUses ?? null,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      },
    });

    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to create coupon" },
      { status: 400 }
    );
  }
}
