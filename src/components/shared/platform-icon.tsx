import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface PlatformIconProps {
  platform: string;
  className?: string;
  size?: number;
}

/**
 * Original full-color circular brand logos for all major social networks,
 * messaging apps, music platforms, and contact types.
 */
export function PlatformIcon({
  platform,
  className,
  size = 24,
}: PlatformIconProps) {
  const uid = useId().replace(/:/g, "");
  const p = (platform || "website").toLowerCase().trim();
  const baseClass = cn("inline-block shrink-0 select-none", className);

  switch (p) {
    case "facebook":
    case "fb":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Facebook"
        >
          <defs>
            <linearGradient
              id={`fb-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#18ACFE" />
              <stop offset="100%" stopColor="#0163E0" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#fb-${uid})`} />
          <path
            d="M31.2 30.8L32.2 24.4H26.1V20.2C26.1 18.4 27 16.7 29.8 16.7H32.6V11.2C32.6 11.2 30.1 10.8 27.6 10.8C22.5 10.8 19.2 13.9 19.2 19.5V24.4H13.6V30.8H19.2V45.5C20.7 45.8 22.3 46 24 46C24.7 46 25.4 45.95 26.1 45.9V30.8H31.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "tiktok":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="TikTok"
        >
          <circle cx="24" cy="24" r="22" fill="#010101" />
          {/* Cyan offset layer */}
          <path
            d="M32.4 16.8C30.4 15.5 29.1 13.4 28.9 11H24.6V28.4C24.6 30.8 22.7 32.7 20.3 32.7C17.9 32.7 16 30.8 16 28.4C16 26.1 17.8 24.2 20.1 24.1V19.7C15.4 19.8 11.6 23.6 11.6 28.4C11.6 33.2 15.5 37.1 20.3 37.1C25.1 37.1 29 33.2 29 28.4V19.5C30.7 20.7 32.8 21.4 35 21.4V17.1C34.1 17.1 33.2 17 32.4 16.8Z"
            fill="#25F4EE"
            transform="translate(-1.3 -1.1)"
          />
          {/* Magenta offset layer */}
          <path
            d="M32.4 16.8C30.4 15.5 29.1 13.4 28.9 11H24.6V28.4C24.6 30.8 22.7 32.7 20.3 32.7C17.9 32.7 16 30.8 16 28.4C16 26.1 17.8 24.2 20.1 24.1V19.7C15.4 19.8 11.6 23.6 11.6 28.4C11.6 33.2 15.5 37.1 20.3 37.1C25.1 37.1 29 33.2 29 28.4V19.5C30.7 20.7 32.8 21.4 35 21.4V17.1C34.1 17.1 33.2 17 32.4 16.8Z"
            fill="#FE2C55"
            transform="translate(1.3 1.1)"
          />
          {/* Pure white foreground note */}
          <path
            d="M32.4 16.8C30.4 15.5 29.1 13.4 28.9 11H24.6V28.4C24.6 30.8 22.7 32.7 20.3 32.7C17.9 32.7 16 30.8 16 28.4C16 26.1 17.8 24.2 20.1 24.1V19.7C15.4 19.8 11.6 23.6 11.6 28.4C11.6 33.2 15.5 37.1 20.3 37.1C25.1 37.1 29 33.2 29 28.4V19.5C30.7 20.7 32.8 21.4 35 21.4V17.1C34.1 17.1 33.2 17 32.4 16.8Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "instagram":
    case "ig":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Instagram"
        >
          <defs>
            <radialGradient
              id={`ig1-${uid}`}
              cx="0"
              cy="0"
              r="1"
              gradientUnits="userSpaceOnUse"
              gradientTransform="translate(13 46) rotate(-65) scale(52)"
            >
              <stop offset="0%" stopColor="#FED373" />
              <stop offset="28%" stopColor="#F15245" />
              <stop offset="56%" stopColor="#D92E7F" />
              <stop offset="82%" stopColor="#9B36B7" />
              <stop offset="100%" stopColor="#515ECF" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#ig1-${uid})`} />
          <rect
            x="13"
            y="13"
            width="22"
            height="22"
            rx="6.2"
            stroke="#FFFFFF"
            strokeWidth="2.8"
          />
          <circle cx="24" cy="24" r="5.3" stroke="#FFFFFF" strokeWidth="2.8" />
          <circle cx="30.4" cy="17.6" r="1.6" fill="#FFFFFF" />
        </svg>
      );

    case "whatsapp":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="WhatsApp"
        >
          <defs>
            <linearGradient
              id={`wa-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#5CF57A" />
              <stop offset="100%" stopColor="#1FC856" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#wa-${uid})`} />
          <path
            d="M24 11.2C17 11.2 11.3 16.9 11.3 23.9C11.3 26.3 12 28.6 13.1 30.5L11.4 36.8L17.9 35.1C19.7 36.1 21.8 36.7 24 36.7C31 36.7 36.7 31 36.7 24C36.7 16.9 31 11.2 24 11.2Z"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M20.3 18.6C20 17.9 19.7 17.9 19.3 17.9C19 17.9 18.6 17.9 18.2 18.3C17.8 18.7 16.8 19.6 16.8 21.5C16.8 23.4 18.2 25.2 18.4 25.5C18.6 25.8 21.1 29.8 25.1 31.3C28.4 32.6 29.1 32.3 29.8 32.2C30.5 32.1 32.1 31.2 32.4 30.3C32.7 29.4 32.7 28.6 32.6 28.4C32.5 28.2 32.2 28.1 31.7 27.8C31.2 27.6 28.8 26.4 28.4 26.3C28 26.1 27.7 26.1 27.4 26.5C27.1 27 26.2 28 25.9 28.3C25.6 28.6 25.3 28.7 24.8 28.4C24.3 28.2 22.8 27.6 21 26C19.6 24.7 18.7 23.2 18.4 22.7C18.1 22.2 18.4 21.9 18.6 21.7C18.9 21.4 19.2 21 19.4 20.7C19.6 20.4 19.7 20.2 19.9 19.9C20.1 19.6 20 19.3 19.9 19.1L20.3 18.6Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "whatsapp_business":
    case "wabusiness":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="WhatsApp Business"
        >
          <circle cx="24" cy="24" r="22" fill="#25D366" />
          <path
            d="M24 11.2C17 11.2 11.3 16.9 11.3 23.9C11.3 26.3 12 28.6 13.1 30.5L11.4 36.8L17.9 35.1C19.7 36.1 21.8 36.7 24 36.7C31 36.7 36.7 31 36.7 24C36.7 16.9 31 11.2 24 11.2Z"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <text
            x="24"
            y="29.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
          >
            B
          </text>
        </svg>
      );

    case "linkedin":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="LinkedIn"
        >
          <circle cx="24" cy="24" r="22" fill="#0A66C2" />
          <rect x="13.5" y="20" width="4.4" height="14.5" rx="0.8" fill="#FFFFFF" />
          <circle cx="15.7" cy="15.2" r="2.55" fill="#FFFFFF" />
          <path
            d="M21 20H25.2V22.1C26 20.8 27.6 19.6 30.1 19.6C34 19.6 35.5 22.1 35.5 26V34.5H31.1V26.9C31.1 24.9 30.4 23.5 28.4 23.5C26.5 23.5 25.4 24.8 25.4 26.9V34.5H21V20Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "snapchat":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Snapchat"
        >
          <circle cx="24" cy="24" r="22" fill="#FFFC00" />
          <path
            d="M24 12.2C18.9 12.2 16 15.6 16 20.5V22.3C15.5 22.4 14.9 22.2 14.4 22C13.6 21.8 12.9 22.2 12.8 23C12.7 23.8 13.5 24.4 14.6 24.8C15.2 25 15.8 25.2 15.6 25.9C15.1 27.5 13.4 29.7 11.4 30.3C10.9 30.4 10.6 30.9 10.8 31.4C11.1 32.1 12.5 32.5 14.3 32.8C14.7 32.9 14.9 33.4 15.1 34C15.3 34.6 15.8 34.7 16.5 34.5C17.4 34.3 18.6 34.3 19.8 34.8C21 35.4 22.2 36.2 24 36.2C25.8 36.2 27 35.4 28.2 34.8C29.4 34.3 30.6 34.3 31.5 34.5C32.2 34.7 32.7 34.6 32.9 34C33.1 33.4 33.3 32.9 33.7 32.8C35.5 32.5 36.9 32.1 37.2 31.4C37.4 30.9 37.1 30.4 36.6 30.3C34.6 29.7 32.9 27.5 32.4 25.9C32.2 25.2 32.8 25 33.4 24.8C34.5 24.4 35.3 23.8 35.2 23C35.1 22.2 34.4 21.8 33.6 22C33.1 22.2 32.5 22.4 32 22.3V20.5C32 15.6 29.1 12.2 24 12.2Z"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "pinterest":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Pinterest"
        >
          <circle cx="24" cy="24" r="22" fill="#E60023" />
          <path
            d="M24.6 11.5C16.8 11.5 13 16.9 13 21.5C13 24.2 14.1 26.6 16.3 27.5C16.7 27.7 17 27.5 17.1 27.1C17.2 26.8 17.4 25.9 17.5 25.5C17.6 25.1 17.6 24.9 17.3 24.6C16.7 23.9 16.3 22.9 16.3 21.6C16.3 17.8 19.2 14.4 23.9 14.4C28.1 14.4 30.4 17 30.4 20.5C30.4 25.1 28.3 28.9 25.3 28.9C23.6 28.9 22.3 27.5 22.7 25.8C23.2 23.8 24.2 21.6 24.2 20.2C24.2 18.9 23.5 17.8 22.1 17.8C20.4 17.8 19.1 19.5 19.1 21.8C19.1 23.3 19.6 24.3 19.6 24.3L17.6 32.8C17.1 35 17.3 37.8 17.4 38.2C17.4 38.4 17.7 38.5 17.8 38.3C18 38 20.1 35.5 20.8 33L21.9 28.7C22.5 29.9 24.3 31 26.2 31C31.7 31 35.4 26 35.4 19.9C35.4 15.1 31.2 11.5 24.6 11.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "youtube":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="YouTube"
        >
          <circle cx="24" cy="24" r="22" fill="#FF0000" />
          <path
            d="M36.3 18.6C36 17.4 35.1 16.5 33.9 16.2C31.7 15.6 24 15.6 24 15.6C24 15.6 16.3 15.6 14.1 16.2C12.9 16.5 12 17.4 11.7 18.6C11.1 20.8 11.1 24 11.1 24C11.1 24 11.1 27.2 11.7 29.4C12 30.6 12.9 31.5 14.1 31.8C16.3 32.4 24 32.4 24 32.4C24 32.4 31.7 32.4 33.9 31.8C35.1 31.5 36 30.6 36.3 29.4C36.9 27.2 36.9 24 36.9 24C36.9 24 36.9 20.8 36.3 18.6Z"
            fill="#FFFFFF"
          />
          <path d="M21.4 27.6L28.2 24L21.4 20.4V27.6Z" fill="#FF0000" />
        </svg>
      );

    case "spotify":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Spotify"
        >
          <circle cx="24" cy="24" r="22" fill="#1ED760" />
          <path
            d="M14.2 18.9C20.4 17.1 28.9 17.5 34.4 20.7"
            stroke="#000000"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
          <path
            d="M15.8 24.9C20.9 23.4 27.8 23.8 32.4 26.5"
            stroke="#000000"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M17.4 30.6C21.5 29.5 26.8 29.8 30.5 32"
            stroke="#000000"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );

    case "messenger":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Messenger"
        >
          <defs>
            <radialGradient
              id={`msg-${uid}`}
              cx="0"
              cy="0"
              r="1"
              gradientUnits="userSpaceOnUse"
              gradientTransform="translate(13 44) rotate(-55) scale(48)"
            >
              <stop offset="0%" stopColor="#0099FF" />
              <stop offset="58%" stopColor="#A033FF" />
              <stop offset="92%" stopColor="#FF5280" />
              <stop offset="100%" stopColor="#FF7061" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#msg-${uid})`} />
          <path
            d="M24 11.8C16.9 11.8 11.3 17 11.3 23.6C11.3 27.3 13.1 30.6 15.9 32.7V37.2L20.2 34.8C21.4 35.1 22.7 35.3 24 35.3C31.1 35.3 36.7 30.1 36.7 23.5C36.7 17 31.1 11.8 24 11.8Z"
            fill="#FFFFFF"
          />
          <path
            d="M16.4 26.5L21.9 20.7L25.4 24.3L31.4 20.7L25.9 26.5L22.4 22.9L16.4 26.5Z"
            fill={`url(#msg-${uid})`}
          />
        </svg>
      );

    case "telegram":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Telegram"
        >
          <defs>
            <linearGradient
              id={`tg-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#37AEE2" />
              <stop offset="100%" stopColor="#1E96C8" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#tg-${uid})`} />
          <path
            d="M34.2 14.5L30.4 32.8C30.1 34.1 29.3 34.4 28.2 33.8L22.3 29.4L19.4 32.2C19.1 32.5 18.8 32.8 18.2 32.8L18.6 26.8L29.6 16.9C30.1 16.5 29.5 16.2 28.9 16.6L15.3 25.2L9.5 23.4C8.2 23 8.2 22.1 9.8 21.5L32.5 12.7C33.5 12.3 34.5 13 34.2 14.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "twitter":
    case "x":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="X"
        >
          <circle cx="24" cy="24" r="22" fill="#000000" />
          <path
            d="M26.5 21.8L35.4 11.5H33.3L25.6 20.4L19.4 11.5H12.3L21.6 25.1L12.3 35.9H14.4L22.5 26.5L29 35.9H36.1L26.5 21.8ZM23.6 25.2L22.7 23.9L15.2 13.1H18.4L24.5 21.8L25.4 23.1L33.3 34.4H30.1L23.6 25.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "discord":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Discord"
        >
          <circle cx="24" cy="24" r="22" fill="#5865F2" />
          <path
            d="M32.8 16.6C30.9 15.7 28.9 15.1 26.8 14.7C26.5 15.2 26.2 15.9 26 16.4C23.8 16.1 21.6 16.1 19.5 16.4C19.3 15.9 19 15.2 18.7 14.7C16.6 15.1 14.6 15.7 12.7 16.6C8.9 22.3 7.9 27.9 8.4 33.4C10.9 35.3 13.4 36.4 15.8 37.1C16.4 36.3 16.9 35.4 17.4 34.5C16.5 34.2 15.7 33.8 14.9 33.3C15.1 33.1 15.3 33 15.5 32.8C20.3 35 25.5 35 30.2 32.8C30.4 33 30.6 33.1 30.8 33.3C30 33.8 29.2 34.2 28.3 34.5C28.8 35.4 29.3 36.3 29.9 37.1C32.3 36.4 34.8 35.3 37.3 33.4C37.9 27 36.2 21.5 32.8 16.6ZM18.5 29.9C17.1 29.9 15.9 28.6 15.9 27C15.9 25.4 17 24.1 18.5 24.1C20 24.1 21.1 25.4 21.1 27C21.1 28.6 20 29.9 18.5 29.9ZM27.2 29.9C25.8 29.9 24.6 28.6 24.6 27C24.6 25.4 25.7 24.1 27.2 24.1C28.7 24.1 29.8 25.4 29.8 27C29.8 28.6 28.7 29.9 27.2 29.9Z"
            fill="#FFFFFF"
            transform="translate(1.2 -1.2) scale(0.96)"
          />
        </svg>
      );

    case "twitch":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Twitch"
        >
          <circle cx="24" cy="24" r="22" fill="#9146FF" />
          <path
            d="M14.2 13L12.5 17.5V33.5H18V37H21.2L24.7 33.5H29.5L35.5 27.5V13H14.2ZM32.5 26L28.5 30H23.2L19.8 33.4V30H15.8V16H32.5V26Z"
            fill="#FFFFFF"
          />
          <rect x="27" y="19.5" width="2.6" height="6.8" rx="0.6" fill="#FFFFFF" />
          <rect x="21.2" y="19.5" width="2.6" height="6.8" rx="0.6" fill="#FFFFFF" />
        </svg>
      );

    case "github":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="GitHub"
        >
          <circle cx="24" cy="24" r="22" fill="#181717" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M24 11.8C17.2 11.8 11.8 17.3 11.8 24.1C11.8 29.5 15.3 34.1 20.1 35.7C20.7 35.8 21 35.4 21 35.1V32.8C17.6 33.5 16.9 31.3 16.9 31.3C16.3 29.9 15.5 29.5 15.5 29.5C14.4 28.7 15.6 28.7 15.6 28.7C16.8 28.8 17.5 30 17.5 30C18.6 31.9 20.4 31.4 21.1 31C21.2 30.2 21.5 29.7 21.9 29.4C19.2 29.1 16.3 28 16.3 23.3C16.3 21.9 16.8 20.8 17.6 19.9C17.5 19.6 17 18.3 17.7 16.5C17.7 16.5 18.8 16.1 21.1 17.7C22.1 17.4 23.1 17.3 24.1 17.3C25.1 17.3 26.1 17.4 27.1 17.7C29.4 16.1 30.5 16.5 30.5 16.5C31.2 18.3 30.7 19.6 30.6 19.9C31.4 20.8 31.9 21.9 31.9 23.3C31.9 28 29 29.1 26.3 29.4C26.7 29.8 27.1 30.5 27.1 31.7V35.1C27.1 35.4 27.4 35.8 28 35.7C32.8 34.1 36.2 29.5 36.2 24.1C36.2 17.3 30.8 11.8 24 11.8Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "applemusic":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Apple Music"
        >
          <defs>
            <linearGradient
              id={`am-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FB5C74" />
              <stop offset="100%" stopColor="#FA233B" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#am-${uid})`} />
          <path
            d="M32.4 13.4L20 15.9C19.3 16 18.8 16.7 18.8 17.4V29.1C18.1 28.8 17.3 28.7 16.5 28.9C14.7 29.3 13.5 30.9 13.8 32.5C14.2 34.1 16 35 17.8 34.6C19.5 34.2 20.7 32.9 20.8 31.3V21.2L30.8 19.2V26.9C30.1 26.6 29.3 26.5 28.5 26.7C26.7 27.1 25.5 28.7 25.8 30.3C26.2 31.9 28 32.8 29.8 32.4C31.5 32 32.7 30.6 32.8 29V14.4C32.8 13.8 32.7 13.3 32.4 13.4Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "threads":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Threads"
        >
          <circle cx="24" cy="24" r="22" fill="#000000" />
          <path
            d="M24.2 13.5C18.3 13.5 14 17.9 14 24.1C14 30.4 18.2 34.6 24.4 34.6C28.1 34.6 30.9 33.1 32.5 30.6M28.6 22.8C28.2 19.6 26.3 17.9 23.6 17.9C21.1 17.9 19.4 19.3 19.2 21.1M28.6 22.8C27.2 22.2 25.6 21.9 23.9 22C21.1 22.1 19.4 23.6 19.5 25.8C19.6 27.8 21.3 29.1 23.8 29C26.9 28.9 28.9 26.7 28.6 22.8ZM28.6 22.8C31.2 23.9 32.7 25.8 32.6 28.3"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "behance":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Behance"
        >
          <circle cx="24" cy="24" r="22" fill="#1769FF" />
          <text
            x="24"
            y="29.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="-0.5"
          >
            Bē
          </text>
        </svg>
      );

    case "dribbble":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Dribbble"
        >
          <circle cx="24" cy="24" r="22" fill="#EA4C89" />
          <circle cx="24" cy="24" r="11.5" stroke="#FFFFFF" strokeWidth="2.3" />
          <path
            d="M19.8 13.3C23.6 18.2 26.4 24.4 27.8 34.7M12.8 22.8C19.8 22.6 26.6 20.7 31.8 16.4M15.8 32C19.6 26.5 25.6 24.4 35.3 25.3"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "medium":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Medium"
        >
          <circle cx="24" cy="24" r="22" fill="#000000" />
          <ellipse cx="16.8" cy="24" rx="6.4" ry="6.5" fill="#FFFFFF" />
          <ellipse cx="27.2" cy="24" rx="3.2" ry="6.1" fill="#FFFFFF" />
          <ellipse cx="32.6" cy="24" rx="1.4" ry="5.5" fill="#FFFFFF" />
        </svg>
      );

    case "email":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Email"
        >
          <defs>
            <linearGradient
              id={`mail-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#mail-${uid})`} />
          <rect
            x="12.5"
            y="16"
            width="23"
            height="16"
            rx="3.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
          />
          <path
            d="M14 17.8L24 25L34 17.8"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "phone":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Phone"
        >
          <defs>
            <linearGradient
              id={`ph-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#ph-${uid})`} />
          <path
            d="M18.9 14.3C18.4 13.3 17.2 12.9 16.2 13.4L14.2 14.4C13.2 14.9 12.6 16.1 12.8 17.3C14 25.1 22.9 34 30.7 35.2C31.9 35.4 33.1 34.8 33.6 33.8L34.6 31.8C35.1 30.8 34.7 29.6 33.7 29.1L30 27.2C29.1 26.8 28 27 27.3 27.7L26.2 28.8C23.5 27.5 20.5 24.5 19.2 21.8L20.3 20.7C21 20 21.2 18.9 20.8 18L18.9 14.3Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={baseClass}
          aria-label="Website"
        >
          <defs>
            <linearGradient
              id={`web-${uid}`}
              x1="24"
              y1="2"
              x2="24"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill={`url(#web-${uid})`} />
          <circle cx="24" cy="24" r="11" stroke="#FFFFFF" strokeWidth="2.3" />
          <ellipse cx="24" cy="24" rx="5.2" ry="11" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M13.5 24H34.5" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M15.4 18.4H32.6" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M15.4 29.6H32.6" stroke="#FFFFFF" strokeWidth="1.8" />
        </svg>
      );
  }
}
