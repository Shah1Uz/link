import { prisma } from "@/lib/prisma";

export const OFFICIAL_PAGE_SETTING_KEY = "official_biospace_page";

export type OfficialSectionType =
  | "NEWS_CAROUSEL"
  | "FEATURED_USERS"
  | "MEDIA_CAROUSEL"
  | "BUTTON_LIST";

export interface OfficialSocialItem {
  id: string;
  platform: string;
  url: string;
}

export interface OfficialSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  imageUrl?: string;
  /** For FEATURED_USERS promo cards */
  username?: string;
  cardTopBg?: string;
  badgeText?: string;
}

export interface OfficialSection {
  id: string;
  type: OfficialSectionType;
  title: string;
  isEnabled: boolean;
  items: OfficialSectionItem[];
}

export interface OfficialShopItem {
  id: string;
  title: string;
  priceLabel: string;
  imageUrl?: string;
  url: string;
  badge?: string;
}

export interface OfficialPageConfig {
  title: string;
  subtitle: string;
  logoUrl: string;
  bgColor: string;
  textColor: string;
  showPlayfulEyes: boolean;
  verifiedEnabled: boolean;
  showShopTab: boolean;
  socials: OfficialSocialItem[];
  sections: OfficialSection[];
  shopItems: OfficialShopItem[];
  footerCtaText: string;
  footerCtaUrl: string;
}

export const DEFAULT_OFFICIAL_PAGE_CONFIG: OfficialPageConfig = {
  title: "BioSpace",
  subtitle: "Everything you are. In one simple link.",
  logoUrl: "",
  bgColor: "#c8e600",
  textColor: "#0e1012",
  showPlayfulEyes: true,
  verifiedEnabled: true,
  showShopTab: true,
  socials: [
    { id: "soc_ig", platform: "instagram", url: "https://instagram.com" },
    { id: "soc_tt", platform: "tiktok", url: "https://tiktok.com" },
    { id: "soc_tg", platform: "telegram", url: "https://t.me" },
    { id: "soc_yt", platform: "youtube", url: "https://youtube.com" },
    { id: "soc_x", platform: "twitter", url: "https://x.com" },
  ],
  sections: [
    {
      id: "sec_news",
      type: "NEWS_CAROUSEL",
      title: "",
      isEnabled: true,
      items: [
        {
          id: "news_1",
          title: "3 ways to boost your credibility on BioSpace",
          subtitle: "BioSpace Updates",
          url: "/features",
          imageUrl:
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
        },
        {
          id: "news_2",
          title: "New: 3D Donate Cards, Live Polls & Short Links",
          subtitle: "What's New",
          url: "/pricing",
          imageUrl:
            "https://images.unsplash.com/photo-1557683316-973673baf926?w=800&auto=format&fit=crop&q=80",
        },
        {
          id: "news_3",
          title: "Claim Rare 2–3 Letter Usernames in the Auction",
          subtitle: "Username Store",
          url: "/auction",
          imageUrl:
            "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=80",
        },
      ],
    },
    {
      id: "sec_featured_users",
      type: "FEATURED_USERS",
      title: "Featured BioSpacers",
      isEnabled: true,
      items: [],
    },
    {
      id: "sec_mixtape",
      type: "MEDIA_CAROUSEL",
      title: "BioSpace Spotlight ✨",
      isEnabled: true,
      items: [
        {
          id: "media_1",
          title: "Creator Templates 2026",
          subtitle: "20+ curated themes",
          url: "/templates",
          imageUrl:
            "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600&auto=format&fit=crop&q=80",
          badgeText: "NEW",
        },
        {
          id: "media_2",
          title: "Explore Top Creators",
          subtitle: "Discover trending pages",
          url: "/explore",
          imageUrl:
            "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=600&auto=format&fit=crop&q=80",
          badgeText: "TOP",
        },
      ],
    },
    {
      id: "sec_buttons",
      type: "BUTTON_LIST",
      title: "Official Links",
      isEnabled: true,
      items: [
        {
          id: "btn_1",
          title: "Create your free BioSpace page",
          url: "/sign-up",
        },
        {
          id: "btn_2",
          title: "Rare Username Auction & Store",
          url: "/auction",
        },
      ],
    },
  ],
  shopItems: [
    {
      id: "shop_1",
      title: "BioSpace PRO Membership",
      priceLabel: "PRO",
      url: "/pricing",
      badge: "POPULAR",
      imageUrl:
        "https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=600&auto=format&fit=crop&q=80",
    },
    {
      id: "shop_2",
      title: "Rare Username Auction",
      priceLabel: "RARE",
      url: "/auction",
      badge: "LIVE",
      imageUrl:
        "https://images.unsplash.com/photo-1639322537228-f710d846310a?w=600&auto=format&fit=crop&q=80",
    },
  ],
  footerCtaText: "Join BioSpace on biospace.site",
  footerCtaUrl: "/sign-up",
};

