import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  executeAutomationTrigger,
  getInstagramWorkspace,
} from "@/lib/instagram-autodm";

export const dynamic = "force-dynamic";

const simulateSchema = z.object({
  triggerType: z.enum(["COMMENT", "DM_KEYWORD", "STORY_REPLY"]).default("COMMENT"),
  senderUsername: z.string().trim().min(1).max(40).default("aziz_creator"),
  text: z.string().trim().min(1).max(240),
  isFollower: z.boolean().default(false),
  confirmFollowRuleId: z.string().trim().optional().nullable(),
  explicitRuleId: z.string().trim().optional().nullable(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, username: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await request.json();
    const parsed = simulateSchema.parse(body);

    const result = await executeAutomationTrigger({
      profileId: profile.id,
      profileUsername: profile.username,
      triggerType: parsed.triggerType,
      senderUsername: parsed.senderUsername.replace(/^@/, ""),
      text: parsed.text,
      isFollower: parsed.isFollower,
      confirmFollowRuleId: parsed.confirmFollowRuleId || null,
      explicitRuleId: parsed.explicitRuleId || null,
      mode: "simulation",
    });

    const updated = await getInstagramWorkspace(profile.id);

    return NextResponse.json({
      result,
      rules: updated.rules,
      logs: updated.logs,
    });
  } catch (err: any) {
    console.error("Instagram simulate error:", err);
    return NextResponse.json(
      { error: err?.message || "Simulation failed" },
      { status: 400 }
    );
  }
}
