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

    // Ensure view exists whenever user interacts with story
    await prisma.storyView.upsert({
      where: {
        storyId_viewerUserId: {
          storyId: story.id,
          viewerUserId: viewer.id,
        },
      },
      update: {},
      create: {
        storyId: story.id,
        viewerUserId: viewer.id,
      },
    });

    const existingLike = await prisma.storyLike.findUnique({
      where: {
        storyId_userId: {
          storyId: story.id,
          userId: viewer.id,
        },
      },
    });

    let liked = false;
    if (existingLike) {
      await prisma.storyLike.delete({ where: { id: existingLike.id } });
      liked = false;
    } else {
      await prisma.storyLike.create({
        data: {
          storyId: story.id,
          userId: viewer.id,
        },
      });
      liked = true;
    }

    const updated = await fetchSerializedStoryById(story.id, viewer.id, isOwner);
    return NextResponse.json({
      success: true,
      liked,
      story: updated,
    });
  } catch (error) {
    console.error("Story like toggle error:", error);
    return NextResponse.json({ error: "Layk bosishda xatolik" }, { status: 500 });
  }
}
