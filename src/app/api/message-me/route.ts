import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { isPremiumTier, isValidSecureUrl } from "@/lib/utils";
import { parseMessageMeRules } from "@/lib/message-me";

export const dynamic = "force-dynamic";

const linkRuleSchema = z.object({
  id: z.string().min(1).max(64),
  conditionType: z.enum(["location", "platform", "language"]),
  operator: z.enum(["is", "is_not"]),
  values: z.array(z.string().min(1).max(40)).min(1).max(30),
  action: z.enum(["hide", "change_title"]),
  alternativeTitle: z.string().max(80).optional(),
});

const updateMessageMeSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().trim().min(1).max(80).optional(),
  subtitle: z.string().trim().max(120).nullable().optional(),
  display: z.enum(["classic", "featured"]).optional(),
  thumbnail: z.string().max(400_000).nullable().optional(),
  animation: z
    .enum([
      "none",
      "wiggle",
      "pop",
      "electricity",
      "glitch",
      "scramble",
      "orbit",
      "emoji",
      "shimmer",
    ])
    .optional(),
  prioritize: z.enum(["none", "auto-expand", "redirect"]).optional(),
  redirectUrl: z.string().trim().max(500).nullable().optional(),
  rules: z.array(linkRuleSchema).max(20).optional(),
  promoCompleted: z.boolean().optional(),
  dismissPromo: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        messageMeEnabled: true,
        messageMeTitle: true,
        messageMeSubtitle: true,
        messageMeDisplay: true,
        messageMeThumbnail: true,
        messageMeAnimation: true,
        messageMePrioritize: true,
        messageMeRedirectUrl: true,
        messageMeRulesJson: true,
        messageMePromoCompleted: true,
        messageMePromoDismissedAt: true,
        messageMeClicksCount: true,
        messageMeShortClicksCount: true,
        messageMeLastActiveAt: true,
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [messages, unreadCount, recentClicks, totalSubscribers] = await Promise.all([
      prisma.profileMessage.findMany({
        where: { profileId: profile.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.profileMessage.count({
        where: { profileId: profile.id, isRead: false },
      }),
      prisma.messageMeClick.findMany({
        where: {
          profileId: profile.id,
          createdAt: { gte: sevenDaysAgo },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.subscriber.count({
        where: { profileId: profile.id },
      }),
    ]);

    // Build 7-day daily activity buckets
    const dailyMap = new Map<string, { label: string; profile: number; shortLink: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      dailyMap.set(key, { label, profile: 0, shortLink: 0 });
    }

    const countryCounts = new Map<string, number>();
    const referrerCounts = new Map<string, number>();
    const deviceCounts = { mobile: 0, desktop: 0, tablet: 0 };

    let last7ProfileClicks = 0;
    let last7ShortClicks = 0;

    for (const click of recentClicks) {
      const dayKey = click.createdAt.toISOString().slice(0, 10);
      const bucket = dailyMap.get(dayKey);
      if (click.source === "short_link") {
        last7ShortClicks += 1;
        if (bucket) bucket.shortLink += 1;
      } else {
        last7ProfileClicks += 1;
        if (bucket) bucket.profile += 1;
      }

      if (click.country) {
        const code = click.country.toUpperCase();
        countryCounts.set(code, (countryCounts.get(code) || 0) + 1);
      }

      if (click.referrer) {
        referrerCounts.set(click.referrer, (referrerCounts.get(click.referrer) || 0) + 1);
      }

      const dev = (click.device || "mobile").toLowerCase();
      if (dev === "desktop") deviceCounts.desktop += 1;
      else if (dev === "tablet") deviceCounts.tablet += 1;
      else deviceCounts.mobile += 1;
    }

    const totalRecent = Math.max(recentClicks.length, 0);
    const topLocations = Array.from(countryCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([code, clicks]) => ({
        code,
        clicks,
        rate: totalRecent > 0 ? Math.round((clicks / totalRecent) * 100) : 0,
      }));

    const topReferrers = Array.from(referrerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([source, clicks]) => ({ source, clicks }));

    const deviceTotal = deviceCounts.mobile + deviceCounts.desktop + deviceCounts.tablet;
    const devices = {
      mobile: deviceTotal > 0 ? Math.round((deviceCounts.mobile / deviceTotal) * 100) : 0,
      desktop: deviceTotal > 0 ? Math.round((deviceCounts.desktop / deviceTotal) * 100) : 0,
      tablet: deviceTotal > 0 ? Math.round((deviceCounts.tablet / deviceTotal) * 100) : 0,
    };

    const lifetimeProfile = Math.max(
      0,
      profile.messageMeClicksCount - profile.messageMeShortClicksCount
    );
    const lifetimeShort = profile.messageMeShortClicksCount;
    const lifetimeTotal = profile.messageMeClicksCount;
    const last7Total = last7ProfileClicks + last7ShortClicks;

    const lastMessageAt = messages[0]?.createdAt?.toISOString() || null;
    const conversionCtr =
      lifetimeTotal > 0 ? Math.min(100, Math.round((messages.length / lifetimeTotal) * 100)) : 0;

    return NextResponse.json({
      config: {
        enabled: Boolean(profile.messageMeEnabled),
        title: profile.messageMeTitle || "Message me",
        subtitle: profile.messageMeSubtitle || "Let's chat!",
        display: (profile.messageMeDisplay === "featured" ? "featured" : "classic") as
          | "classic"
          | "featured",
        thumbnail: profile.messageMeThumbnail || null,
        animation: profile.messageMeAnimation || "none",
        prioritize: profile.messageMePrioritize || "none",
        redirectUrl: profile.messageMeRedirectUrl || null,
        rules: parseMessageMeRules(profile.messageMeRulesJson),
        promoCompleted: Boolean(profile.messageMePromoCompleted),
        promoDismissedAt: profile.messageMePromoDismissedAt?.toISOString() || null,
        clicksCount: lifetimeTotal,
        shortClicksCount: lifetimeShort,
        lastActiveAt: profile.messageMeLastActiveAt?.toISOString() || null,
      },
      messages,
      unreadCount,
      insights: {
        clicks: {
          total: { lifetime: lifetimeTotal, last7Days: last7Total },
          onProfile: { lifetime: lifetimeProfile, last7Days: last7ProfileClicks },
          shortLink: { lifetime: lifetimeShort, last7Days: last7ShortClicks },
        },
        dailyActivity: Array.from(dailyMap.values()),
        topReferrers,
        topLocations,
        devices,
        subscribers: {
          lastMessageAt,
          totalSubscribers,
          messagesReceived: messages.length,
          conversionCtr,
        },
      },
    });
  } catch (error) {
    console.error("MessageMe GET error:", error);
    return NextResponse.json(
      { error: "Failed to load Message me settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateMessageMeSchema.parse(body);
    const isPro = isPremiumTier(user.subscriptionTier);

    // Server-side PRO gating for visitor targeting rules (matching Screenshot 14)
    if (parsed.rules && parsed.rules.length > 0 && !isPro) {
      return NextResponse.json(
        {
          error: "Upgrade to BioSpace PRO to save visitor targeting rules.",
          requiresPro: true,
        },
        { status: 403 }
      );
    }

    if (
      parsed.redirectUrl &&
      parsed.redirectUrl.length > 0 &&
      !isValidSecureUrl(parsed.redirectUrl)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid https:// redirect URL" },
        { status: 400 }
      );
    }

    const updateData: Record<string, any> = {
      messageMeLastActiveAt: new Date(),
    };

    if (parsed.enabled !== undefined) {
      updateData.messageMeEnabled = parsed.enabled;
      if (parsed.enabled) {
        // Once enabled/set up, permanently mark 5-day promo completed so it NEVER reappears
        updateData.messageMePromoCompleted = true;
      }
    }
    if (parsed.title !== undefined) updateData.messageMeTitle = parsed.title;
    if (parsed.subtitle !== undefined) updateData.messageMeSubtitle = parsed.subtitle;
    if (parsed.display !== undefined) updateData.messageMeDisplay = parsed.display;
    if (parsed.thumbnail !== undefined) updateData.messageMeThumbnail = parsed.thumbnail;
    if (parsed.animation !== undefined) updateData.messageMeAnimation = parsed.animation;
    if (parsed.prioritize !== undefined) updateData.messageMePrioritize = parsed.prioritize;
    if (parsed.redirectUrl !== undefined) {
      updateData.messageMeRedirectUrl = parsed.redirectUrl || null;
    }
    if (parsed.rules !== undefined) {
      updateData.messageMeRulesJson = JSON.stringify(parsed.rules);
    }
    if (parsed.promoCompleted !== undefined) {
      updateData.messageMePromoCompleted = parsed.promoCompleted;
    }
    if (parsed.dismissPromo) {
      updateData.messageMePromoDismissedAt = new Date();
    }

    const updated = await prisma.profile.update({
      where: { userId: user.id },
      data: updateData,
      select: {
        messageMeEnabled: true,
        messageMeTitle: true,
        messageMeSubtitle: true,
        messageMeDisplay: true,
        messageMeThumbnail: true,
        messageMeAnimation: true,
        messageMePrioritize: true,
        messageMeRedirectUrl: true,
        messageMeRulesJson: true,
        messageMePromoCompleted: true,
        messageMePromoDismissedAt: true,
        messageMeClicksCount: true,
        messageMeShortClicksCount: true,
        messageMeLastActiveAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      config: {
        enabled: Boolean(updated.messageMeEnabled),
        title: updated.messageMeTitle,
        subtitle: updated.messageMeSubtitle || "Let's chat!",
        display: updated.messageMeDisplay === "featured" ? "featured" : "classic",
        thumbnail: updated.messageMeThumbnail || null,
        animation: updated.messageMeAnimation || "none",
        prioritize: updated.messageMePrioritize || "none",
        redirectUrl: updated.messageMeRedirectUrl || null,
        rules: parseMessageMeRules(updated.messageMeRulesJson),
        promoCompleted: Boolean(updated.messageMePromoCompleted),
        promoDismissedAt: updated.messageMePromoDismissedAt?.toISOString() || null,
        clicksCount: updated.messageMeClicksCount,
        shortClicksCount: updated.messageMeShortClicksCount,
        lastActiveAt: updated.messageMeLastActiveAt?.toISOString() || null,
      },
    });
  } catch (error: any) {
    console.error("MessageMe PUT error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update Message me settings" },
      { status: 400 }
    );
  }
}
