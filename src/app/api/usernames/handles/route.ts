import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  claimExtraProAlias,
  getUserHandlePortfolio,
  swapPrimaryWithExtraHandle,
} from "@/lib/username-handles";

const handleActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CLAIM_EXTRA"),
    username: z.string().min(2).max(30),
  }),
  z.object({
    action: z.literal("SWAP_PRIMARY"),
    handleId: z.string().min(1),
  }),
  z.object({
    action: z.literal("TOGGLE_ATTACHED"),
    handleId: z.string().min(1),
    isAttached: z.boolean(),
  }),
  z.object({
    action: z.literal("TOGGLE_SHOW_SECONDARY"),
    showSecondaryUsernames: z.boolean(),
  }),
]);

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Avtorizatsiya talab qilinadi" }, { status: 401 });
    }

    const portfolio = await getUserHandlePortfolio(user.id);
    return NextResponse.json({ portfolio });
  } catch (error: any) {
    console.error("Get user handles error:", error);
    return NextResponse.json(
      { error: error?.message || "Username slotlarini yuklashda xatolik" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Tizimga kiring" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = handleActionSchema.parse(body);

    if (parsed.action === "CLAIM_EXTRA") {
      const handle = await claimExtraProAlias(user.id, parsed.username);
      const portfolio = await getUserHandlePortfolio(user.id);
      return NextResponse.json({
        success: true,
        handle,
        portfolio,
        message: `"@${handle.username}" qo'shimcha username slotiga ulandi!`,
      });
    }

    if (parsed.action === "SWAP_PRIMARY") {
      const result = await swapPrimaryWithExtraHandle(user.id, parsed.handleId);
      const portfolio = await getUserHandlePortfolio(user.id);
      return NextResponse.json({
        success: true,
        ...result,
        portfolio,
        message: `"@${result.primaryUsername}" endi asosiy username bo'ldi!`,
      });
    }

    if (parsed.action === "TOGGLE_ATTACHED") {
      const handle = await prisma.userHandle.findFirst({
        where: { id: parsed.handleId, userId: user.id },
        include: {
          auctions: {
            where: { status: { in: ["ACTIVE", "AWAITING_PAYMENT"] } },
            take: 1,
          },
        },
      });
      if (!handle) {
        return NextResponse.json({ error: "Username topilmadi" }, { status: 404 });
      }
      if (parsed.isAttached && handle.auctions.length > 0) {
        return NextResponse.json(
          { error: "Auksiondagi username'ni auksion tugaguncha ulab bo'lmaydi" },
          { status: 400 }
        );
      }

      await prisma.userHandle.update({
        where: { id: handle.id },
        data: { isAttached: parsed.isAttached },
      });

      const portfolio = await getUserHandlePortfolio(user.id);
      return NextResponse.json({
        success: true,
        portfolio,
        message: parsed.isAttached
          ? `"@${handle.username}" profilingizga yo'naltirildi`
          : `"@${handle.username}" vaqtincha uzildi`,
      });
    }

    if (parsed.action === "TOGGLE_SHOW_SECONDARY") {
      await prisma.profile.update({
        where: { userId: user.id },
        data: { showSecondaryUsernames: parsed.showSecondaryUsernames },
      });
      const portfolio = await getUserHandlePortfolio(user.id);
      return NextResponse.json({
        success: true,
        portfolio,
        message: parsed.showSecondaryUsernames
          ? "Qo'shimcha usernamelar profilda ko'rsatiladi"
          : "Qo'shimcha usernamelar profilda yashirildi",
      });
    }

    return NextResponse.json({ error: "Noto'g'ri amal" }, { status: 400 });
  } catch (error: any) {
    const zodMsg = error?.issues?.[0]?.message || error?.errors?.[0]?.message;
    return NextResponse.json(
      { error: zodMsg || error?.message || "Amalni bajarib bo'lmadi" },
      { status: 400 }
    );
  }
}
