import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { isValidSecureUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const updateBlocksSchema = z.object({
  // Poll
  pollEnabled: z.boolean().optional(),
  pollQuestion: z.string().trim().max(160).nullable().optional(),
  pollOptions: z
    .array(
      z.object({
        id: z.string().optional(),
        label: z.string().trim().min(1).max(80),
      })
    )
    .max(6)
    .optional(),
  resetPollVotes: z.boolean().optional(),
  // Countdown
  countdownEnabled: z.boolean().optional(),
  countdownTitle: z.string().trim().max(100).nullable().optional(),
  countdownTargetAt: z.string().nullable().optional(),
  countdownCtaLabel: z.string().trim().max(50).nullable().optional(),
  countdownCtaUrl: z.string().trim().max(500).nullable().optional(),
  // Contact Form
  contactFormEnabled: z.boolean().optional(),
  contactFormTitle: z.string().trim().max(80).nullable().optional(),
  contactFormSubtitle: z.string().trim().max(180).nullable().optional(),
  contactFormButtonText: z.string().trim().max(40).nullable().optional(),
  contactFormAskPhone: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        pollEnabled: true,
        pollQuestion: true,
        pollOptions: { orderBy: { position: "asc" } },
        countdownEnabled: true,
        countdownTitle: true,
        countdownTargetAt: true,
        countdownCtaLabel: true,
        countdownCtaUrl: true,
        contactFormEnabled: true,
        contactFormTitle: true,
        contactFormSubtitle: true,
        contactFormButtonText: true,
        contactFormAskPhone: true,
        contactSubmissions: {
          orderBy: { createdAt: "desc" },
          take: 100,
        },
        storeCoupons: {
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
    });

    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    return NextResponse.json({
      blocks: {
        poll: {
          enabled: Boolean(profile.pollEnabled),
          question: profile.pollQuestion || "What should I create next?",
          options: profile.pollOptions,
        },
        countdown: {
          enabled: Boolean(profile.countdownEnabled),
          title: profile.countdownTitle || "Dropping soon",
          targetAt: profile.countdownTargetAt?.toISOString() || null,
          ctaLabel: profile.countdownCtaLabel || "",
          ctaUrl: profile.countdownCtaUrl || "",
        },
        contactForm: {
          enabled: Boolean(profile.contactFormEnabled),
          title: profile.contactFormTitle || "Work with me",
          subtitle:
            profile.contactFormSubtitle ||
            "Send a collaboration or business inquiry.",
          buttonText: profile.contactFormButtonText || "Send inquiry",
          askPhone: profile.contactFormAskPhone !== false,
        },
      },
      submissions: profile.contactSubmissions,
      coupons: profile.storeCoupons,
    });
  } catch (error) {
    console.error("Blocks GET error:", error);
    return NextResponse.json({ error: "Failed to load interactive blocks" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await request.json();
    const parsed = updateBlocksSchema.parse(body);

    if (
      parsed.countdownCtaUrl &&
      parsed.countdownCtaUrl.length > 0 &&
      !isValidSecureUrl(parsed.countdownCtaUrl)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid https:// countdown CTA link" },
        { status: 400 }
      );
    }

    const profileData: Record<string, any> = {};
    if (parsed.pollEnabled !== undefined) profileData.pollEnabled = parsed.pollEnabled;
    if (parsed.pollQuestion !== undefined) profileData.pollQuestion = parsed.pollQuestion;
    if (parsed.countdownEnabled !== undefined) {
      profileData.countdownEnabled = parsed.countdownEnabled;
    }
    if (parsed.countdownTitle !== undefined) {
      profileData.countdownTitle = parsed.countdownTitle;
    }
    if (parsed.countdownTargetAt !== undefined) {
      profileData.countdownTargetAt = parsed.countdownTargetAt
        ? new Date(parsed.countdownTargetAt)
        : null;
    }
    if (parsed.countdownCtaLabel !== undefined) {
      profileData.countdownCtaLabel = parsed.countdownCtaLabel || null;
    }
    if (parsed.countdownCtaUrl !== undefined) {
      profileData.countdownCtaUrl = parsed.countdownCtaUrl || null;
    }
    if (parsed.contactFormEnabled !== undefined) {
      profileData.contactFormEnabled = parsed.contactFormEnabled;
    }
    if (parsed.contactFormTitle !== undefined) {
      profileData.contactFormTitle = parsed.contactFormTitle;
    }
    if (parsed.contactFormSubtitle !== undefined) {
      profileData.contactFormSubtitle = parsed.contactFormSubtitle;
    }
    if (parsed.contactFormButtonText !== undefined) {
      profileData.contactFormButtonText = parsed.contactFormButtonText;
    }
    if (parsed.contactFormAskPhone !== undefined) {
      profileData.contactFormAskPhone = parsed.contactFormAskPhone;
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(profileData).length > 0) {
        await tx.profile.update({
          where: { id: profile.id },
          data: profileData,
        });
      }

      if (parsed.resetPollVotes) {
        await tx.pollOption.updateMany({
          where: { profileId: profile.id },
          data: { votesCount: 0 },
        });
      }

      if (parsed.pollOptions) {
        const existing = await tx.pollOption.findMany({
          where: { profileId: profile.id },
          select: { id: true },
        });
        const existingIds = new Set(existing.map((e) => e.id));
        const incomingIds = new Set(
          parsed.pollOptions.map((o) => o.id).filter((id): id is string => Boolean(id))
        );

        // Delete removed options
        const toDelete = existing
          .map((e) => e.id)
          .filter((id) => !incomingIds.has(id));
        if (toDelete.length > 0) {
          await tx.pollOption.deleteMany({
            where: { id: { in: toDelete }, profileId: profile.id },
          });
        }

        // Upsert remaining / new options preserving vote counts
        for (let idx = 0; idx < parsed.pollOptions.length; idx++) {
          const opt = parsed.pollOptions[idx];
          if (opt.id && existingIds.has(opt.id)) {
            await tx.pollOption.update({
              where: { id: opt.id },
              data: { label: opt.label, position: idx },
            });
          } else {
            await tx.pollOption.create({
              data: {
                profileId: profile.id,
                label: opt.label,
                position: idx,
              },
            });
          }
        }
      }
    });

    const updatedOptions = await prisma.pollOption.findMany({
      where: { profileId: profile.id },
      orderBy: { position: "asc" },
    });

    return NextResponse.json({ success: true, pollOptions: updatedOptions });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update interactive blocks" },
      { status: 400 }
    );
  }
}
