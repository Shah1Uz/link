import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildVCardString, sanitizeVCardFilename } from "@/lib/vcard";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const exchange = await prisma.contactExchange.findFirst({
      where: {
        id,
        recipientProfileId: user.profile.id,
      },
    });

    if (!exchange) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    const socials: Array<{ platform: string; url: string; handle?: string | null }> = [];
    if (exchange.senderTelegram) {
      const handle = exchange.senderTelegram.replace(/^@/, "");
      socials.push({
        platform: "telegram",
        handle,
        url: `https://t.me/${handle}`,
      });
    }
    if (exchange.senderInstagram) {
      const handle = exchange.senderInstagram.replace(/^@/, "");
      socials.push({
        platform: "instagram",
        handle,
        url: `https://instagram.com/${handle}`,
      });
    }

    const vcard = buildVCardString({
      fullName: exchange.senderName,
      username: exchange.senderUsername,
      bio: exchange.senderBio,
      phone: exchange.senderPhone,
      email: exchange.senderEmail,
      bioUrl: exchange.senderBioUrl,
      socials,
      note: exchange.note,
    });

    const filename = sanitizeVCardFilename(exchange.senderUsername || exchange.senderName);

    return new NextResponse(vcard, {
      status: 200,
      headers: {
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/vcard/exchange/[id] error:", error);
    return NextResponse.json({ error: "Failed to build contact card" }, { status: 500 });
  }
}
