"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";
import { parseBadgeEmoji } from "@/lib/badge-emoji";
import { TelegramEmojiRenderer } from "@/components/shared/telegram-emoji-renderer";

export type VerifiedBadgeVariant = "blue" | "vip";

interface VerifiedBadgeProps {
  variant?: VerifiedBadgeVariant;
  emoji?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  title?: string;
}

const SIZE_MAP = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-[19px] w-[19px]",
  lg: "h-[22px] w-[22px]",
};

const EMOJI_TEXT_SIZE_MAP = {
  xs: "text-[13px]",
  sm: "text-[15px]",
  md: "text-[18px]",
  lg: "text-[22px]",
};

/**
 * 8-point Gold Starburst VIP Verified Badge (Admin-only higher tier above regular PRO blue badge).
 */
export function VipBadge({
  size = "md",
  className,
  title = "VIP Verified",
}: Omit<VerifiedBadgeProps, "variant">) {
  const uid = useId().replace(/:/g, "");
  const gradFill = `vip-gold-fill-${uid}`;
  const gradStroke = `vip-gold-stroke-${uid}`;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={cn(
        "inline-block shrink-0 select-none drop-shadow-[0_1px_5px_rgba(245,180,0,0.48)]",
        SIZE_MAP[size],
        className
      )}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={gradFill} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE45E" />
          <stop offset="48%" stopColor="#F5BD02" />
          <stop offset="100%" stopColor="#D68B00" />
        </linearGradient>
        <linearGradient id={gradStroke} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0BE00" />
          <stop offset="100%" stopColor="#B86E00" />
        </linearGradient>
      </defs>
      {/* Symmetric 10-point sharp gold starburst seal matching the VIP Gold badge */}
      <polygon
        points="12,1.2 14.6,4.01 18.35,3.26 18.8,7.06 22.27,8.66 20.4,12 22.27,15.34 18.8,16.94 18.35,20.74 14.6,19.99 12,22.8 9.4,19.99 5.65,20.74 5.2,16.94 1.73,15.34 3.6,12 1.73,8.66 5.2,7.06 5.65,3.26 9.4,4.01"
        fill={`url(#${gradFill})`}
        stroke={`url(#${gradStroke})`}
        strokeWidth="1.05"
        strokeLinejoin="miter"
      />
      {/* Crisp white checkmark with subtle warm gold inner-bevel shadow */}
      <path
        d="M7.65 12.65L10.5 15.5L16.55 9.35"
        stroke="#B86E00"
        strokeWidth="2.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
        transform="translate(0, 0.75)"
        opacity="0.58"
      />
      <path
        d="M7.65 12.25L10.5 15.1L16.55 8.95"
        stroke="#FFFFFF"
        strokeWidth="2.55"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function VerifiedBadge({
  variant = "blue",
  emoji,
  size = "md",
  className,
  title,
}: VerifiedBadgeProps) {
  const parsedEmoji = parseBadgeEmoji(emoji);
  if (parsedEmoji?.kind === "telegram") {
    return (
      <TelegramEmojiRenderer
        fileId={parsedEmoji.fileId}
        format={parsedEmoji.format}
        title={title || "Telegram Status Emoji"}
        className={cn(SIZE_MAP[size], className)}
      />
    );
  }

  if (parsedEmoji?.kind === "unicode") {
    const emojiLabel = title || `Status emoji ${parsedEmoji.emoji}`;
    return (
      <span
        role="img"
        aria-label={emojiLabel}
        title={emojiLabel}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center leading-none transition-transform duration-200 hover:scale-110",
          EMOJI_TEXT_SIZE_MAP[size],
          className
        )}
      >
        {parsedEmoji.emoji}
      </span>
    );
  }

  if (variant === "vip") {
    return <VipBadge size={size} className={className} title={title || "VIP Verified"} />;
  }

  const label = title || "Verified creator";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/verified-badge.png"
      alt={label}
      title={label}
      className={cn(
        "inline-block shrink-0 select-none object-contain drop-shadow-[0_1px_4px_rgba(0,151,253,0.35)]",
        SIZE_MAP[size],
        className
      )}
    />
  );
}
