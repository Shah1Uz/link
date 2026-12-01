import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFullyRegisteredViewer, fetchSerializedStoryById } from "@/lib/stories";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await getFullyRegisteredViewer();
    if (!authResult.ok) {
      return NextResponse.json(
        { error: authResult.error, code: authResult.code },
        { status: authResult.status }
      );
    }

    const viewer = authResult.user;
    const { id } = await params;

    const story = await prisma.story.findUnique({
      where: { id },
      include: {
        profile: { select: { userId: true, isPublished: true } },
      },
    });

    const isOwner = Boolean(story && story.profile.userId === viewer.id);
    if (!story || story.expiresAt <= new Date() || (!story.profile.isPublished && !isOwner)) {
      return NextResponse.json({ error: "Story muddati tugagan yoki topilmadi" }, { status: 404 });
    }

    await prisma.storyView.upsert({
      where: {
        storyId_viewerUserId: {
          storyId: story.id,
          viewerUserId: viewer.id,
        },
      },
      update: {
        viewedAt: new Date(),
      },
      create: {
        storyId: story.id,
        viewerUserId: viewer.id,
      },
    });

    const updated = await fetchSerializedStoryById(story.id, viewer.id, isOwner);
    return NextResponse.json({
      success: true,
      story: updated,
    });
  } catch (error) {
    console.error("Story view record error:", error);
    return NextResponse.json({ error: "Story ko'rishni qayd etishda xatolik" }, { status: 500 });
  }
}
