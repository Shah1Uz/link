import { NextRequest, NextResponse } from "next/server";
import {
  getClickConfig,
  handleClickComplete,
  handleClickPrepare,
  parseClickWebhookBody,
} from "@/lib/click";

export async function GET() {
  const cfg = getClickConfig();
  return NextResponse.json({
    ok: true,
    service: "BioSpace Click.uz Merchant Shop API",
    configured: cfg.configured,
    endpoints: {
      prepare: "/api/click/prepare",
      complete: "/api/click/complete",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const payload = await parseClickWebhookBody(req);
    if (payload.action === 0) {
      return NextResponse.json(await handleClickPrepare(payload), { status: 200 });
    }
    if (payload.action === 1) {
      return NextResponse.json(await handleClickComplete(payload), { status: 200 });
    }
    return NextResponse.json(
      {
        click_trans_id: payload.click_trans_id || "",
        merchant_trans_id: payload.merchant_trans_id || "",
        error: -3,
        error_note: "Action not found",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Click unified webhook error:", error);
    return NextResponse.json(
      {
        error: -8,
        error_note: "Error in request from click",
      },
      { status: 200 }
    );
  }
}
