import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ACTIVE_PROFILE_COOKIE_NAME, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateRoleSchema = z.object({
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const activeUser = await getAuthenticatedUser();
    if (!activeUser || !activeUser.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const callerRole = activeUser.activeWorkspace?.role || "OWNER";
    if (callerRole !== "OWNER" && callerRole !== "ADMIN") {
      return NextResponse.json(
        { error: "Only owners and admins can change roles." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = updateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const member = await prisma.profileMember.findFirst({
      where: { id, profileId: activeUser.profile.id },
    });

    if (!member) {
      return NextResponse.json({ error: "Team member not found" }, { status: 404 });
    }

    const updated = await prisma.profileMember.update({
      where: { id: member.id },
      data: { role: parsed.data.role },
    });

    return NextResponse.json({
      member: {
        id: updated.id,
        role: updated.role,
        status: updated.status,
      },
    });
  } catch (error) {
    console.error("PATCH /api/team/members/[id] error:", error);
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser || !activeUser.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const member = await prisma.profileMember.findUnique({
      where: { id },
    });

    if (!member) {
      return NextResponse.json({ error: "Team member not found" }, { status: 404 });
    }

    const isSelfLeaving =
      member.userId === baseUser.id ||
      member.invitedEmail.toLowerCase() === baseUser.email.toLowerCase();

    const callerRole = activeUser.activeWorkspace?.role || "OWNER";
    const isManagerOfActiveProfile =
      member.profileId === activeUser.profile.id &&
      (callerRole === "OWNER" || callerRole === "ADMIN");

    if (!isSelfLeaving && !isManagerOfActiveProfile) {
      return NextResponse.json(
        { error: "You do not have permission to remove this team member." },
        { status: 403 }
      );
    }

    await prisma.profileMember.delete({ where: { id: member.id } });

    const response = NextResponse.json({ success: true, removedId: id });
    if (isSelfLeaving && activeUser.profile.id === member.profileId) {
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
    console.error("DELETE /api/team/members/[id] error:", error);
    return NextResponse.json({ error: "Failed to remove member" }, { status: 500 });
  }
}
