import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { checkUsernameMarketplaceStatus } from "@/lib/premium-usernames";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = (searchParams.get("username") || "").trim().toLowerCase();

    if (!username) {
      return NextResponse.json({
        available: false,
        isPremium: false,
        ownedByUser: false,
        price: 0,
        priceUzs: 0,
        tier: null,
        category: null,
        message: "Username kiriting",
      });
    }

    const user = await getAuthenticatedUser().catch(() => null);
    const status = await checkUsernameMarketplaceStatus(username, user?.id || null, {
      trackDemand: true,
    });

    return NextResponse.json(status);
  } catch (error) {
    console.error("Check username error:", error);
    return NextResponse.json(
      {
        available: false,
        isPremium: false,
        ownedByUser: false,
        price: 0,
        priceUzs: 0,
        message: "Username tekshirishda xatolik",
      },
      { status: 500 }
    );
  }
}
