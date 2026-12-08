import { NextRequest, NextResponse } from "next/server";
import {
  ACTIVE_PROFILE_COOKIE_NAME,
  createActiveProfileToken,
  getAuthenticatedUser,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const baseUser = await getAuthenticatedUser({ ignoreWorkspaceSwitch: true });
    if (!baseUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const targetProfileId =
      typeof body?.profileId === "string" && body.profileId.trim().length > 0
        ? body.profileId.trim()
        : null;

    // Switch back to primary profile
    if (!targetProfileId || targetProfileId === baseUser.profile?.id) {
      const response = NextResponse.json({
        success: true,
        activeProfileId: baseUser.profile?.id || null,
        username: baseUser.profile?.username || null,
        isPrimary: true,
      });
      response.cookies.set(ACTIVE_PROFILE_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
      return response;
    }

    const targetProfile = await prisma.profile.findUnique({
      where: { id: targetProfileId },
      include: { user: { select: { id: true, parentOwnerId: true } } },
    });

    if (!targetProfile || !targetProfile.user) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    let authorized = targetProfile.user.parentOwnerId === baseUser.id;
    if (!authorized) {
      const member = await prisma.profileMember.findFirst({
        where: {
          profileId: targetProfile.id,
          userId: baseUser.id,
          status: "ACTIVE",
        },
        select: { id: true },
      });
      authorized = Boolean(member);
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "You do not have permission to switch to this profile." },
        { status: 403 }
      );
    }

    const token = createActiveProfileToken(baseUser.id, targetProfile.id);
    const response = NextResponse.json({
      success: true,
      activeProfileId: targetProfile.id,
      username: targetProfile.username,
      isPrimary: false,
    });

    response.cookies.set(ACTIVE_PROFILE_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 3600,
    });

    return response;
  } catch (error) {
    console.error("POST /api/workspaces/switch error:", error);
    return NextResponse.json({ error: "Failed to switch profile" }, { status: 500 });
  }
}
