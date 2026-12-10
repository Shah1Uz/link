import React from "react";
import type { Metadata } from "next";
import { getHydratedOfficialPageConfig } from "@/lib/official-page";
import { OfficialBioSpaceView } from "@/components/official/official-biospace-view";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getHydratedOfficialPageConfig();
  return {
    title: `${config.title} — Official BioSpace`,
    description: config.subtitle || "Everything you are. In one simple link.",
    openGraph: {
      title: `${config.title} — Official BioSpace`,
      description: config.subtitle || "Everything you are. In one simple link.",
    },
  };
}

export default async function OfficialBioSpacePage() {
  const config = await getHydratedOfficialPageConfig();
  return <OfficialBioSpaceView config={config} />;
}
