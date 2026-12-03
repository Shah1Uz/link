import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteBaseUrl } from "@/lib/seo";
import { isReservedUsername } from "@/lib/validations";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/auction`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/features`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/templates`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  try {
    const profiles = await prisma.profile.findMany({
      where: {
        isPublished: true,
        user: {
          isBanned: false,
          isSuspended: false,
        },
      },
      select: {
        username: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    });

    const profileRoutes: MetadataRoute.Sitemap = profiles
      .filter((p) => p.username && !isReservedUsername(p.username))
      .map((p) => ({
        url: `${baseUrl}/${encodeURIComponent(p.username)}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
      }));

    return [...staticRoutes, ...profileRoutes];
  } catch (error) {
    console.error("Sitemap profile fetch failed:", error);
    return staticRoutes;
  }
}
