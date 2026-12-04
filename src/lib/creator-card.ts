import { prisma } from "@/lib/prisma";

export * from "@/lib/creator-card-shared";

export async function getCardPlatformSettings() {
  try {
    const settings = await prisma.platformSettings.findUnique({
      where: { id: "default" },
      select: {
        cardCommissionPercent: true,
        cardMinPayoutUzs: true,
      },
    });
    return {
      commissionPercent: Math.max(0, Math.min(30, settings?.cardCommissionPercent ?? 10)),
      minPayoutUzs: Math.max(5000, settings?.cardMinPayoutUzs ?? 20000),
    };
  } catch {
    return {
      commissionPercent: 10,
      minPayoutUzs: 20000,
    };
  }
}

export async function settleProfileDonation(params: {
  donationId: string;
  paymentReference?: string | null;
}) {
  const existing = await prisma.profileDonation.findUnique({
    where: { id: params.donationId },
    include: {
      profile: {
        select: { id: true, userId: true, username: true, displayName: true },
      },
    },
  });

  if (!existing) {
    throw new Error("Donat buyurtmasi topilmadi");
  }

  if (existing.status === "COMPLETED") {
    return { alreadyCompleted: true, donation: existing };
  }

  const now = new Date();
  const updatedDonation = await prisma.$transaction(async (tx) => {
    // Conditional guard prevents double balance crediting under concurrent webhook retries
    const claimed = await tx.profileDonation.updateMany({
      where: { id: existing.id, status: { not: "COMPLETED" } },
      data: {
        status: "COMPLETED",
        completedAt: now,
        ...(params.paymentReference ? { paymentReference: params.paymentReference } : {}),
      },
    });

    if (claimed.count === 0) {
      return tx.profileDonation.findUnique({ where: { id: existing.id } });
    }

    await tx.profile.update({
      where: { id: existing.profileId },
      data: {
        cardBalanceUzs: { increment: existing.netCreatorUzs },
        cardTotalDonatedUzs: { increment: existing.grossAmountUzs },
      },
    });

    const senderLabel = existing.donorName?.trim() || "Mehmon";
    const notePreview = existing.message?.trim() ? ` · "${existing.message.trim()}"` : "";

    await tx.notification
      .create({
        data: {
          userId: existing.recipientUserId,
          title: `Kartangizga +${existing.netCreatorUzs.toLocaleString("ru-RU")} so'm donat tushdi`,
          message: `${senderLabel} ${existing.grossAmountUzs.toLocaleString("ru-RU")} so'm donat yubordi (${existing.commissionPercent}% platforma komissiyasidan so'ng sof: ${existing.netCreatorUzs.toLocaleString("ru-RU")} so'm)${notePreview}.`,
          type: "SUCCESS",
          link: "/dashboard/card",
        },
      })
      .catch(() => {});

    return tx.profileDonation.findUnique({ where: { id: existing.id } });
  });

  return { alreadyCompleted: false, donation: updatedDonation };
}

export async function cancelProfileDonation(donationId: string, status: "CANCELLED" | "FAILED" = "CANCELLED") {
  try {
    await prisma.profileDonation.updateMany({
      where: { id: donationId, status: "PENDING" },
      data: { status },
    });
  } catch {
    // ignore cleanup failure
  }
}
