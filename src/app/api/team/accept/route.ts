import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ACTIVE_PROFILE_COOKIE_NAME,
  createActiveProfileToken,
  getAuthenticatedUser,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const acceptSchema = z.object({
  token: z.string().trim().min(6).optional(),
  memberId: z.string().trim().min(3).optional(),
  action: z.enum(["accept", "decline"]).default("accept"),
  switchToProfile: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  try {
    const baseUser = await getAuthenticatedUser({ ignoreWorkspaceSwitch: true });
    if (!baseUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success || (!parsed.data.token && !parsed.data.memberId)) {
      return NextResponse.json({ error: "Invite token or ID is required" }, { status: 400 });
    }

    const { token, memberId, action, switchToProfile } = parsed.data;

    const invite = token
      ? await prisma.profileMember.findUnique({
          where: { inviteToken: token },
          include: { profile: { select: { id: true, username: true, displayName: true } } },
        })
      : await prisma.profileMember.findUnique({
          where: { id: memberId! },
          include: { profile: { select: { id: true, username: true, displayName: true } } },
        });

    if (!invite) {
      return NextResponse.json({ error: "Invitation not found or expired." }, { status: 404 });
    }

    // If accepting by memberId (without secret token), verify email/user ownership strictly
    if (!token) {
      const matchesUser =
        invite.userId === baseUser.id ||
        invite.invitedEmail.toLowerCase() === baseUser.email.toLowerCase();
      if (!matchesUser) {
        return NextResponse.json(
          { error: "This invitation belongs to a different email address." },
          { status: 403 }
        );
      }
    }

    if (action === "decline") {
      await prisma.profileMember.delete({ where: { id: invite.id } });
      return NextResponse.json({ success: true, declined: true });
    }

    const updated = await prisma.profileMember.update({
      where: { id: invite.id },
      data: {
        userId: baseUser.id,
        status: "ACTIVE",
        acceptedAt: new Date(),
      },
    });

    const response = NextResponse.json({
      success: true,
      profileId: invite.profile.id,
      username: invite.profile.username,
      role: updated.role,
    });

    if (switchToProfile) {
      const wsToken = createActiveProfileToken(baseUser.id, invite.profile.id);
      response.cookies.set(ACTIVE_PROFILE_COOKIE_NAME, wsToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 3600,
      });
    }

    return response;
  } catch (error) {
    console.error("POST /api/team/accept error:", error);
    return NextResponse.json({ error: "Failed to process invitation" }, { status: 500 });
  }
}