export async function getOfficialPageConfig(): Promise<OfficialPageConfig> {
  try {
    const row = await prisma.featureFlag.findUnique({
      where: { key: OFFICIAL_PAGE_SETTING_KEY },
      select: { rules: true },
    });

    if (row?.rules) {
      const parsed = JSON.parse(row.rules);
      return {
        ...DEFAULT_OFFICIAL_PAGE_CONFIG,
        ...parsed,
        socials: Array.isArray(parsed.socials)
          ? parsed.socials
          : DEFAULT_OFFICIAL_PAGE_CONFIG.socials,
        sections: Array.isArray(parsed.sections)
          ? parsed.sections
          : DEFAULT_OFFICIAL_PAGE_CONFIG.sections,
        shopItems: Array.isArray(parsed.shopItems)
          ? parsed.shopItems
          : DEFAULT_OFFICIAL_PAGE_CONFIG.shopItems,
      };
    }
  } catch (err) {
    console.error("Failed to read official_biospace_page config:", err);
  }

  return DEFAULT_OFFICIAL_PAGE_CONFIG;
}

export async function saveOfficialPageConfig(
  config: OfficialPageConfig
): Promise<OfficialPageConfig> {
  await prisma.featureFlag.upsert({
    where: { key: OFFICIAL_PAGE_SETTING_KEY },
    update: {
      name: "Official BioSpace Showcase Page (/biospace)",
      description: "CMS configuration for biospace.site/biospace",
      isEnabled: true,
      rules: JSON.stringify(config),
    },
    create: {
      key: OFFICIAL_PAGE_SETTING_KEY,
      name: "Official BioSpace Showcase Page (/biospace)",
      description: "CMS configuration for biospace.site/biospace",
      isEnabled: true,
      rules: JSON.stringify(config),
    },
  });

  return config;
}

/**
 * Enriches FEATURED_USERS sections with live user data from PostgreSQL.
 * If the default Featured Users section is empty on initial setup, auto-populates
 * up to 4 real published profiles as starter showcase cards until Admin customizes them.
 */
export async function getHydratedOfficialPageConfig(): Promise<OfficialPageConfig> {
  const config = await getOfficialPageConfig();

  const referencedUsernames = new Set<string>();
  let needsAutoSeedFeatured = false;

  for (const sec of config.sections) {
    if (sec.type === "FEATURED_USERS") {
      if (sec.items.length === 0) {
        needsAutoSeedFeatured = true;
      } else {
        for (const item of sec.items) {
          if (item.username) {
            referencedUsernames.add(item.username.trim().toLowerCase());
          }
        }
      }
    }
  }

  const [explicitProfiles, autoFeaturedProfiles] = await Promise.all([
    referencedUsernames.size > 0
      ? prisma.profile.findMany({
          where: {
            username: { in: Array.from(referencedUsernames) },
            isPublished: true,
          },
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
            biospaceVerified: true,
            verified: true,
          },
        })
      : Promise.resolve([]),
    needsAutoSeedFeatured
      ? prisma.profile.findMany({
          where: {
            isPublished: true,
            user: { isBanned: false, isSuspended: false, parentOwnerId: null },
          },
          orderBy: [{ biospaceVerified: "desc" }, { verified: "desc" }, { createdAt: "desc" }],
          take: 5,
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const profileMap = new Map(
    explicitProfiles.map((p) => [p.username.toLowerCase(), p])
  );
  const autoPalette = ["#232323", "#2b2738", "#1a2f23", "#1d2a40", "#34222b"];

  const hydratedSections: OfficialSection[] = config.sections.map((sec) => {
    if (sec.type !== "FEATURED_USERS") return sec;

    if (sec.items.length === 0 && autoFeaturedProfiles.length > 0) {
      return {
        ...sec,
        items: autoFeaturedProfiles.map((p, idx) => ({
          id: `auto_${p.username}`,
          username: p.username,
          title: p.displayName || p.username,
          subtitle: p.bio || `${p.displayName || p.username} Official BioSpace`,
          imageUrl: p.avatarUrl || "",
          url: `/${p.username}`,
          cardTopBg: autoPalette[idx % autoPalette.length],
        })),
      };
    }

    return {
      ...sec,
      items: sec.items.map((item) => {
        const key = item.username?.trim().toLowerCase();
        const live = key ? profileMap.get(key) : undefined;
        if (!live) return item;
        return {
          ...item,
          title: item.title || live.displayName || live.username,
          subtitle: item.subtitle || live.bio || `${live.displayName || live.username} Official`,
          imageUrl: item.imageUrl || live.avatarUrl || "",
          url: item.url || `/${live.username}`,
        };
      }),
    };
  });

  return {
    ...config,
    sections: hydratedSections,
  };
}
