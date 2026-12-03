import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/uploads/"],
        disallow: [
          "/api/",
          "/dashboard/",
          "/admin/",
          "/onboarding/",
          "/sign-in/",
          "/sign-up/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
