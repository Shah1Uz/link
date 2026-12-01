import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const story = await prisma.story.findFirst({
      where: {
        id,
        profileId: user.profile.id,
      },
    });

    if (!story) {
      return NextResponse.json({ error: "Story topilmadi" }, { status: 404 });
    }

    await prisma.story.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete story error:", error);
    return NextResponse.json({ error: "Story o'chirishda xatolik" }, { status: 500 });
  }
}
