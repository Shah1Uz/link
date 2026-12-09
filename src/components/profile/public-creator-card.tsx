"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  QrCode,
  X,
  Zap,
  Loader2,
  ShieldCheck,
  Heart,
  Sparkles,
  Hand,
  MousePointerClick,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getPublicCardSerialLines,
  parseCardBadges,
  resolveCardAppearance,
  type CardPatternId,
} from "@/lib/creator-card-shared";

export interface PublicCreatorCardProfile {
  id: string;
  username: string;
  displayName?: string | null;
  cardEnabled?: boolean;
  cardBalanceUzs?: number;
  cardTotalDonatedUzs?: number;
  cardShowBalance?: boolean;
  cardPreset?: string | null;
  cardBgColor?: string | null;
  cardBgSecondary?: string | null;
  cardTextColor?: string | null;
  cardPattern?: string | null;
  cardBadgesJson?: string | null;
  cardBadges?: string[];
  cardCurrencyMode?: string | null;
}

interface PublicCreatorCardProps {
  profile: PublicCreatorCardProfile;
  usdUzsRate?: number;
  inPreview?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];
const LONG_PRESS_MS = 320;
const MOVE_CANCEL_PX = 14;

function renderPatternSvg(pattern: CardPatternId) {
  if (pattern === "none") return null;

  const glyphs: Record<Exclude<CardPatternId, "none">, string> = {
    butterfly: `<path d="M12 12c-2-4-7-5-7-1 0 2 2 3 4 3-2 1-3 3-1 5 2 1 4-1 4-4 0 3 2 5 4 4 2-2 1-4-1-5 2 0 4-1 4-3 0-4-5-3-7 1z" fill="currentColor"/>`,
    diamond: `<path d="M12 3l8 7-8 11-8-11 8-7z" fill="currentColor"/>`,
    crown: `<path d="M3 17h18l-2-10-4.5 4L12 5l-2.5 6L5 7l-2 10z" fill="currentColor"/>`,
    star: `<path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" fill="currentColor"/>`,
    sparkle: `<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" fill="currentColor"/>`,
  };

  const inner = glyphs[pattern];
  if (!inner) return null;

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 24 24' fill='none' color='rgba(255,255,255,0.085)'><g transform='rotate(-14 12 12)'>${inner}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Razor-sharp faceted white crystal diamond icon (matching Telegram GRAM card aesthetic). */
function CrystalDiamondIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      className={cn("shrink-0 drop-shadow-[0_2px_8px_rgba(255,255,255,0.45)]", className)}
      aria-hidden="true"
    >
      <path d="M6.2 2H21.8L27 8.4L14 22.5L1 8.4L6.2 2Z" fill="white" fillOpacity="0.95" />
      <path d="M6.2 2L9.4 8.4H1L6.2 2Z" fill="#e0f2fe" />
      <path d="M21.8 2L27 8.4H18.6L21.8 2Z" fill="#bae6fd" />
      <path d="M14 2L18.6 8.4H9.4L14 2Z" fill="white" />
      <path d="M9.4 8.4H18.6L14 22.5L9.4 8.4Z" fill="#f0f9ff" />
      <path d="M18.6 8.4H27L14 22.5L18.6 8.4Z" fill="#7dd3fc" fillOpacity="0.72" />
    </svg>
  );
}

