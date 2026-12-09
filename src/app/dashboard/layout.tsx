import React from "react";
import { redirect } from "next/navigation";
import {
  getAuthenticatedUser,
  getAccessibleWorkspacesForUser,
  ensureUserProfile,
  isEmailInAdminAllowlist,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardProvider } from "@/context/dashboard-context";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { DashboardPreviewPanel } from "@/components/dashboard/dashboard-preview-panel";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { ClerkProfileAutoSync } from "@/components/auth/clerk-auto-sync";
import { DashboardTourWrapper } from "@/components/dashboard/dashboard-tour-wrapper";
import { MessageMePromoModal } from "@/components/dashboard/message-me-promo-modal";
import { DonationGiftAutoWatcher } from "@/components/dashboard/donation-gift-claim-modal";
import { ImpersonationBanner } from "@/components/dashboard/impersonation-banner";
import { WorkspaceBanner } from "@/components/dashboard/workspace-banner";
import { serializePublicMediaItem } from "@/lib/media-gallery";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Fetch full user profile, theme, links, collections
  let profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    include: {
      user: { select: { createdAt: true } },
      theme: true,
      links: {
        orderBy: [{ isPinned: "desc" }, { position: "asc" }],
      },
      collections: {
        orderBy: { position: "asc" },
      },
      mediaItems: {
        orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      },
      socialAccounts: {
        orderBy: [{ position: "asc" }, { connectedAt: "asc" }],
      },
      _count: {
        select: {
          exclusivePhotos: true,
        },
      },
    },
  });

  // If user has no profile yet, safely create a default profile so dashboard never crashes
  if (!profile) {
    const userWithProfile = await ensureUserProfile(user);
    if (userWithProfile?.id) {
      profile = await prisma.profile.findUnique({
        where: { userId: userWithProfile.id },
        include: {
          user: { select: { createdAt: true } },
          theme: true,
          links: {
            orderBy: [{ isPinned: "desc" }, { position: "asc" }],
          },
          collections: {
            orderBy: { position: "asc" },
          },
          mediaItems: {
            orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          },
          socialAccounts: {
            orderBy: [{ position: "asc" }, { connectedAt: "asc" }],
          },
          _count: {
            select: {
              exclusivePhotos: true,
            },
          },
        },
      });
    }
  }

  const actingUserId = user.activeWorkspace?.actingUserId || user.id;
  const actingEmail = user.activeWorkspace?.actingUserEmail || user.email;

  const workspaces = await getAccessibleWorkspacesForUser(actingUserId);

  const isAdmin = Boolean(
    user.role === "SUPER_ADMIN" ||
    user.role === "ADMIN" ||
    actingEmail.toLowerCase() === "shahuztech@gmail.com" ||
    isEmailInAdminAllowlist(actingEmail)
  );

  return (
    <DashboardProvider
      initialProfile={profile as any}
      initialTheme={profile?.theme as any}
      initialLinks={(profile?.links as any) || []}
      initialCollections={(profile?.collections as any) || []}
      initialMediaItems={((profile?.mediaItems as any) || []).map(serializePublicMediaItem)}
      initialSocialAccounts={(profile?.socialAccounts as any) || []}
      initialWorkspaces={workspaces}
      initialActiveWorkspace={user.activeWorkspace || null}
      initialTier={user.subscriptionTier as "FREE" | "PRO"}
      isAdmin={isAdmin}
      userEmail={actingEmail}
      userRole={user.role}
      userCreatedAt={(profile?.user?.createdAt || profile?.createdAt)?.toISOString()}
      impersonatedBy={user.impersonatedBy || null}
    >
      <ClerkProfileAutoSync />
      <DashboardTourWrapper />
      <MessageMePromoModal />
      <DonationGiftAutoWatcher />
      <div className="relative flex min-h-screen w-full max-w-full overflow-x-hidden bg-[#f3f3f1] dark:bg-[#0d1018]">
        {/* Left Sidebar */}
        <DashboardSidebar />

        {/* Center Main Editing Area */}
        <div className="relative z-10 flex min-w-0 w-full max-w-full flex-1 flex-col overflow-x-hidden">
          <ImpersonationBanner />
          <WorkspaceBanner />
          <main className="flex-1 min-w-0 w-full max-w-full overflow-x-clip pb-28 lg:pb-16">{children}</main>
        </div>

        {/* Right Live Phone Mockup Preview Panel */}
        <DashboardPreviewPanel />

        {/* Mobile Bottom Navigation Bar */}
        <DashboardMobileNav />
      </div>
    </DashboardProvider>
  );
}
