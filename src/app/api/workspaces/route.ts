import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import {
  ACTIVE_PROFILE_COOKIE_NAME,
  createActiveProfileToken,
  getAccessibleWorkspacesForUser,
  getAuthenticatedUser,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isReservedUsername } from "@/lib/validations";

const createWorkspaceSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(/^[a-z0-9_-]+$/, "Only lowercase letters, numbers, underscores and hyphens"),
  displayName: z.string().trim().min(1, "Display name is required").max(80),
  bio: z.string().trim().max(300).optional().default(""),
  category: z.string().trim().max(40).optional().default("CREATOR"),
  cloneTheme: z.boolean().optional().default(true),
  switchAfterCreate: z.boolean().optional().default(true),
});

export async function GET() {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [workspaces, pendingInvites] = await Promise.all([
      getAccessibleWorkspacesForUser(baseUser.id),
      prisma.profileMember.findMany({
        where: {
          status: "PENDING",
          OR: [
            { userId: baseUser.id },
            { invitedEmail: baseUser.email.toLowerCase() },
          ],
        },
        orderBy: { createdAt: "desc" },
        include: {
          profile: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
            },
          },
          invitedBy: {
            select: { name: true, email: true },
          },
        },
      }),
    ]);

    const ownedCount = workspaces.filter((w) => !w.isSharedTeam).length;
    const maxOwnedProfiles = baseUser.subscriptionTier === "FREE" ? 5 : 25;

    return NextResponse.json({
      activeProfileId: activeUser.profile?.id || null,
      activeWorkspace: activeUser.activeWorkspace || null,
      workspaces,
      pendingInvites: pendingInvites.map((inv) => ({
        id: inv.id,
        profileId: inv.profileId,
        username: inv.profile.username,
        displayName: inv.profile.displayName,
        avatarUrl: inv.profile.avatarUrl,
        role: inv.role,
        inviteToken: inv.inviteToken,
        invitedByName: inv.invitedBy?.name || inv.invitedBy?.email || "BioSpace Creator",
        createdAt: inv.createdAt.toISOString(),
      })),
      limits: {
        ownedCount,
        maxOwnedProfiles,
        canCreateMore: ownedCount < maxOwnedProfiles,
      },
    });
  } catch (error) {
    console.error("GET /api/workspaces error:", error);
    return NextResponse.json({ error: "Failed to load workspaces" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const [baseUser, activeUser] = await Promise.all([
      getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
      getAuthenticatedUser(),
    ]);

    if (!baseUser || !activeUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { username, displayName, bio, category, cloneTheme, switchAfterCreate } = parsed.data;

    if (isReservedUsername(username)) {
      return NextResponse.json(
        { error: `Username "@${username}" is reserved. Please choose another.` },
        { status: 400 }
      );
    }

    const existingSubCount = await prisma.user.count({
      where: { parentOwnerId: baseUser.id },
    });
    const ownedCount = existingSubCount + 1;
    const maxOwnedProfiles = baseUser.subscriptionTier === "FREE" ? 5 : 25;

    if (ownedCount >= maxOwnedProfiles) {
      return NextResponse.json(
        {
          error: `You have reached the limit of ${maxOwnedProfiles} BioSpace profiles on your plan.`,
        },
        { status: 403 }
      );
    }

    const [takenProfile, takenHandle] = await Promise.all([
      prisma.profile.findUnique({ where: { username }, select: { id: true } }),
      prisma.userHandle.findUnique({ where: { username }, select: { id: true } }),
    ]);

    if (takenProfile || takenHandle) {
      return NextResponse.json(
        { error: `Username "@${username}" is already taken.` },
        { status: 409 }
      );
    }

    let sourceTheme: {
      backgroundColor: string;
      backgroundType: string;
      backgroundGradient: string | null;
      buttonStyle: string;
      buttonColor: string;
      buttonTextColor: string;
      buttonBorderColor: string | null;
      buttonRadius: string;
      fontHeading: string;
      fontBody: string;
      textColor: string;
      accentColor: string;
      showBranding: boolean;
    } | null = null;

    if (cloneTheme && activeUser.profile?.id) {
      sourceTheme = await prisma.theme.findUnique({
        where: { profileId: activeUser.profile.id },
        select: {
          backgroundColor: true,
          backgroundType: true,
          backgroundGradient: true,
          buttonStyle: true,
          buttonColor: true,
          buttonTextColor: true,
          buttonBorderColor: true,
          buttonRadius: true,
          fontHeading: true,
          fontBody: true,
          textColor: true,
          accentColor: true,
          showBranding: true,
        },
      });
    }

    const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 16);

    const createdSubUser = await prisma.user.create({
      data: {
        clerkId: `subprofile_${suffix}`,
        email: `subprofile+${suffix}@internal.biospace.app`,
        name: displayName,
        avatar: baseUser.avatar,
        role: "USER",
        subscriptionTier: baseUser.subscriptionTier,
        parentOwnerId: baseUser.id,
        profile: {
          create: {
            username,
            displayName,
            bio: bio || `Welcome to @${username} on BioSpace!`,
            avatarUrl:
              baseUser.avatar ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
            category: category || "CREATOR",
            isPublished: true,
            theme: {
              create: sourceTheme
                ? {
                    backgroundColor: sourceTheme.backgroundColor,
                    backgroundType: sourceTheme.backgroundType,
                    backgroundGradient: sourceTheme.backgroundGradient,
                    buttonStyle: sourceTheme.buttonStyle,
                    buttonColor: sourceTheme.buttonColor,
                    buttonTextColor: sourceTheme.buttonTextColor,
                    buttonBorderColor: sourceTheme.buttonBorderColor,
                    buttonRadius: sourceTheme.buttonRadius,
                    fontHeading: sourceTheme.fontHeading,
                    fontBody: sourceTheme.fontBody,
                    textColor: sourceTheme.textColor,
                    accentColor: sourceTheme.accentColor,
                    showBranding: sourceTheme.showBranding,
                  }
                : {
                    backgroundColor: "#0d1117",
                    backgroundType: "gradient",
                    backgroundGradient:
                      "linear-gradient(135deg, #0d1117 0%, #161b22 50%, #064e3b 100%)",
                    buttonStyle: "filled",
                    buttonColor: "#10b981",
                    buttonTextColor: "#042f2e",
                    buttonBorderColor: "#34d399",
                    buttonRadius: "16px",
                    fontHeading: "Plus Jakarta Sans",
                    textColor: "#f0fdf4",
                    accentColor: "#10b981",
                    showBranding: baseUser.subscriptionTier === "FREE",
                  },
            },
          },
        },
      },
      include: {
        profile: true,
      },
    });

    const newProfile = createdSubUser.profile!;

    const response = NextResponse.json(
      {
        profile: {
          profileId: newProfile.id,
          username: newProfile.username,
          displayName: newProfile.displayName,
          avatarUrl: newProfile.avatarUrl,
          category: newProfile.category,
          isPublished: newProfile.isPublished,
          role: "OWNER",
          isPrimary: false,
          isSharedTeam: false,
        },
        switched: switchAfterCreate,
      },
      { status: 201 }
    );

    if (switchAfterCreate) {
      const token = createActiveProfileToken(baseUser.id, newProfile.id);
      response.cookies.set(ACTIVE_PROFILE_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 3600,
      });
    }

    return response;
  } catch (error) {
    console.error("POST /api/workspaces error:", error);
    return NextResponse.json({ error: "Failed to create profile" }, { status: 500 });
  }
}
