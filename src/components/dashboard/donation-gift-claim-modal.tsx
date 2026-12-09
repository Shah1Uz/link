"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Wallet, X } from "lucide-react";

export interface DonationGiftDialogProps {
  open: boolean;
  onClose: () => void;
  giftAmountUzs: number;
  previousBalanceUzs: number;
  newBalanceUzs: number;
  donorName?: string | null;
  message?: string | null;
  giftCount?: number;
  isPreview?: boolean;
  onClaim?: () => Promise<void> | void;
}

type AnimStage = "idle" | "tilting" | "unboxing" | "morphing" | "merging" | "done";

interface SparkleParticle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  delay: number;
  duration: number;
  kind: "dot" | "star";
  tint: string;
}

function formatAmount(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Photorealistic 3D-shaded cream gift box with glossy coral-red satin ribbon & bow.
 * Smoothly transitions between isometric perspective (idle) and top-down square (tilting/unboxing).
 */
function GiftBox3D({
  stage,
  amountLabel,
}: {
  stage: AnimStage;
  amountLabel: string;
}) {
  const isTopDown = stage === "tilting" || stage === "unboxing";
  const lidOpen = stage === "unboxing";

  return (
    <div className="relative flex h-[176px] w-[260px] items-center justify-center">
      {/* Soft ambient floor shadow */}
      <motion.div
        animate={{
          scale: lidOpen ? 0.88 : isTopDown ? 0.96 : 1,
          opacity: lidOpen ? 0.25 : 0.42,
        }}
        transition={{ duration: 0.45 }}
        className="pointer-events-none absolute bottom-3 h-7 w-40 rounded-full bg-black/30 blur-xl"
      />

      {/* Inner gift base (always revealed when lid slides off in unboxing) */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{
          scale: lidOpen ? 1 : 0.88,
          opacity: lidOpen ? 1 : 0,
        }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex h-[116px] w-[116px] items-center justify-center rounded-[22px] border border-[#e7dfd4] bg-gradient-to-br from-[#faf6f0] via-[#f1e9dd] to-[#e4d9ca] shadow-[inset_0_2px_10px_rgba(255,255,255,0.9),0_14px_30px_rgba(0,0,0,0.12)]"
      >
        <motion.div
          initial={{ scale: 0.65, y: 8, opacity: 0 }}
          animate={
            lidOpen
              ? { scale: 1.06, y: 0, opacity: 1 }
              : { scale: 0.65, y: 8, opacity: 0 }
          }
          transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="text-center whitespace-nowrap"
        >
          <span className="font-heading text-[28px] font-black tracking-[-0.04em] text-[#111318] drop-shadow-[0_2px_10px_rgba(255,255,255,0.9)]">
            {amountLabel}
          </span>
        </motion.div>
      </motion.div>

      {/* Isometric 3D Gift Box (visible in idle, morphs smoothly into top-down square) */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        initial={{ x: -210, rotate: -7, opacity: 0.25 }}
        animate={
          stage === "idle"
            ? { x: 0, rotate: 0, opacity: 1, y: [0, -4, 0] }
            : stage === "tilting"
              ? { x: 0, rotate: 0, opacity: 1, y: 0, scale: 1.03 }
              : { x: 0, rotate: 0, opacity: 1, y: 0 }
        }
        transition={
          stage === "idle"
            ? {
                x: { type: "spring", stiffness: 165, damping: 18, mass: 0.9 },
                rotate: { type: "spring", stiffness: 165, damping: 18 },
                opacity: { duration: 0.35 },
                y: { repeat: Infinity, duration: 2.8, ease: "easeInOut", delay: 0.4 },
              }
            : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Stage 1: Isometric 3D SVG Box */}
        <motion.svg
          viewBox="0 0 220 200"
          className="h-[164px] w-[180px] drop-shadow-[0_18px_22px_rgba(60,42,28,0.22)]"
          animate={{
            opacity: isTopDown ? 0 : 1,
            scale: isTopDown ? 0.86 : 1,
            rotateX: isTopDown ? 35 : 0,
          }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="boxTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbf8f3" />
              <stop offset="100%" stopColor="#ede4d7" />
            </linearGradient>
            <linearGradient id="boxLeft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#efe7db" />
              <stop offset="100%" stopColor="#dfd3c2" />
            </linearGradient>
            <linearGradient id="boxRight" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#dcd0be" />
              <stop offset="100%" stopColor="#c7b8a3" />
            </linearGradient>
            <linearGradient id="ribbonMain" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ec7468" />
              <stop offset="55%" stopColor="#d95349" />
              <stop offset="100%" stopColor="#b93b33" />
            </linearGradient>
            <linearGradient id="ribbonDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c8483f" />
              <stop offset="100%" stopColor="#9c2d27" />
            </linearGradient>
            <linearGradient id="bowShine" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5958a" />
              <stop offset="45%" stopColor="#dd5a50" />
              <stop offset="100%" stopColor="#b2362f" />
            </linearGradient>
          </defs>

          {/* Left wall */}
          <path
            d="M42 82 L116 106 L116 176 Q116 180 112 179 L46 156 Q42 154 42 149 Z"
            fill="url(#boxLeft)"
          />
          {/* Right wall */}
          <path
            d="M116 106 L178 82 L178 148 Q178 153 174 155 L120 179 Q116 180 116 176 Z"
            fill="url(#boxRight)"
          />
          {/* Lid lip shadow */}
          <path
            d="M42 87 L116 112 L178 87 L178 93 L116 118 L42 93 Z"
            fill="rgba(75,55,35,0.16)"
          />
          {/* Lid left bevel */}
          <path
            d="M36 74 L116 100 L116 112 L36 86 Z"
            fill="#f2ebe0"
          />
          {/* Lid right bevel */}
          <path
            d="M116 100 L184 74 L184 86 L116 112 Z"
            fill="#d9ccb9"
          />
          {/* Lid top diamond */}
          <path
            d="M36 74 L106 50 Q110 49 114 50 L184 74 L116 100 Z"
            fill="url(#boxTop)"
          />

          {/* Ribbon on left face */}
          <path d="M70 91 L87 97 L87 170 L70 164 Z" fill="url(#ribbonMain)" />
          {/* Ribbon on right face */}
          <path d="M141 97 L157 90 L157 162 L141 169 Z" fill="url(#ribbonDark)" />

          {/* Ribbon across top face (two crossed bands) */}
          <path d="M67 63 L85 57 L158 83 L140 90 Z" fill="url(#ribbonMain)" />
          <path d="M135 58 L153 64 L88 90 L70 84 Z" fill="url(#ribbonMain)" />

          {/* Ribbon tails draped on top */}
          <path
            d="M107 69 C96 76 89 82 82 88 L95 90 C102 83 108 77 114 72 Z"
            fill="url(#ribbonDark)"
            opacity="0.85"
          />
          <path
            d="M115 70 C127 76 135 83 142 88 L128 91 C121 84 115 78 109 73 Z"
            fill="url(#ribbonDark)"
            opacity="0.85"
          />

          {/* 3D Satin Bow Loops */}
          <path
            d="M110 66 C94 40 62 40 64 59 C66 72 90 73 108 69 Z"
            fill="url(#bowShine)"
          />
          <path
            d="M106 66 C94 50 75 50 75 59 C76 66 90 67 104 67 Z"
            fill="#9e2f29"
            opacity="0.45"
          />
          <path
            d="M112 66 C128 38 160 40 156 59 C153 72 130 73 114 69 Z"
            fill="url(#bowShine)"
          />
          <path
            d="M116 66 C128 50 146 50 145 59 C144 66 130 67 118 67 Z"
            fill="#9e2f29"
            opacity="0.42"
          />
          {/* Extra upper bow curls */}
          <path
            d="M110 64 C98 34 80 30 85 48 C88 57 98 62 109 65 Z"
            fill="url(#ribbonMain)"
          />
          <path
            d="M112 64 C124 34 142 30 137 48 C134 57 124 62 113 65 Z"
            fill="url(#ribbonMain)"
          />
          {/* Center satin knot */}
          <ellipse cx="111" cy="66" rx="9" ry="7.5" fill="#d34c43" />
          <ellipse cx="109" cy="64" rx="4" ry="2.5" fill="#f9aba2" opacity="0.7" />
        </motion.svg>

        {/* Stage 2 & 3: Top-Down Square Gift Lid that flies off cleanly to the right */}
        <motion.div
          className="pointer-events-none absolute flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.85, x: 0, y: 0, rotate: 0 }}
          animate={
            stage === "tilting"
              ? { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }
              : stage === "unboxing"
                ? { opacity: 0, scale: 0.94, x: 96, y: -10, rotate: 16 }
                : { opacity: 0, scale: 0.85, x: 0, y: 0, rotate: 0 }
          }
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg
            viewBox="0 0 140 140"
            className="h-[126px] w-[126px] drop-shadow-[0_14px_24px_rgba(60,42,28,0.22)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="lidFlatBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#faf6f0" />
                <stop offset="100%" stopColor="#e6dbcb" />
              </linearGradient>
              <linearGradient id="lidRibbon" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ef7a6e" />
                <stop offset="55%" stopColor="#db554a" />
                <stop offset="100%" stopColor="#ba3b32" />
              </linearGradient>
            </defs>
            <rect
              x="10"
              y="10"
              width="120"
              height="120"
              rx="20"
              fill="url(#lidFlatBg)"
              stroke="#ded2c1"
              strokeWidth="1.5"
            />
            {/* Crossed satin ribbon */}
            <rect x="59" y="10" width="22" height="120" fill="url(#lidRibbon)" />
            <rect x="10" y="59" width="120" height="22" fill="url(#lidRibbon)" />
            {/* Satin bow on top-down lid */}
            <path d="M70 70 C48 44 26 52 34 70 C40 84 58 78 70 70 Z" fill="#e66459" />
            <path d="M70 70 C92 44 114 52 106 70 C100 84 82 78 70 70 Z" fill="#e66459" />
            <path d="M70 70 C46 88 32 102 44 108 C56 112 66 90 70 70 Z" fill="#cc483e" />
            <path d="M70 70 C94 88 108 102 96 108 C84 112 74 90 70 70 Z" fill="#cc483e" />
            <circle cx="70" cy="70" r="10" fill="#d84f45" />
            <circle cx="67" cy="67" r="3.5" fill="#f9afa6" opacity="0.7" />
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Frosted iridescent glass Wallet Card (matches frames 00:05 → 00:08)
 * with floating donation amount merge, radial stardust particle burst, and live balance roll-up.
 */
function FrostedWalletCard({
  stage,
  giftLabel,
  displayedBalance,
  subtitleLabel,
}: {
  stage: AnimStage;
  giftLabel: string;
  displayedBalance: number;
  subtitleLabel: string;
}) {
  const showBurst = stage === "merging" || stage === "done";

  const particles = useMemo<SparkleParticle[]>(() => {
    const tints = ["#ffffff", "#e0f2fe", "#fef3c7", "#dbeafe", "#ffffff"];
    return Array.from({ length: 38 }, (_, i) => {
      const seed = (i * 137.508) % 360;
      const rad = (seed * Math.PI) / 180;
      const ring = i % 3 === 0 ? 1.15 : i % 3 === 1 ? 0.85 : 0.55;
      return {
        id: i,
        angle: rad,
        distance: (48 + ((i * 23) % 72)) * ring,
        size: i % 5 === 0 ? 8 : 2.5 + ((i * 7) % 4),
        delay: (i % 7) * 0.025,
        duration: 0.72 + (i % 4) * 0.14,
        kind: i % 5 === 0 ? "star" : "dot",
        tint: tints[i % tints.length],
      };
    });
  }, []);

  return (
    <motion.div
      initial={{ scale: 0.68, opacity: 0, y: 8 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      className="relative h-[164px] w-[274px] overflow-hidden rounded-[22px] border border-white/40 shadow-[0_20px_48px_-12px_rgba(20,30,60,0.34)] select-none"
      style={{
        background:
          "radial-gradient(circle at 86% 24%, rgba(255,255,255,0.95) 0%, rgba(235,241,250,0.72) 26%, rgba(110,145,205,0.42) 52%, rgba(22,31,56,0.96) 100%), linear-gradient(135deg, #16203a 0%, #2a477c 45%, #cbd5e1 85%, #d6b68a 100%)",
      }}
    >
      {/* Frosted holographic light blobs matching the video's atmospheric glass */}
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(219,234,254,0.6) 50%, transparent 75%)",
        }}
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-10 h-36 w-52 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(96,165,250,0.55) 0%, rgba(191,219,254,0.28) 55%, transparent 80%)",
        }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-4 h-24 w-32 rounded-full blur-xl"
        style={{
          background:
            "radial-gradient(circle, rgba(253,230,138,0.42) 0%, rgba(255,255,255,0.25) 60%, transparent 85%)",
        }}
      />

      {/* Soft diagonal glass sweep sheen */}
      <motion.div
        initial={{ x: "-130%" }}
        animate={stage === "done" ? { x: "230%" } : { x: "-130%" }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
      />

      {/* Top-left wallet wordmark */}
      <div className="relative z-10 flex items-center gap-1.5 px-5 pt-4 text-white/95">
        <Wallet className="h-3.5 w-3.5 stroke-[2.2]" />
        <span className="text-[13px] font-semibold tracking-[-0.01em]">wallet</span>
      </div>

      {/* Floating Donated Amount — swoops down & merges into balance */}
      <motion.div
        initial={{ y: -8, x: 0, scale: 1.08, opacity: 1 }}
        animate={
          stage === "morphing"
            ? { y: -2, x: 0, scale: 1, opacity: 1 }
            : stage === "merging" || stage === "done"
              ? { y: 46, x: -46, scale: 0.48, opacity: 0 }
              : { y: -8, x: 0, scale: 1.08, opacity: 1 }
        }
        transition={{
          duration: stage === "merging" ? 0.56 : 0.42,
          ease: [0.34, 1.05, 0.64, 1],
        }}
        className="pointer-events-none absolute inset-x-0 top-[34px] z-20 flex justify-center"
      >
        <span className="font-heading text-[34px] font-black tracking-[-0.04em] text-white drop-shadow-[0_6px_22px_rgba(15,23,42,0.45)]">
          {giftLabel}
        </span>
      </motion.div>

      {/* Radial Glittering Stardust Sparkle Burst on Merge */}
      {showBurst && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {/* Expanding luminous flash ring */}
          <motion.div
            initial={{ scale: 0.15, opacity: 0.9 }}
            animate={{ scale: 2.35, opacity: 0 }}
            transition={{ duration: 0.78, ease: "easeOut" }}
            className="absolute bottom-6 left-14 h-20 w-20 rounded-full bg-white/55 blur-md"
          />

          {particles.map((p) => {
            const dx = Math.cos(p.angle) * p.distance;
            const dy = Math.sin(p.angle) * p.distance;
            return (
              <motion.div
                key={p.id}
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: dx,
                  y: dy,
                  scale: [0, 1.25, 0],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute bottom-[42px] left-[76px]"
              >
                {p.kind === "star" ? (
                  <svg
                    width={p.size + 4}
                    height={p.size + 4}
                    viewBox="0 0 16 16"
                    fill={p.tint}
                    className="drop-shadow-[0_0_6px_rgba(255,255,255,0.95)]"
                  >
                    <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" />
                  </svg>
                ) : (
                  <span
                    style={{
                      width: p.size,
                      height: p.size,
                      backgroundColor: p.tint,
                    }}
                    className="block rounded-full shadow-[0_0_8px_rgba(255,255,255,0.95)]"
                  />
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Bottom-left Live Wallet Balance */}
      <div className="absolute bottom-4 left-5 right-5 z-10">
        <motion.div
          animate={
            stage === "merging"
              ? { scale: [1, 1.09, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.45, delay: 0.16 }}
          className="origin-left font-heading text-[24px] font-black leading-tight tracking-[-0.03em] text-white tabular-nums drop-shadow-[0_2px_10px_rgba(15,23,42,0.45)]"
        >
          {formatAmount(displayedBalance)}{" "}
          <span className="text-[13px] font-extrabold text-white/85">UZS</span>
        </motion.div>
        <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium text-white/80">
          <Clock className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{subtitleLabel}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function DonationGiftClaimDialog({
  open,
  onClose,
  giftAmountUzs,
  previousBalanceUzs,
  newBalanceUzs,
  donorName,
  message,
  giftCount = 1,
  isPreview = false,
  onClaim,
}: DonationGiftDialogProps) {
  const [stage, setStage] = useState<AnimStage>("idle");
  const [displayedBalance, setDisplayedBalance] = useState(previousBalanceUzs);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    if (open) {
      clearTimers();
      setStage("idle");
      setDisplayedBalance(previousBalanceUzs);
    } else {
      clearTimers();
    }
    return clearTimers;
  }, [open, previousBalanceUzs]);

  const animateBalanceRollup = (from: number, to: number, durationMs = 760) => {
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedBalance(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handlePrimaryClick = async () => {
    if (stage === "done") {
      onClose();
      return;
    }
    if (stage !== "idle") return;

    // Kick off persistence in parallel without blocking the smooth 60fps choreography
    if (onClaim) {
      Promise.resolve(onClaim()).catch((err) =>
        console.error("Failed to persist donation claim:", err)
      );
    }

    setStage("tilting");

    timersRef.current.push(
      window.setTimeout(() => {
        setStage("unboxing");
      }, 480)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setStage("morphing");
      }, 1220)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setStage("merging");
        animateBalanceRollup(previousBalanceUzs, newBalanceUzs, 760);
      }, 2050)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setStage("done");
      }, 2850)
    );
  };

  const giftLabel = `+${formatAmount(giftAmountUzs)}`;
  const showWalletCard =
    stage === "morphing" || stage === "merging" || stage === "done";

  const titleText =
    giftCount > 1
      ? `claim your ${giftCount} gifts`
      : donorName
        ? `claim your gift from ${donorName}`
        : "claim your donation gift";

  const subtitleText = message
    ? `“${message}”`
    : stage === "done"
      ? "added to your BioSpace Wallet"
      : "ready in your BioSpace Wallet";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-3 pb-5 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => {
            if (stage === "idle" || stage === "done") onClose();
          }}
        >
          <motion.div
            initial={{ y: 56, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[388px] overflow-hidden rounded-[34px] bg-white px-6 pb-6 pt-7 text-center shadow-[0_30px_70px_-15px_rgba(0,0,0,0.42)]"
          >
            {/* Preview pill / subtle close button */}
            {isPreview && (
              <span className="absolute left-5 top-5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Preview
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Animated Visual Stage */}
            <div className="relative mx-auto flex h-[186px] w-full items-center justify-center overflow-hidden">
              {!showWalletCard ? (
                <GiftBox3D stage={stage} amountLabel={giftLabel} />
              ) : (
                <FrostedWalletCard
                  stage={stage}
                  giftLabel={giftLabel}
                  displayedBalance={displayedBalance}
                  subtitleLabel={
                    stage === "done" ? "balance updated" : "adding to wallet"
                  }
                />
              )}
            </div>

            {/* Clean Apple/CRED-style minimal text */}
            <div className="mt-2 px-2">
              <h2 className="font-heading text-[20px] font-bold tracking-[-0.025em] text-[#111318]">
                {titleText}
              </h2>
              <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#6b7280]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#8c93a0]" />
                <span className="line-clamp-2">{subtitleText}</span>
              </p>
            </div>

            {/* Full-width Black Pill CTA */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handlePrimaryClick}
              disabled={stage !== "idle" && stage !== "done"}
              className="mt-6 flex h-[50px] w-full items-center justify-center rounded-full bg-[#09090b] text-[15px] font-semibold tracking-[-0.01em] text-white shadow-[0_8px_22px_rgba(0,0,0,0.18)] transition-colors hover:bg-[#1a1a1f] disabled:cursor-default cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={stage === "done" ? "done" : "claim"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {stage === "done" ? "Done" : "Claim now"}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface UnclaimedGiftsPayload {
  gifts: Array<{
    id: string;
    grossAmountUzs: number;
    netCreatorUzs: number;
    donorName: string | null;
    message: string | null;
    completedAt: string;
  }>;
  totalUnclaimedNetUzs: number;
  previousBalanceUzs: number;
  newBalanceUzs: number;
}

/**
 * Automatically checks for newly received unclaimed donations whenever the user opens the dashboard.
 * When a supporter donates to this user, this exact gift animation pops up once until claimed.
 */
export function DonationGiftAutoWatcher() {
  const [payload, setPayload] = useState<UnclaimedGiftsPayload | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const checkGifts = async () => {
      try {
        const res = await fetch("/api/card/gifts", { cache: "no-store" });
        if (!res.ok) return;
        const data: UnclaimedGiftsPayload = await res.json();
        if (active && Array.isArray(data.gifts) && data.gifts.length > 0 && data.totalUnclaimedNetUzs > 0) {
          setPayload(data);
          setOpen(true);
        }
      } catch {
        // Silent background check
      }
    };

    const timer = window.setTimeout(checkGifts, 900);
    const onCustomRefresh = () => {
      checkGifts();
    };
    window.addEventListener("biospace:check-donation-gifts", onCustomRefresh);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("biospace:check-donation-gifts", onCustomRefresh);
    };
  }, []);

  if (!payload || payload.gifts.length === 0) return null;

  const latestGift = payload.gifts[payload.gifts.length - 1];

  return (
    <DonationGiftClaimDialog
      open={open}
      onClose={() => setOpen(false)}
      giftAmountUzs={payload.totalUnclaimedNetUzs}
      previousBalanceUzs={payload.previousBalanceUzs}
      newBalanceUzs={payload.newBalanceUzs}
      donorName={payload.gifts.length === 1 ? latestGift?.donorName : null}
      message={payload.gifts.length === 1 ? latestGift?.message : null}
      giftCount={payload.gifts.length}
      onClaim={async () => {
        const ids = payload.gifts.map((g) => g.id);
        await fetch("/api/card/gifts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ donationIds: ids }),
        });
      }}
    />
  );
}