/** 3D Winged Gold Star Medal Emblem floating in parallax near the QR button. */
function WingedGoldMedal({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 110 84"
      fill="none"
      className={cn("drop-shadow-[0_10px_18px_rgba(0,0,0,0.42)]", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wingSilverL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#dbe7f3" />
          <stop offset="100%" stopColor="#94a9c2" />
        </linearGradient>
        <linearGradient id="wingSilverR" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#d8e4f0" />
          <stop offset="100%" stopColor="#8fa4be" />
        </linearGradient>
        <linearGradient id="goldStarMain" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7b8" />
          <stop offset="32%" stopColor="#ffd43b" />
          <stop offset="72%" stopColor="#f59f00" />
          <stop offset="100%" stopColor="#c96b00" />
        </linearGradient>
        <linearGradient id="goldStarInner" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#e67700" />
          <stop offset="50%" stopColor="#ffd43b" />
          <stop offset="100%" stopColor="#fff9db" />
        </linearGradient>
      </defs>

      {/* Left Metallic Feathered Wing */}
      <path
        d="M42 35 L8 25 C6 29 10 35 19 37 L12 40 C13 44 19 48 27 48 L21 52 C24 56 32 58 43 52 Z"
        fill="url(#wingSilverL)"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="0.9"
      />
      {/* Right Metallic Feathered Wing */}
      <path
        d="M68 35 L102 25 C104 29 100 35 91 37 L98 40 C97 44 91 48 83 48 L89 52 C86 56 78 58 67 52 Z"
        fill="url(#wingSilverR)"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="0.9"
      />

      {/* Glowing Gold Backing Halo */}
      <circle cx="55" cy="43" r="21" fill="#f59f00" opacity="0.22" />

      {/* Outer Faceted 5-Point Gold Star */}
      <path
        d="M55 11 L64.5 29.8 L85.2 32.8 L70.2 47.4 L73.8 68.2 L55 58.3 L36.2 68.2 L39.8 47.4 L24.8 32.8 L45.5 29.8 Z"
        fill="url(#goldStarMain)"
        stroke="#fff3bf"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Inner Beveled Star Facets */}
      <path
        d="M55 20 L61.5 33 L75.6 35 L65.3 45 L67.8 59 L55 52.3 L42.2 59 L44.7 45 L34.4 35 L48.5 33 Z"
        fill="url(#goldStarInner)"
        opacity="0.88"
      />

      {/* Center White Crystal Diamond inside Star */}
      <path
        d="M55 31 L63.5 42.5 L55 54 L46.5 42.5 Z"
        fill="#ffffff"
        opacity="0.92"
      />
      <path
        d="M55 31 L63.5 42.5 L55 43.2 Z"
        fill="#fff3bf"
        opacity="0.8"
      />
    </svg>
  );
}

/** Delicate twinkling 4-point star sparkles scattered on card surface */
const CARD_SPARKLES = [
  { top: "24%", left: "34%", size: 9, delay: 0 },
  { top: "58%", left: "26%", size: 7, delay: 0.7 },
  { top: "68%", left: "44%", size: 10, delay: 1.4 },
  { top: "82%", left: "38%", size: 6, delay: 2.1 },
  { top: "30%", left: "64%", size: 8, delay: 0.4 },
];

interface CardSurfaceProps {
  holderName: string;
  showBalance: boolean;
  formattedUzs: string;
  usdApprox: string;
  showUsdSub: boolean;
  serialLines: [string, string];
  appearance: ReturnType<typeof resolveCardAppearance>;
  patternBg: string | null;
  badges: string[];
  onQrClick?: (e: React.MouseEvent) => void;
  isShowcase?: boolean;
  isPressing?: boolean;
}

function CardSurface({
  holderName,
  showBalance,
  formattedUzs,
  usdApprox,
  showUsdSub,
  serialLines,
  appearance,
  patternBg,
  badges,
  onQrClick,
  isShowcase = false,
  isPressing = false,
}: CardSurfaceProps) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-[24px] text-left select-none transition-shadow duration-300",
        isShowcase
          ? "aspect-[1.64/1] p-6 shadow-[0_32px_70px_-14px_rgba(0,0,0,0.68),0_0_0_1px_rgba(255,255,255,0.28)] sm:p-7"
          : "p-5 shadow-[0_24px_54px_-22px_rgba(0,0,0,0.72)] sm:p-6",
        isPressing && "ring-2 ring-white/55 shadow-[0_14px_38px_-10px_rgba(56,189,248,0.65)]"
      )}
      style={{
        background: appearance.bgGradient,
        color: appearance.textColor,
        border: `1px solid ${appearance.borderColor}`,
        transformStyle: isShowcase ? "preserve-3d" : undefined,
      }}
    >
      {/* Ambient top-left light bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-12 h-44 w-56 rounded-full opacity-55 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 55%, transparent 80%)",
        }}
      />

      {/* Ambient bottom-right depth shade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-8 h-44 w-56 rounded-full opacity-45 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(0,0,0,0.35) 0%, transparent 72%)",
        }}
      />

      {/* Optional Subtle Pattern Watermark */}
      {patternBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: patternBg,
            backgroundSize: "54px 54px",
          }}
        />
      )}

      {/* Metallic top edge specular line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/60 to-transparent"
      />

      {/* Matte Glass Inner Highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.18] via-transparent to-black/[0.22]"
      />

      {/* Twinkling 4-point micro-stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={isShowcase ? { transform: "translateZ(16px)" } : undefined}
      >
        {CARD_SPARKLES.map((s, idx) => (
          <motion.svg
            key={idx}
            width={s.size}
            height={s.size}
            viewBox="0 0 16 16"
            fill="white"
            style={{ top: s.top, left: s.left }}
            className="absolute"
            animate={{ opacity: [0.18, 0.85, 0.18], scale: [0.85, 1.15, 0.85] }}
            transition={{
              duration: 2.8,
              delay: s.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" />
          </motion.svg>
        ))}
      </div>

      {/* 2-Line Vertical Monospace Serial along right edge (exact Telegram GRAM aesthetic) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3.5 right-2.5 top-3.5 flex flex-row-reverse items-center justify-center gap-0.5 font-mono text-[7.5px] font-semibold leading-none tracking-[0.12em] opacity-40 [writing-mode:vertical-rl] sm:text-[8px]"
      >
        <span>{serialLines[0]}</span>
        <span className="opacity-75">{serialLines[1]}</span>
      </div>

      {/* Card Interior Content */}
      <div
        className={cn(
          "relative z-10 flex h-full flex-col justify-between pr-6",
          isShowcase ? "min-h-0" : "min-h-[138px] sm:min-h-[152px]"
        )}
        style={isShowcase ? { transform: "translateZ(24px)" } : undefined}
      >
        {/* Top subtle badges row if user chose extra emojis */}
        <div className="flex items-center justify-between">
          {badges.length > 0 ? (
            <div className="flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-0.5 backdrop-blur-md">
              {badges.map((emoji, idx) => (
                <span key={`${emoji}-${idx}`} className="text-sm leading-none">
                  {emoji}
                </span>
              ))}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] opacity-65">
              BIOSPACE CARD
            </span>
          )}
        </div>

        {/* Middle Balance + Right QR + Floating 3D Winged Gold Medal */}
        <div className="my-auto flex items-center justify-between gap-2 py-2">
          <div className="min-w-0 space-y-1">
            {showBalance ? (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <CrystalDiamondIcon
                    className={isShowcase ? "h-6 w-7" : "h-5 w-6 sm:h-6 sm:w-7"}
                  />
                  <span
                    className={cn(
                      "font-heading font-extrabold leading-none tracking-tight tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)]",
                      isShowcase
                        ? "text-[26px] sm:text-[32px]"
                        : "text-[24px] sm:text-[30px]"
                    )}
                  >
                    {formattedUzs}
                  </span>
                  <span
                    className={cn(
                      "font-bold uppercase tracking-tight",
                      isShowcase ? "text-base sm:text-xl" : "text-sm sm:text-lg"
                    )}
                    style={{ color: appearance.mutedColor }}
                  >
                    UZS
                  </span>
                </div>
                {showUsdSub && (
                  <p
                    className="pl-1 font-mono text-xs font-semibold tabular-nums sm:text-sm"
                    style={{ color: appearance.mutedColor }}
                  >
                    ${usdApprox}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2">
                <CrystalDiamondIcon className="h-5 w-6" />
                <span className="font-heading text-lg font-extrabold tracking-tight">
                  DONATE CARD
                </span>
              </div>
            )}
          </div>

          {/* Frosted Glass QR Square + 3D Winged Gold Medal floating right over its bottom-right */}
          <div
            className="relative shrink-0 mr-1"
            style={isShowcase ? { transformStyle: "preserve-3d" } : undefined}
          >
            <button
              type="button"
              onClick={onQrClick}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="Donat yuborish va QR kod"
              className={cn(
                "flex items-center justify-center rounded-[14px] border border-white/55 shadow-[0_10px_22px_rgba(0,0,0,0.22)] backdrop-blur-md transition-transform duration-200 hover:scale-105 active:scale-95",
                isShowcase ? "h-12 w-14 sm:h-14 sm:w-16" : "h-11 w-[52px] sm:h-12 sm:w-14"
              )}
              style={{
                backgroundColor: appearance.qrBg,
                color: appearance.qrColor,
              }}
            >
              <QrCode className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.1} />
            </button>

            {/* 3D Winged Gold Medal popping out with real Z-depth parallax */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -right-5"
              style={isShowcase ? { transform: "translateZ(38px)" } : undefined}
            >
              <WingedGoldMedal
                className={isShowcase ? "h-[68px] w-[84px]" : "h-[56px] w-[70px] sm:h-[62px] sm:w-[76px]"}
              />
            </div>
          </div>
        </div>

        {/* Bottom-Left BIO Display Name + Subtle Dual-Gesture Hint */}
        <div className="flex items-end justify-between gap-2 pt-2">
          <p className="truncate font-heading text-xs font-extrabold uppercase tracking-[0.09em] opacity-95 sm:text-[13px]">
            {holderName}
          </p>
          {!isShowcase && (
            <span
              className="hidden shrink-0 rounded-full bg-black/15 px-2 py-0.5 text-[9.5px] font-semibold tracking-wide opacity-75 backdrop-blur-xs transition-opacity group-hover:opacity-100 sm:inline-flex"
              style={{ color: appearance.textColor }}
            >
              Bosish: donat · Ushlab: 3D
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Full-Screen Interactive 3D Card Showcase Inspector (opened by holding / long-pressing the card).
 * Matches the uploaded Telegram GRAM 3D inspect video: blurred bokeh backdrop, smooth touch/mouse
 * 3D drag-to-tilt with spring return, moving specular foil sheen, and "Bu qanday ishlaydi?" button.
 */
function Card3DShowcaseOverlay({
  open,
  onClose,
  onOpenDonate,
  cardProps,
}: {
  open: boolean;
  onClose: () => void;
  onOpenDonate: () => void;
  cardProps: Omit<CardSurfaceProps, "isShowcase" | "isPressing" | "onQrClick">;
}) {
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(30);

  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 18, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 18, mass: 0.6 });
  const glareX = useSpring(rawGlareX, { stiffness: 180, damping: 22 });
  const glareY = useSpring(rawGlareY, { stiffness: 180, damping: 22 });

  const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 28%, transparent 65%)`;

  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const draggedDistanceRef = useRef(0);

  useEffect(() => {
    if (!open) {
      setHowItWorksOpen(false);
      rawRotateX.set(0);
      rawRotateY.set(0);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, rawRotateX, rawRotateY]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    draggedDistanceRef.current = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      draggedDistanceRef.current = Math.max(draggedDistanceRef.current, Math.hypot(dx, dy));

      const clampedY = Math.max(-32, Math.min(32, dx * 0.22));
      const clampedX = Math.max(-24, Math.min(24, -dy * 0.22));
      rawRotateY.set(clampedY);
      rawRotateX.set(clampedX);
      rawGlareX.set(Math.max(10, Math.min(90, 50 + clampedY * 1.4)));
      rawGlareY.set(Math.max(10, Math.min(90, 42 - clampedX * 1.5)));
    } else if (e.pointerType === "mouse") {
      // Gentle hover tilt on desktop even before clicking
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rawRotateY.set(nx * 24);
      rawRotateX.set(-ny * 18);
      rawGlareX.set(50 + nx * 70);
      rawGlareY.set(50 + ny * 60);
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const moved = draggedDistanceRef.current;
    dragOriginRef.current = null;
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawGlareX.set(50);
    rawGlareY.set(30);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    // Tap (not drag) on empty backdrop closes the showcase
    if (moved < 10 && e.target === e.currentTarget && !howItWorksOpen) {
      onClose();
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="3D Karta dizayni ko'rinishi"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26 }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed inset-0 z-[9998] flex flex-col items-center justify-between overflow-hidden bg-[#070b12]/80 px-5 pb-9 pt-6 backdrop-blur-2xl touch-none select-none"
        >
          {/* Dreamy Blurred Ambient Bokeh Orbs (matching the video's soft green/blue glow) */}
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, 18, -12, 0], y: [0, -14, 12, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -left-16 bottom-12 h-72 w-72 rounded-full blur-[95px]"
            style={{ background: cardProps.appearance.glowSecondary }}
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, -20, 14, 0], y: [0, 16, -12, 0] }}
            transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-14 top-16 h-80 w-80 rounded-full blur-[105px]"
            style={{ background: cardProps.appearance.glowPrimary }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-24 right-1/4 h-56 w-56 rounded-full bg-emerald-400/20 blur-[95px]"
          />

          {/* Top Bar */}
          <div className="relative z-20 flex w-full max-w-md items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
              <Hand className="h-3.5 w-3.5 text-sky-300" />
              <span>Aylantirish uchun suring</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="Yopish"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Center 3D Interactive Card */}
          <div
            className="relative z-10 flex w-full max-w-[390px] items-center justify-center"
            style={{ perspective: 1100 }}
          >
            <motion.div
              initial={{ scale: 0.84, opacity: 0, rotateX: 14 }}
              animate={{ scale: 1, opacity: 1, rotateX: 0 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ type: "spring", stiffness: 250, damping: 24 }}
              style={{
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }}
              className="relative w-full will-change-transform"
            >
              <CardSurface
                {...cardProps}
                isShowcase
                onQrClick={(e) => {
                  e.stopPropagation();
                  onClose();
                  onOpenDonate();
                }}
              />

              {/* Live Tilt-Reactive Specular Holographic Foil Glare */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[24px] mix-blend-overlay"
                style={{ background: glareBg }}
              />
            </motion.div>
          </div>

          {/* Bottom Signature Glass Pill Button ("Bu qanday ishlaydi?") */}
          <div className="relative z-20 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHowItWorksOpen(true);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-full border border-sky-300/35 bg-gradient-to-b from-sky-400/80 to-blue-600/85 px-6 py-2.5 text-[14px] font-semibold tracking-[-0.01em] text-white shadow-[0_12px_30px_-6px_rgba(37,99,235,0.65)] backdrop-blur-md transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
            >
              Bu qanday ishlaydi?
            </button>
          </div>

          {/* "Bu qanday ishlaydi?" Frosted Sheet */}
          <AnimatePresence>
            {howItWorksOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setHowItWorksOpen(false);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 p-4 backdrop-blur-xs sm:items-center"
              >
                <motion.div
                  initial={{ y: 40, scale: 0.96, opacity: 0 }}
                  animate={{ y: 0, scale: 1, opacity: 1 }}
                  exit={{ y: 30, scale: 0.96, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 280, damping: 26 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-[28px] border border-white/15 bg-[#121722]/95 p-6 text-white shadow-2xl backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-lg font-extrabold">
                      BioSpace Donat Kartasi
                    </h3>
                    <button
                      type="button"
                      onClick={() => setHowItWorksOpen(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-3 text-xs leading-relaxed text-white/80">
                    <div className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-3">
                      <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                      <div>
                        <p className="font-bold text-white">1 marta bosish — Donat</p>
                        <p>Karta ustiga bir marta bossangiz, Click orqali tezkor donat oynasi ochiladi.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-3">
                      <Hand className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <div>
                        <p className="font-bold text-white">Ushlab turish — 3D Dizayn</p>
                        <p>Kartani ushlab tursangiz, 3D rejimda ochilib barmog&apos;ingiz bilan aylantirib tomosha qilishingiz mumkin.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-3">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <div>
                        <p className="font-bold text-white">100% Maxfiy va xavfsiz</p>
                        <p>Muallifning haqiqiy bank karta raqamlari hech kimga ko&apos;rsatilmaydi.</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setHowItWorksOpen(false)}
                      className="flex-1 rounded-full bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                    >
                      Yopish
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHowItWorksOpen(false);
                        onClose();
                        onOpenDonate();
                      }}
                      className="flex-1 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 py-2.5 text-xs font-extrabold text-white shadow-lg hover:opacity-95 cursor-pointer"
                    >
                      Donat yuborish
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function PublicCreatorCard({
  profile,
  usdUzsRate = 12800,
  inPreview = false,
  className,
}: PublicCreatorCardProps) {
  const [balanceUzs, setBalanceUzs] = useState<number>(profile.cardBalanceUzs ?? 0);
  const [modalOpen, setModalOpen] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [isPressing, setIsPressing] = useState(false);

  const [amountInput, setAmountInput] = useState("25000");
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Dual-gesture state refs (Tap = Donate, Hold >= 320ms = 3D Card Showcase)
  const holdTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsPressing(false);
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setBalanceUzs(profile.cardBalanceUzs ?? 0);
  }, [profile.cardBalanceUzs]);

  // Handle Click checkout return (?donate_tx=...) & QR deep-link (?donate=1) on live bio page
  useEffect(() => {
    if (inPreview || typeof window === "undefined" || !profile.username) return;
    const params = new URLSearchParams(window.location.search);
    const donateTx = params.get("donate_tx");
    const openDonate = params.get("donate");

    if (donateTx) {
      fetch(`/api/card/donate?click_tx=${encodeURIComponent(donateTx)}`)
        .then((r) => r.json())
        .then(async (resData) => {
          if (resData?.paid) {
            toast.success("Rahmat! Donatingiz muvaffaqiyatli yuborildi!");
            const fresh = await fetch(
              `/api/card/donate?username=${encodeURIComponent(profile.username)}`,
              { cache: "no-store" }
            ).then((r) => r.json());
            if (typeof fresh?.cardBalanceUzs === "number") {
              setBalanceUzs(fresh.cardBalanceUzs);
            }
          } else {
            toast.info("Click to'lovi tasdiqlanishi kutilmoqda...");
          }
          window.history.replaceState({}, "", `/${profile.username}`);
        })
        .catch(() => {});
    } else if (openDonate === "1") {
      setModalOpen(true);
    }
  }, [inPreview, profile.username]);

  // Generate QR code pointing to direct donate page URL when modal opens
  useEffect(() => {
    if (!modalOpen || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    if (profile.username) {
      const donateUrl = `${window.location.origin}/${encodeURIComponent(profile.username)}?donate=1`;
      QRCode.toDataURL(donateUrl, {
        width: 180,
        margin: 1,
        color: { dark: "#09090b", light: "#ffffff" },
      })
        .then((url) => setQrDataUrl(url))
        .catch(() => {});
    }

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, profile.username]);

  const badges = useMemo(() => {
    if (Array.isArray(profile.cardBadges)) return profile.cardBadges.slice(0, 3);
    return parseCardBadges(profile.cardBadgesJson);
  }, [profile.cardBadges, profile.cardBadgesJson]);

  const appearance = useMemo(
    () =>
      resolveCardAppearance({
        cardPreset: profile.cardPreset,
        cardBgColor: profile.cardBgColor,
        cardBgSecondary: profile.cardBgSecondary,
        cardTextColor: profile.cardTextColor,
      }),
    [profile.cardPreset, profile.cardBgColor, profile.cardBgSecondary, profile.cardTextColor]
  );

  const patternBg = useMemo(() => {
    const pattern = (profile.cardPattern || "none") as CardPatternId;
    return renderPatternSvg(pattern);
  }, [profile.cardPattern]);

  const serialLines = useMemo(() => getPublicCardSerialLines(profile.id), [profile.id]);

  // Show BIO displayName at bottom; fallback to username if displayName is empty
  const holderName =
    (profile.displayName || "").trim() ||
    (profile.username || "").trim() ||
    "CREATOR";
  const showBalance = profile.cardShowBalance !== false;
  const formattedUzs = balanceUzs.toLocaleString("ru-RU");
  const usdApprox = (balanceUzs / Math.max(1000, usdUzsRate)).toFixed(2);
  const showUsdSub = (profile.cardCurrencyMode || "UZS_USD") === "UZS_USD";

  // Dual-gesture handlers: Short click -> Donate modal, Hold (>= 320ms) -> 3D Showcase
  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    longPressTriggeredRef.current = false;
    pressOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsPressing(true);

    holdTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setIsPressing(false);
      holdTimerRef.current = null;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(18);
        } catch {}
      }
      setInspectOpen(true);
    }, LONG_PRESS_MS);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressOriginRef.current || holdTimerRef.current === null) return;
    const dist = Math.hypot(
      e.clientX - pressOriginRef.current.x,
      e.clientY - pressOriginRef.current.y
    );
    if (dist > MOVE_CANCEL_PX) {
      clearHoldTimer();
      pressOriginRef.current = null;
    }
  };

  const handleCardPointerEnd = () => {
    clearHoldTimer();
    pressOriginRef.current = null;
  };

  const handleCardClick = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    setModalOpen(true);
  };

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inPreview) {
      toast.info("Bu ko'rinish preview rejimi — haqiqiy sahifada Click to'lovi ishlaydi");
      return;
    }

    const numericAmount = Math.round(Number(amountInput));
    if (!Number.isFinite(numericAmount) || numericAmount < 5000) {
      toast.error("Minimal donat summasi 5 000 so'm");
      return;
    }

    setIsPaying(true);
    try {
      const res = await fetch("/api/card/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: profile.username,
          amountUzs: numericAmount,
          donorName: donorName.trim() || null,
          message: message.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Click to'lovini boshlab bo'lmadi");

      if (json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }
      throw new Error("Click manzili olinmadi");
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setIsPaying(false);
    }
  };

  const sharedCardProps = {
    holderName,
    showBalance,
    formattedUzs,
    usdApprox,
    showUsdSub,
    serialLines,
    appearance,
    patternBg,
    badges,
  };

  return (
    <>
      <div className={cn("w-full", className)}>
        <motion.div
          role="button"
          tabIndex={0}
          onPointerDown={handleCardPointerDown}
          onPointerMove={handleCardPointerMove}
          onPointerUp={handleCardPointerEnd}
          onPointerCancel={handleCardPointerEnd}
          onPointerLeave={handleCardPointerEnd}
          onClick={handleCardClick}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setModalOpen(true);
            }
          }}
          animate={{ scale: isPressing ? 0.972 : 1 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          aria-label={`${holderName} donat kartasi — bosish: donat, ushlab turish: 3D dizayn`}
          className="group relative w-full cursor-pointer select-none transition-transform duration-300 ease-out hover:-translate-y-0.5"
        >
          <CardSurface
            {...sharedCardProps}
            isPressing={isPressing}
            onQrClick={(e) => {
              e.stopPropagation();
              clearHoldTimer();
              setModalOpen(true);
            }}
          />
        </motion.div>
      </div>

      {/* Full-Screen 3D Card Showcase Inspector (Hold / Long-Press to open) */}
      <Card3DShowcaseOverlay
        open={inspectOpen}
        onClose={() => setInspectOpen(false)}
        onOpenDonate={() => setModalOpen(true)}
        cardProps={sharedCardProps}
      />

      {/* Interactive Click Donate + QR Modal (Single-Tap / Click to open) */}
      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[85dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border border-zinc-200/80 bg-white p-5 pb-6 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-50"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    <Heart className="h-3 w-3 fill-current" />
                    Donat yuborish
                  </span>
                  <h3 className="mt-2 font-heading text-xl font-extrabold uppercase tracking-tight">
                    {holderName}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Uzcard va Humo kartalari orqali Click bilan bir zumda qo&apos;llab-quvvatlang
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalOpen(false);
                  }}
                  className="relative z-20 flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-zinc-100 text-zinc-600 transition-colors hover:bg-zinc-200 active:scale-95 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Yopish"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {qrDataUrl && (
                <div className="flex items-center gap-3.5 rounded-2xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <img
                    src={qrDataUrl}
                    alt={`${holderName} QR`}
                    className="h-20 w-20 shrink-0 rounded-xl border border-zinc-200 bg-white p-1"
                  />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold">Telefondan skanerlang</p>
                    <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                      Kamerani qaratsangiz ushbu donat sahifasi darhol ochiladi. Karta raqami maxfiy saqlanadi.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleDonateSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold">Donat summasi (so&apos;m)</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAmountInput(String(amt))}
                        className={cn(
                          "rounded-xl border px-2 py-2 font-mono text-[11px] font-bold transition-colors",
                          Number(amountInput) === amt
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border-zinc-200 bg-transparent text-zinc-600 hover:border-zinc-300 dark:border-white/10 dark:text-zinc-300"
                        )}
                      >
                        {(amt / 1000).toFixed(0)}k
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={5000}
                    max={50000000}
                    step={1000}
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-transparent px-3 font-mono text-sm font-bold focus:border-emerald-500 focus:outline-none dark:border-white/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      Ismingiz (ixtiyoriy)
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Masalan: Aziz"
                      className="h-10 w-full rounded-xl border border-zinc-200 bg-transparent px-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      Tilak / Xabar (ixtiyoriy)
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Omad! Ijodingiz zo'r"
                      className="h-10 w-full rounded-xl border border-zinc-200 bg-transparent px-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPaying}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 text-xs font-extrabold text-white shadow-lg transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {isPaying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                  <span>
                    Click orqali donat qilish ({Math.round(Number(amountInput || 0)).toLocaleString("ru-RU")} so&apos;m)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setInspectOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200/80 py-2 text-[11px] font-bold text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                  <span>Kartani 3D rejimda ko&apos;rish</span>
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Xavfsiz Click to&apos;lovi · Muallif karta raqamlari sir saqlanadi</span>
                </p>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
