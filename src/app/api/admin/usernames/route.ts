import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession, ensureUserProfile } from "@/lib/auth";
import {
  ensureStarterShowcaseUsernames,
  fulfillPremiumUsernameOrder,
  usdToUzs,
} from "@/lib/premium-usernames";
import { usernameRegex, isReservedUsername } from "@/lib/validations";

export async function GET() {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    await ensureStarterShowcaseUsernames();

    const [listings, orders] = await Promise.all([
      prisma.premiumUsername.findMany({
        orderBy: [{ status: "asc" }, { isFeatured: "desc" }, { price: "desc" }, { createdAt: "desc" }],
        include: {
          owner: {
            select: {
              id: true,
              email: true,
              name: true,
              profile: { select: { username: true } },
            },
          },
        },
      }),
      prisma.premiumUsernameOrder.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              profile: { select: { username: true } },
            },
          },
        },
      }),
    ]);

    const availableCount = listings.filter((l) => l.status === "AVAILABLE").length;
    const soldCount = listings.filter((l) => l.status === "SOLD").length;
    const pendingOrdersCount = orders.filter((o) => o.status === "PENDING").length;
    const totalRevenueUsd = orders
      .filter((o) => o.status === "COMPLETED")
      .reduce((sum, o) => sum + Number(o.amount || 0), 0);

    return NextResponse.json({
      listings,
      orders,
      metrics: {
        totalListings: listings.length,
        availableCount,
        soldCount,
        pendingOrdersCount,
        totalRevenueUsd,
      },
    });
  } catch (error) {
    console.error("Admin fetch usernames error:", error);
    return NextResponse.json({ error: "Failed to load username store data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const action = body.action || "CREATE";

    if (action === "SEED") {
      await ensureStarterShowcaseUsernames();
      return NextResponse.json({ success: true });
    }

    const cleanUsername = (body.username || "").trim().toLowerCase();
    if (!cleanUsername || !usernameRegex.test(cleanUsername)) {
      return NextResponse.json(
        { error: "Username 2-30 ta belgi (harf, raqam, '-' va '_') bo'lishi kerak" },
        { status: 400 }
      );
    }

    if (isReservedUsername(cleanUsername)) {
      return NextResponse.json({ error: "Bu tizim yo'li band qilingan" }, { status: 400 });
    }

    // Direct Assign / Grant rare username to a specific user by email
    if (action === "ASSIGN") {
      const targetEmail = (body.targetEmail || "").trim().toLowerCase();
      if (!targetEmail) {
        return NextResponse.json({ error: "Foydalanuvchi emailini kiriting" }, { status: 400 });
      }

      const targetUser = await prisma.user.findUnique({
        where: { email: targetEmail },
        include: { profile: { select: { id: true, username: true } } },
      });
      if (!targetUser) {
        return NextResponse.json({ error: `"${targetEmail}" topilmadi` }, { status: 404 });
      }

      const takenProfile = await prisma.profile.findUnique({
        where: { username: cleanUsername },
      });
      if (takenProfile && takenProfile.userId !== targetUser.id) {
        return NextResponse.json({ error: "Bu username boshqa profilga tegishli" }, { status: 409 });
      }

      const price = Math.max(0, Number(body.price ?? 15));
      const priceUzs = body.priceUzs ? Number(body.priceUzs) : usdToUzs(price);

      await ensureUserProfile(targetUser);

      const now = new Date();
      const [listing] = await prisma.$transaction([
        prisma.premiumUsername.upsert({
          where: { username: cleanUsername },
          update: {
            price,
            priceUzs,
            tier: body.tier || "VIP",
            category: body.category || "BRAND",
            status: "SOLD",
            ownerId: targetUser.id,
            purchasedAt: now,
            notes: body.notes || "Admin tomonidan biriktirildi",
          },
          create: {
            username: cleanUsername,
            price,
            priceUzs,
            tier: body.tier || "VIP",
            category: body.category || "BRAND",
            status: "SOLD",
            ownerId: targetUser.id,
            purchasedAt: now,
            notes: body.notes || "Admin tomonidan biriktirildi",
          },
        }),
        prisma.profile.update({
          where: { userId: targetUser.id },
          data: { username: cleanUsername },
        }),
        prisma.adminAuditLog.create({
          data: {
            adminId: admin.id,
            adminEmail: admin.email,
            action: "PREMIUM_USERNAME_ASSIGNED",
            targetResource: "PREMIUM_USERNAME",
            targetId: cleanUsername,
            details: JSON.stringify({ targetUserId: targetUser.id, targetEmail, price }),
          },
        }),
      ]);

      return NextResponse.json({ success: true, listing });
    }

    // Default CREATE / UPSERT curated listing
    const price = Math.max(0, Number(body.price ?? 15));
    const priceUzs = body.priceUzs ? Math.max(0, Number(body.priceUzs)) : usdToUzs(price);
    const tier = ["LEGENDARY", "VIP", "RARE", "SHORT"].includes(body.tier) ? body.tier : "RARE";
    const category = ["SHORT", "NUMERIC", "REPEATING", "BRAND"].includes(body.category)
      ? body.category
      : "BRAND";
    const status = ["AVAILABLE", "RESERVED"].includes(body.status) ? body.status : "AVAILABLE";

    const takenProfile = await prisma.profile.findUnique({
      where: { username: cleanUsername },
      select: { id: true, userId: true },
    });
    if (takenProfile) {
      return NextResponse.json(
        { error: `"@${cleanUsername}" allaqachon faol foydalanuvchi profilida band qilingan` },
        { status: 409 }
      );
    }

    const listing = await prisma.premiumUsername.upsert({
      where: { username: cleanUsername },
      update: {
        price,
        priceUzs,
        tier,
        category,
        status,
        isFeatured: Boolean(body.isFeatured),
        notes: typeof body.notes === "string" ? body.notes.trim() || null : null,
      },
      create: {
        username: cleanUsername,
        price,
        priceUzs,
        tier,
        category,
        status,
        isFeatured: Boolean(body.isFeatured),
        notes: typeof body.notes === "string" ? body.notes.trim() || null : null,
      },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "PREMIUM_USERNAME_SAVED",
        targetResource: "PREMIUM_USERNAME",
        targetId: listing.id,
        details: JSON.stringify({ username: cleanUsername, price, priceUzs, tier, status }),
      },
    });

    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    console.error("Admin save username error:", error);
    return NextResponse.json({ error: error.message || "Saqlashda xatolik" }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await request.json();

    // Case 1: Order approval or rejection
    if (body.orderId && body.decision) {
      const orderId = String(body.orderId);
      const decision = String(body.decision);
      const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() || null : null;

      if (decision === "APPROVE") {
        const fulfilled = await fulfillPremiumUsernameOrder(orderId, {
          adminNote: adminNote || "Admin tomonidan tasdiqlandi",
          paymentReference: body.paymentReference || `ADMIN-${admin.id.slice(0, 6)}`,
        });

        await prisma.adminAuditLog.create({
          data: {
            adminId: admin.id,
            adminEmail: admin.email,
            action: "PREMIUM_USERNAME_ORDER_APPROVED",
            targetResource: "PREMIUM_USERNAME_ORDER",
            targetId: orderId,
            details: JSON.stringify({ username: fulfilled.order.username }),
          },
        });

        return NextResponse.json({ success: true, order: fulfilled.order });
      }

      if (decision === "REJECT") {
        const rejected = await prisma.premiumUsernameOrder.update({
          where: { id: orderId },
          data: {
            status: "REJECTED",
            adminNote: adminNote || "Admin tomonidan rad etildi",
          },
        });

        await prisma.adminAuditLog.create({
          data: {
            adminId: admin.id,
            adminEmail: admin.email,
            action: "PREMIUM_USERNAME_ORDER_REJECTED",
            targetResource: "PREMIUM_USERNAME_ORDER",
            targetId: orderId,
          },
        });

        return NextResponse.json({ success: true, order: rejected });
      }

      return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
    }

    // Case 2: Update an existing listing
    if (!body.id) {
      return NextResponse.json({ error: "Listing id is required" }, { status: 400 });
    }

    const data: Record<string, any> = {};
    if (body.price !== undefined) {
      data.price = Math.max(0, Number(body.price));
      data.priceUzs = body.priceUzs !== undefined ? Math.max(0, Number(body.priceUzs)) : usdToUzs(data.price);
    } else if (body.priceUzs !== undefined) {
      data.priceUzs = Math.max(0, Number(body.priceUzs));
    }
    if (body.tier) data.tier = body.tier;
    if (body.category) data.category = body.category;
    if (body.status) {
      data.status = body.status;
      if (body.status === "AVAILABLE") {
        data.ownerId = null;
        data.purchasedAt = null;
      }
    }
    if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
    if (body.notes !== undefined) data.notes = body.notes ? String(body.notes) : null;

    const updated = await prisma.premiumUsername.update({
      where: { id: String(body.id) },
      data,
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "PREMIUM_USERNAME_UPDATED",
        targetResource: "PREMIUM_USERNAME",
        targetId: updated.id,
        details: JSON.stringify(data),
      },
    });

    return NextResponse.json({ success: true, listing: updated });
  } catch (error: any) {
    console.error("Admin update username error:", error);
    return NextResponse.json({ error: error.message || "Update failed" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Listing id is required" }, { status: 400 });
    }

    const existing = await prisma.premiumUsername.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.premiumUsername.delete({ where: { id } });

    await prisma.adminAuditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "PREMIUM_USERNAME_DELETED",
        targetResource: "PREMIUM_USERNAME",
        targetId: id,
        details: JSON.stringify({ username: existing.username }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete username error:", error);
    return NextResponse.json({ error: "Failed to delete listing" }, { status: 500 });
  }
}
