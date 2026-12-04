import React from "react";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { InteractiveHero } from "@/components/marketing/interactive-hero";
import { LinktreeShowcaseSections } from "@/components/marketing/linktree-sections";
import { getSiteBaseUrl, serializeJsonLd } from "@/lib/seo";

export default function HomePage() {
  const baseUrl = getSiteBaseUrl();
  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: "BioSpace",
        description:
          "The premium Link-in-Bio SaaS platform for creators, influencers, and brands.",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${baseUrl}/explore?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: "BioSpace",
        url: baseUrl,
        logo: `${baseUrl}/icon.png`,
      },
      {
        "@type": "SoftwareApplication",
        name: "BioSpace",
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "Web",
        url: baseUrl,
        description:
          "Create customizable bio pages, link collections, 24h stories, digital storefront, and bookings.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeJsonLd) }}
      />
      <MarketingNavbar floating />
      <main className="flex-1">
        <InteractiveHero />
        <LinktreeShowcaseSections />
      </main>
      <MarketingFooter variant="linktree" />
    </div>
  );
}
