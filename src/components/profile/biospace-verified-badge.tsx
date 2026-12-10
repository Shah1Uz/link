"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Golden scalloped official seal icon matching the Linktree Verified Seal aesthetic. */
export function BioSpaceVerifiedSeal({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={cn("shrink-0 drop-shadow-[0_2px_6px_rgba(217,119,6,0.38)]", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bsVerifiedGold" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* 12-point scalloped official seal */}
      <path
        d="M14 1.4L16.7 3.4L20.1 2.8L21.3 6L24.5 7.2L23.9 10.6L25.9 13.3L23.9 16L24.5 19.4L21.3 20.6L20.1 23.8L16.7 23.2L14 25.2L11.3 23.2L7.9 23.8L6.7 20.6L3.5 19.4L4.1 16L2.1 13.3L4.1 10.6L3.5 7.2L6.7 6L7.9 2.8L11.3 3.4L14 1.4Z"
        fill="url(#bsVerifiedGold)"
      />
      {/* Crisp white checkmark */}
      <path
        d="M9.6 13.6L12.5 16.5L18.6 10.4"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface BioSpaceVerifiedBadgeProps {
  displayName: string;
  username: string;
  avatarUrl?: string | null;
  textColor?: string;
  className?: string;
}

export function BioSpaceVerifiedBadge({
  displayName,
  username,
  avatarUrl,
  textColor,
  className,
}: BioSpaceVerifiedBadgeProps) {
  const [open, setOpen] = useState(false);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setLearnMoreOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const cleanName = (displayName || "").trim() || `@${username}`;

  return (
    <>
      {/* Translucent "Verified" Pill Button on Public Profile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="BioSpace Verified"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/15 px-3 py-1 text-[12px] font-semibold tracking-[-0.01em] backdrop-blur-md transition-all duration-200 hover:scale-[1.03] hover:bg-black/25 active:scale-[0.98] cursor-pointer",
          className
        )}
        style={textColor ? { color: textColor } : undefined}
      >
        <BioSpaceVerifiedSeal className="h-4 w-4" />
        <span>Verified</span>
      </button>

      {/* Pure White Bottom-Sheet Verification Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="BioSpace Verified"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
              >
                <motion.div
                  initial={{ y: 90, opacity: 0.6 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 90, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-[440px] rounded-t-[30px] bg-white px-6 pb-9 pt-8 text-center text-[#111318] shadow-[0_-14px_55px_rgba(0,0,0,0.24)] sm:rounded-[30px]"
                >
                  {/* Top-Right Close Button */}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Yopish"
                    className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full text-[#111318]/70 transition-colors hover:bg-zinc-100 hover:text-[#111318] cursor-pointer"
                  >
                    <X className="h-5 w-5 stroke-[1.9]" />
                  </button>

                  {/* Centered Circular Avatar with Bottom-Right Golden Scalloped Seal */}
                  <div className="relative mx-auto flex h-[84px] w-[84px] items-center justify-center">
                    <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#d2e823] text-2xl font-black text-[#1e2330] shadow-md ring-1 ring-black/[0.06]">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={cleanName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Sparkles className="h-8 w-8 text-[#1e2330]" />
                      )}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-white p-[1.5px] shadow-sm">
                      <BioSpaceVerifiedSeal className="h-full w-full" />
                    </span>
                  </div>

                  {/* Title & Official Statement */}
                  <h3 className="mt-4 font-heading text-[22px] font-bold tracking-[-0.025em] text-[#111318]">
                    BioSpace Verified
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-[300px] text-[14px] leading-relaxed text-[#6b7280]">
                    You&apos;re looking at {cleanName}&apos;s official BioSpace.
                  </p>

                  {/* "Learn more." Expandable Official Explanation */}
                  <button
                    type="button"
                    onClick={() => setLearnMoreOpen((v) => !v)}
                    className="mt-1 inline-block text-[14px] font-medium text-[#6b7280] underline decoration-[#9ca3af] underline-offset-4 transition-colors hover:text-[#111318] cursor-pointer"
                  >
                    Learn more.
                  </button>

                  <AnimatePresence>
                    {learnMoreOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mx-auto mt-4 max-w-[340px] overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50 px-4 py-3 text-xs leading-relaxed text-[#4b5563]"
                      >
                        <p>
                          <strong>BioSpace Verified</strong> belgisi ushbu sahifa rasmiy ravishda
                          BioSpace administratsiyasi tomonidan tekshirilgan va tasdiqlanganligini
                          bildiradi.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
