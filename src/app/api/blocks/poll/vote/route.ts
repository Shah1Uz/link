import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const voteSchema = z.object({
  profileId: z.string().min(1),
  optionId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { profileId, optionId } = voteSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, isPublished: true, pollEnabled: true },
    });

    if (!profile || !profile.isPublished || !profile.pollEnabled) {
      return NextResponse.json({ error: "Poll is not active" }, { status: 404 });
    }

    const updated = await prisma.pollOption.updateMany({
      where: { id: optionId, profileId },
      data: { votesCount: { increment: 1 } },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: "Poll option not found" }, { status: 404 });
    }

    const options = await prisma.pollOption.findMany({
      where: { profileId },
      orderBy: { position: "asc" },
      select: { id: true, label: true, votesCount: true },
    });

    return NextResponse.json({ success: true, options });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to submit vote" },
      { status: 400 }
    );
  }
}
