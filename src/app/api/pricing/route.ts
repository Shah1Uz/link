import { NextResponse } from "next/server";
import { getDynamicProPricing } from "@/lib/click";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pricing = await getDynamicProPricing();
    return NextResponse.json(
      { pricing },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public pricing fetch error:", error);
    return NextResponse.json({ error: "Failed to load pricing" }, { status: 500 });
  }
}
