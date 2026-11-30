import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { ensureStarterShowcaseUsernames, usdToUzs } from "@/lib/premium-usernames";
import { isStripeConfigured } from "@/lib/store/payment";

export async function GET(request: NextRequest) {
  try {
    await ensureStarterShowcaseUsernames();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const category = (searchParams.get("category") || "").trim().toUpperCase();
    const tier = (searchParams.get("tier") || "").trim().toUpperCase();

    const user = await getAuthenticatedUser().catch(() => null);

    const [allListings, takenProfiles, userOrders] = await Promise.all([
      prisma.premiumUsername.findMany({
        orderBy: [{ isFeatured: "desc" }, { price: "desc" }, { createdAt: "desc" }],
      }),
      prisma.profile.findMany({
        select: { username: true, userId: true },
      }),
      user
        ? prisma.premiumUsernameOrder.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 30,
          })
        : Promise.resolve([]),
    ]);

    const takenMap = new Map(takenProfiles.map((p) => [p.username.toLowerCase(), p.userId]));

    const availableListings = allListings
      .filter((item) => {
        if (item.status !== "AVAILABLE") return false;
        const profileOwner = takenMap.get(item.username.toLowerCase());
        if (profileOwner) return false;
        if (q && !item.username.includes(q)) return false;
        if (category && category !== "ALL" && item.category !== category) return false;
        if (tier && tier !== "ALL" && item.tier !== tier) return false;
        return true;
      })
      .map((item) => ({
        id: item.id,
        username: item.username,
        price: item.price,
        priceUzs: item.priceUzs ?? usdToUzs(item.price),
        tier: item.tier,
        category: item.category,
        isFeatured: item.isFeatured,
        notes: item.notes,
        status: item.status,
      }));

    const soldShowcase = allListings
      .filter((item) => item.status === "SOLD")
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        username: item.username,
        price: item.price,
        priceUzs: item.priceUzs ?? usdToUzs(item.price),
        tier: item.tier,
        category: item.category,
        purchasedAt: item.purchasedAt,
      }));

    const ownedUsernames = user
      ? allListings
          .filter((item) => item.status === "SOLD" && item.ownerId === user.id)
          .map((item) => ({
            id: item.id,
            username: item.username,
            price: item.price,
            priceUzs: item.priceUzs ?? usdToUzs(item.price),
            tier: item.tier,
            category: item.category,
            purchasedAt: item.purchasedAt,
            isActiveProfile: takenMap.get(item.username.toLowerCase()) === user.id,
          }))
      : [];

    return NextResponse.json({
      listings: availableListings,
      soldShowcase,
      ownedUsernames,
      orders: userOrders,
      stripeConfigured: isStripeConfigured(),
    });
  } catch (error) {
    console.error("Load usernames marketplace error:", error);
    return NextResponse.json({ error: "Failed to load username store" }, { status: 500 });
  }
}
