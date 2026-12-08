import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getAuthenticatedUser, type WorkspaceRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]).default("EDITOR"),
});

function getCallerRole(activeUser: Awaited<ReturnType<typeof getAuthenticatedUser>>): WorkspaceRole {
  return activeUser?.activeWorkspace?.role || "OWNER";
}

export async function GET() {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser || !activeUser.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profileId = activeUser.profile.id;
    const callerRole = getCallerRole(activeUser);
    const canManageTeam = callerRole === "OWNER" || callerRole === "ADMIN";

    const [profileWithOwner, members] = await Promise.all([
      prisma.profile.findUnique({
        where: { id: profileId },
        select: {
          id: true,
          username: true,
          displayName: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
              parentOwner: {
                select: { id: true, name: true, email: true, avatar: true },
              },
            },
          },
        },
      }),
      prisma.profileMember.findMany({
        where: { profileId },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          invitedBy: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
    ]);

    const realOwner = profileWithOwner?.user.parentOwner || profileWithOwner?.user;

    return NextResponse.json({
      profile: {
        id: profileId,
        username: activeUser.profile.username,
        displayName: activeUser.profile.displayName,
      },
      callerRole,
      canManageTeam,
      owner: realOwner
        ? {
            id: realOwner.id,
            name: realOwner.name,
            email: realOwner.email,
            avatar: realOwner.avatar,
            role: "OWNER",
          }
        : null,
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        email: m.user?.email || m.invitedEmail,
        name: m.user?.name || null,
        avatar: m.user?.avatar || null,
        role: m.role,
        status: m.status,
        inviteToken: canManageTeam ? m.inviteToken : undefined,
        invitedByName: m.invitedBy?.name || m.invitedBy?.email || null,
        createdAt: m.createdAt.toISOString(),
        acceptedAt: m.acceptedAt?.toISOString() || null,
      })),
    });
  } catch (error) {
    console.error("GET /api/team/members error:", error);
    return NextResponse.json({ error: "Failed to fetch team members" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser || !activeUser.profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const callerRole = getCallerRole(activeUser);
    if (callerRole !== "OWNER" && callerRole !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the profile owner or team admins can invite collaborators." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = inviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email or role" },
        { status: 400 }
      );
    }

    const { email, role } = parsed.data;
    const profileId = activeUser.profile.id;

    // Prevent inviting the profile owner
    const profileOwner = await prisma.profile.findUnique({
      where: { id: profileId },
      select: {
        user: {
          select: {
            email: true,
            parentOwner: { select: { email: true } },
          },
        },
      },
    });
    const ownerEmail = (
      profileOwner?.user.parentOwner?.email ||
      profileOwner?.user.email ||
      ""
    ).toLowerCase();

    if (email === ownerEmail || email === baseUser.email.toLowerCase()) {
      return NextResponse.json(
        { error: "That email already owns or manages this profile." },
        { status: 400 }
      );
    }

    const currentCount = await prisma.profileMember.count({ where: { profileId } });
    const maxMembers = activeUser.subscriptionTier === "FREE" ? 5 : 25;
    if (currentCount >= maxMembers) {
      return NextResponse.json(
        { error: `Team limit of ${maxMembers} collaborators reached for this profile.` },
        { status: 403 }
      );
    }

    const existingMember = await prisma.profileMember.findUnique({
      where: {
        profileId_invitedEmail: {
          profileId,
          invitedEmail: email,
        },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        { error: `${email} has already been invited to this profile.` },
        { status: 409 }
      );
    }

    const existingAccount = await prisma.user.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
        parentOwnerId: null,
      },
      select: { id: true, name: true, avatar: true, email: true },
    });

    const inviteToken = crypto.randomBytes(20).toString("hex");

    const member = await prisma.profileMember.create({
      data: {
        profileId,
        userId: existingAccount?.id || null,
        invitedEmail: email,
        role,
        status: "PENDING",
        inviteToken,
        invitedById: baseUser.id,
      },
    });

    return NextResponse.json(
      {
        member: {
          id: member.id,
          userId: member.userId,
          email: existingAccount?.email || member.invitedEmail,
          name: existingAccount?.name || null,
          avatar: existingAccount?.avatar || null,
          role: member.role,
          status: member.status,
          inviteToken: member.inviteToken,
          createdAt: member.createdAt.toISOString(),
          acceptedAt: null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/team/members error:", error);
    return NextResponse.json({ error: "Failed to invite team member" }, { status: 500 });
  }
}
