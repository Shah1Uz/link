import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { linkSchema } from "@/lib/validations";
import { detectPlatformFromUrl, formatUrlForHref, isPremiumTier } from "@/lib/utils";
import { parseMessageMeRules } from "@/lib/message-me";

// GET single link + real per-link Insights analytics
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, username: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const link = await prisma.link.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!link) {
      return NextResponse.json({ error: "Link not found or access denied" }, { status: 404 });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [recentClicks, totalSubscribers] = await Promise.all([
      prisma.linkClick.findMany({
        where: {
          linkId: link.id,
          createdAt: { gte: sevenDaysAgo },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.subscriber.count({
        where: { profileId: profile.id },
      }),
    ]);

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

    const totalRecent = recentClicks.length;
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

    const lifetimeTotal = link.clicksCount;
    const lifetimeShort = link.shortClicksCount || 0;
    const lifetimeProfile = Math.max(0, lifetimeTotal - lifetimeShort);

    return NextResponse.json({
      link: {
        ...link,
        rules: parseMessageMeRules(link.rulesJson),
      },
      insights: {
        clicks: {
          total: { lifetime: lifetimeTotal, last7Days: last7ProfileClicks + last7ShortClicks },
          onProfile: { lifetime: lifetimeProfile, last7Days: last7ProfileClicks },
          shortLink: { lifetime: lifetimeShort, last7Days: last7ShortClicks },
        },
        dailyActivity: Array.from(dailyMap.values()),
        topReferrers,
        topLocations,
        devices,
        subscribers: {
          totalSubscribers,
          lastClickAt: recentClicks[recentClicks.length - 1]?.createdAt?.toISOString() || null,
        },
      },
    });
  } catch (error) {
    console.error("GET single link error:", error);
    return NextResponse.json({ error: "Failed to load link" }, { status: 500 });
  }
}

// PATCH update link (Details + Power-ups: Animate, Prioritize, Rules)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    // Verify ownership
    const link = await prisma.link.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!link) return NextResponse.json({ error: "Link not found or access denied" }, { status: 404 });

    const body = await request.json();
    const validated = linkSchema.partial().parse(body);
    const isPro = isPremiumTier(user.subscriptionTier);

    // PRO gating for Lock, Power-up Rules, and Prioritize Redirect/Auto-expand
    if (validated.lockType && validated.lockType !== "none" && !isPro) {
      return NextResponse.json(
        {
          error: "Havolani qulflash (Link Lock) faqat PRO foydalanuvchilar uchun!",
          requiresPro: true,
        },
        { status: 403 }
      );
    }

    if (validated.rulesJson) {
      const parsedRules = parseMessageMeRules(validated.rulesJson);
      if (parsedRules.length > 0 && !isPro) {
        return NextResponse.json(
          {
            error: "Upgrade to BioSpace PRO to save visitor targeting rules.",
            requiresPro: true,
          },
          { status: 403 }
        );
      }
    }

    const nextLockType = validated.lockType ?? link.lockType;
    const nextLockCode =
      validated.lockCode !== undefined ? validated.lockCode?.trim() || null : link.lockCode;

    if (nextLockType === "passcode" && !nextLockCode) {
      return NextResponse.json(
        { error: "Parol bilan qulflash uchun maxfiy kod kiriting" },
        { status: 400 }
      );
    }

    const updateData: any = { ...validated };
    if (validated.lockCode !== undefined || validated.lockType !== undefined) {
      updateData.lockCode = nextLockType === "passcode" ? nextLockCode : null;
    }
    if (validated.lockMessage !== undefined) {
      updateData.lockMessage = validated.lockMessage?.trim() || null;
    }
    if (validated.rulesJson !== undefined) {
      updateData.rulesJson = validated.rulesJson
        ? JSON.stringify(parseMessageMeRules(validated.rulesJson))
        : null;
    }
    if (validated.url) {
      if (!validated.icon) {
        updateData.icon = detectPlatformFromUrl(validated.url);
      }
      updateData.url = formatUrlForHref(validated.url, updateData.icon || validated.icon);
    }
    if (validated.scheduledStart !== undefined) {
      updateData.scheduledStart = validated.scheduledStart ? new Date(validated.scheduledStart) : null;
    }
    if (validated.scheduledEnd !== undefined) {
      updateData.scheduledEnd = validated.scheduledEnd ? new Date(validated.scheduledEnd) : null;
    }

    const activateAnimation = Boolean(validated.animation && validated.animation !== "none");
    const activatePrioritize = Boolean(
      validated.prioritizeMode && validated.prioritizeMode !== "none"
    );

    const updatedLink = await prisma.$transaction(async (tx) => {
      // Linktree rule: only one link can be animated at a time
      if (activateAnimation) {
        await tx.link.updateMany({
          where: { profileId: profile.id, id: { not: id } },
          data: { animation: "none" },
        });
      }
      // Linktree rule: only one link can be prioritized at a time
      if (activatePrioritize) {
        await tx.link.updateMany({
          where: { profileId: profile.id, id: { not: id } },
          data: { prioritizeMode: "none" },
        });
      }
      return tx.link.update({
        where: { id },
        data: updateData,
      });
    });

    return NextResponse.json({
      link: {
        ...updatedLink,
        rules: parseMessageMeRules(updatedLink.rulesJson),
      },
      priorityClearedOthers: activateAnimation || activatePrioritize,
    });
  } catch (error: any) {
    if (error instanceof ZodError) {
      const msg = error.issues.map((i) => i.message).join(". ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to update link" }, { status: 400 });
  }
}

// DELETE link
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    // Verify ownership
    const link = await prisma.link.findFirst({
      where: { id, profileId: profile.id },
    });
    if (!link) return NextResponse.json({ error: "Link not found or access denied" }, { status: 404 });

    await prisma.link.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete link" }, { status: 400 });
  }
}
