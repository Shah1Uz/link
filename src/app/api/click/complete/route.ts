import { NextRequest, NextResponse } from "next/server";
import { handleClickComplete, parseClickWebhookBody } from "@/lib/click";

export async function POST(req: NextRequest) {
  try {
    const payload = await parseClickWebhookBody(req);
    const result = await handleClickComplete(payload);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Click Complete error:", error);
    return NextResponse.json(
      {
        error: -8,
        error_note: "Internal server error during Click Complete",
      },
      { status: 200 }
    );
  }
}
