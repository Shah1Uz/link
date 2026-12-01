import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatUrlForHref } from "@/lib/utils";

/**
 * Verifies a locked link challenge (passcode, minimum age, or terms consent)
 * and reveals the destination URL only after validation succeeds.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    const link = await prisma.link.findUnique({
      where: { id },
      include: {
        profile: {
          select: { isPublished: true },
        },
      },
    });

    if (!link || !link.isEnabled || !link.profile?.isPublished) {
      return NextResponse.json({ error: "Havola topilmadi" }, { status: 404 });
    }

    const destinationUrl = formatUrlForHref(link.url, link.icon);
    const lockType = (link.lockType || "none").toLowerCase();

    if (lockType === "none") {
      return NextResponse.json({ unlocked: true, url: destinationUrl });
    }

    if (lockType === "passcode") {
      const provided = typeof body.passcode === "string" ? body.passcode.trim() : "";
      const expected = (link.lockCode || "").trim();
      if (!provided || !expected || provided !== expected) {
        return NextResponse.json(
          { error: "Noto'g'ri parol yoki maxfiy kod!" },
          { status: 403 }
        );
      }
      return NextResponse.json({ unlocked: true, url: destinationUrl });
    }

    if (lockType === "age") {
      const minAge = link.lockMinAge || 18;
      const birthDateRaw = typeof body.birthDate === "string" ? body.birthDate.trim() : "";

      if (!birthDateRaw) {
        return NextResponse.json(
          { error: "Iltimos, tug'ilgan sanangizni kiriting" },
          { status: 400 }
        );
      }

      const birth = new Date(`${birthDateRaw}T00:00:00Z`);
      const now = new Date();
      if (
        Number.isNaN(birth.getTime()) ||
        birth.getUTCFullYear() < 1900 ||
        birth > now
      ) {
        return NextResponse.json(
          { error: "Tug'ilgan sana noto'g'ri kiritilgan" },
          { status: 400 }
        );
      }

      let age = now.getUTCFullYear() - birth.getUTCFullYear();
      const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())
      ) {
        age--;
      }

      if (age < minAge) {
        return NextResponse.json(
          { error: `Ushbu havola faqat ${minAge}+ yoshdagilar uchun ruxsat etilgan.` },
          { status: 403 }
        );
      }

      return NextResponse.json({ unlocked: true, url: destinationUrl });
    }

    if (lockType === "consent") {
      if (body.consentAccepted !== true) {
        return NextResponse.json(
          { error: "Davom etish uchun shartlarga rozilik belgisini qo'ying" },
          { status: 403 }
        );
      }
      return NextResponse.json({ unlocked: true, url: destinationUrl });
    }

    return NextResponse.json({ unlocked: true, url: destinationUrl });
  } catch (error) {
    console.error("Unlock link error:", error);
    return NextResponse.json(
      { error: "Havolani ochishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
