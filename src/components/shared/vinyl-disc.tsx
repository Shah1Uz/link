"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface VinylDiscProps {
  /** Cover image printed on the vinyl picture-disc. When empty/null, renders pure glossy black vinyl. */
  image?: string | null;
  alt?: string;
  isPlaying?: boolean;
  /** Size class e.g. "h-16 w-16", "h-40 w-40" */
  className?: string;
  /** Center spindle hole size */
  holeSize?: "xs" | "sm" | "md" | "lg";
  /** Spin duration in seconds */
  spinDurationSec?: number;
}

const HOLE_SIZES = {
  xs: "h-1.5 w-1.5",
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
};

/**
 * Minimalist tactile Vinyl Record Disc ("tarelka"):
 * - If `image` is provided (e.g. Spotify cover), renders a picture-disc vinyl with subtle micro-grooves & spindle hole.
 * - If `image` is absent, renders a pure glossy black vinyl record with concentric grooves & center hole.
 * - Uses CSS `animationPlayState` so pausing freezes the disc seamlessly in place without snapping back.
 */
export function VinylDisc({
  image,
  alt = "Vinyl record",
  isPlaying = false,
  className,
  holeSize = "md",
  spinDurationSec = 9,
}: VinylDiscProps) {
  const hasArtwork = Boolean(image && image.trim().length > 0);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full select-none",
        "shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.14)]",
        className
      )}
      style={{
        animation: `spin ${spinDurationSec}s linear infinite`,
        animationPlayState: isPlaying ? "running" : "paused",
        willChange: "transform",
      }}
    >
      {hasArtwork ? (
        <>
          {/* Picture-disc artwork */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image!}
            alt={alt}
            draggable={false}
            className="h-full w-full object-cover"
          />
          {/* Subtle concentric vinyl micro-grooves over picture-disc */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-45"
            style={{
              backgroundImage:
                "repeating-radial-gradient(circle at center, transparent 0px, transparent 2px, rgba(0,0,0,0.28) 2.6px, transparent 3.4px)",
            }}
          />
          {/* Specular diagonal vinyl sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 35deg, rgba(255,255,255,0.22) 0deg, transparent 52deg, transparent 175deg, rgba(255,255,255,0.16) 215deg, transparent 268deg, rgba(0,0,0,0.2) 320deg, rgba(255,255,255,0.22) 360deg)",
            }}
          />
        </>
      ) : (
        <>
          {/* Pure Glossy Black Vinyl Disc */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at center, #141418 0%, #09090b 32%, #111114 60%, #050507 100%)",
            }}
          />
          {/* Authentic concentric black vinyl grooves */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-90"
            style={{
              backgroundImage:
                "repeating-radial-gradient(circle at center, rgba(255,255,255,0.055) 0px, transparent 1px, transparent 2.5px, rgba(0,0,0,0.6) 3.2px)",
            }}
          />
          {/* Subtle dark matte center label ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-[#121216] shadow-inner"
          />
          {/* Diagonal glossy studio light reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 40deg, rgba(255,255,255,0.16) 0deg, transparent 48deg, transparent 180deg, rgba(255,255,255,0.12) 220deg, transparent 272deg, transparent 360deg)",
            }}
          />
        </>
      )}

      {/* Subtle outer bevel ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20"
      />

      {/* Center Spindle Hole */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#09090b] shadow-[0_0_0_1.5px_rgba(255,255,255,0.28),inset_0_1px_2px_rgba(0,0,0,0.9)]",
          HOLE_SIZES[holeSize]
        )}
      />
    </div>
  );
}
