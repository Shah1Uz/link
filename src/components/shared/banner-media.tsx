"use client";

import React from "react";
import { isVideoMediaUrl } from "@/lib/utils";

export const DEFAULT_BANNER_IMAGE =
  "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&auto=format&fit=crop&q=80";

interface BannerMediaProps {
  src?: string | null;
  fallbackSrc?: string;
  alt?: string;
  className?: string;
}

/**
 * Renders either a muted looping video or a static image for profile banner containers.
 */
export function BannerMedia({
  src,
  fallbackSrc = DEFAULT_BANNER_IMAGE,
  alt = "Profile Banner",
  className = "h-full w-full object-cover",
}: BannerMediaProps) {
  const resolved = src || fallbackSrc;

  if (isVideoMediaUrl(resolved)) {
    return (
      <video
        key={resolved}
        src={resolved}
        autoPlay
        loop
        muted
        playsInline
        className={className}
      />
    );
  }

  return <img src={resolved} alt={alt} className={className} />;
}
