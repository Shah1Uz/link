import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/lib/auth";
import { getClickConfig } from "@/lib/click";
import { calculateProPricing } from "@/lib/pro-pricing";

const platformSettingsUpdateSchema = z.object({
  siteName: z.string().trim().min(1).max(100).optional(),
  siteDescription: z.string().trim().max(300).optional(),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  defaultTheme: z.string().trim().min(1).max(60).optional(),
  registrationEnabled: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  maxFreeLinks: z.coerce.number().int().min(1).max(1000).optional(),
  maxProLinks: z.coerce.number().int().min(1).max(10000).optional(),
  customDomainEnabled: z.boolean().optional(),
  announcementText: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  announcementActive: z.boolean().optional(),
  proMonthlyPriceUzs: z.coerce
    .number()
    .int()
    .min(100, "Minimal oylik narx 100 so'm bo'lishi kerak")
    .max(100_000_000, "Narx juda katta")
    .optional(),
  proYearlyPriceUzs: z
    .union([
      z.null(),
      z.literal(""),
      z.coerce
        .number()
        .int()
        .min(100, "Minimal yillik narx 100 so'm bo'lishi kerak")
        .max(1_000_000_000, "Narx juda katta"),
    ])
    .optional()
    .transform((v) => (v === "" || v === null ? null : v)),
  proDiscountPercent: z.coerce
    .number()
    .int()
    .min(0, "Skidka 0% dan kam bo'lmasligi kerak")
    .max(95, "Skidka 95% dan oshmasligi kerak")
    .optional(),
  proDiscountLabel: z
    .string()
    .trim()
    .max(60, "Skidka yorlig'i 60 belgidan oshmasin")
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
});

function buildPricingSnapshot(settings: {
  proMonthlyPriceUzs: number;
  proYearlyPriceUzs: number | null;
  proDiscountPercent: number;
  proDiscountLabel: string | null;
}) {
  const cfg = getClickConfig();
  return calculateProPricing({
    proMonthlyPriceUzs: settings.proMonthlyPriceUzs,
    proYearlyPriceUzs: settings.proYearlyPriceUzs,
    proDiscountPercent: settings.proDiscountPercent,
    proDiscountLabel: settings.proDiscountLabel,
    envMonthlyUzs: cfg.monthlyPriceUzs,
    envYearlyUzs: cfg.yearlyPriceUzs,
  });
}

export async function GET() {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    let settings = await prisma.platformSettings.findUnique({ where: { id: "default" } });
    if (!settings) {
      const cfg = getClickConfig();
      settings = await prisma.platformSettings.create({
        data: {
          id: "default",
          proMonthlyPriceUzs: cfg.monthlyPriceUzs,
        },
      });
    }

    return NextResponse.json({
      settings,
      pricing: buildPricingSnapshot(settings),
    });
  } catch (error) {
    console.error("Admin GET settings error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

async function handleUpdateSettings(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const rawBody = await request.json();
    const parsed = platformSettingsUpdateSchema.parse(rawBody);

    // Build explicit update object preserving omitted fields cleanly
    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value !== undefined) {
        data[key] = value;
      }
    }

    const updated = await prisma.platformSettings.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "PLATFORM_SETTINGS_UPDATED",
        targetResource: "PLATFORM_SETTINGS",
        targetId: "default",
        details: JSON.stringify(data),
      },
    });

    return NextResponse.json({
      settings: updated,
      pricing: buildPricingSnapshot(updated),
    });
  } catch (error: any) {
    const zodMessage =
      error?.issues?.[0]?.message || error?.errors?.[0]?.message || null;
    return NextResponse.json(
      { error: zodMessage || error?.message || "Failed to update platform settings" },
      { status: 400 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return handleUpdateSettings(request);
}

export async function PATCH(request: NextRequest) {
  return handleUpdateSettings(request);
}
