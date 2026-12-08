import { NextRequest, NextResponse } from "next/server";
import { ACTIVE_PROFILE_COOKIE_NAME, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ profileId: string }> }
) {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { profileId } = await context.params;
    if (!profileId) {
      return NextResponse.json({ error: "Profile ID is required" }, { status: 400 });
    }

    if (baseUser.profile?.id === profileId) {
      return NextResponse.json(
        { error: "You cannot delete your primary BioSpace profile from here." },
        { status: 400 }
      );
    }

    const targetProfile = await prisma.profile.findUnique({
      where: { id: profileId },
      include: { user: { select: { id: true, parentOwnerId: true } } },
    });

    if (!targetProfile || !targetProfile.user) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    if (targetProfile.user.parentOwnerId !== baseUser.id) {
      return NextResponse.json(
        { error: "Only the owner of this secondary profile can delete it." },
        { status: 403 }
      );
    }

    await prisma.user.delete({
      where: { id: targetProfile.user.id },
    });

    const response = NextResponse.json({
      success: true,
      deletedProfileId: profileId,
      switchedBackToPrimary: activeUser.profile?.id === profileId,
    });

    if (activeUser.profile?.id === profileId) {
      response.cookies.set(ACTIVE_PROFILE_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
    }

    return response;
  } catch (error) {
    console.error("DELETE /api/workspaces/[profileId] error:", error);
    return NextResponse.json({ error: "Failed to delete profile" }, { status: 500 });
  }
}
