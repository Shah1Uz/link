import React from "react";
import { prisma } from "@/lib/prisma";
import { TemplatesGalleryClient } from "@/components/marketing/templates-gallery-client";

export const dynamic = "force-dynamic";

export default async function TemplatesGalleryPage() {
  const templates = await prisma.template.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { useCount: "desc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      layout: true,
      stylesJson: true,
      isPro: true,
      isFeatured: true,
      useCount: true,
    },
  });

  return <TemplatesGalleryClient templates={templates} />;
}
