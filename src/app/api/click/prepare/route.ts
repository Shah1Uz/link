import { NextRequest, NextResponse } from "next/server";
import { handleClickPrepare, parseClickWebhookBody } from "@/lib/click";

export async function POST(req: NextRequest) {
  try {
    const payload = await parseClickWebhookBody(req);
    const result = await handleClickPrepare(payload);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Click Prepare error:", error);
    return NextResponse.json(
      {
        error: -8,
        error_note: "Internal server error during Click Prepare",
      },
      { status: 200 }
    );
  }
}
