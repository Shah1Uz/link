"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Images,
  Maximize2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  sanitizeMediaAspect,
  sanitizeMediaLayout,
  sanitizeMediaRadius,
  type MediaGalleryAspectId,
  type MediaGalleryItem,
  type MediaGalleryLayoutId,
} from "@/lib/media-gallery";

interface PublicMediaGalleryProps {
  items: MediaGalleryItem[];
  title?: string | null;
  layout?: string | null;
  radius?: string | null;
  aspect?: string | null;
  textColor?: string;
  surfaceColor?: string;
  borderColor?: string;
  compact?: boolean;
  inPreview?: boolean;
  className?: string;
}

function getAspectClass(aspect: MediaGalleryAspectId, itemAspect?: string | null) {
  const effective =
    itemAspect && itemAspect !== "auto" ? sanitizeMediaAspect(itemAspect) : aspect;
  if (effective === "portrait") return "aspect-[4/5]";
  if (effective === "landscape") return "aspect-[16/10]";
  return "aspect-square";
}

export function PublicMediaGallery({
  items,
  title = "Media",
  layout = "bento",
  radius = "24px",
  aspect = "square",
  textColor = "#ffffff",
  surfaceColor = "rgba(255,255,255,0.08)",
  borderColor = "rgba(255,255,255,0.14)",
  compact = false,
  inPreview = false,
  className,
}: PublicMediaGalleryProps) {
  const visibleItems = items.filter((item) => item.isEnabled !== false && Boolean(item.url));
  const resolvedLayout: MediaGalleryLayoutId = sanitizeMediaLayout(layout);
  const resolvedRadius = sanitizeMediaRadius(radius);
  const resolvedAspect: MediaGalleryAspectId = sanitizeMediaAspect(aspect);

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [unmutedId, setUnmutedId] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (lightboxIdx === null || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + visibleItems.length) % visibleItems.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, visibleItems.length]);

  if (visibleItems.length === 0) return null;

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.78), behavior: "smooth" });
  };

  const renderTile = (
    item: MediaGalleryItem,
    index: number,
    tileClassName: string
  ) => {
    const isVideo = item.type === "video";
    const isMuted = unmutedId !== item.id;

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!inPreview || !compact) setLightboxIdx(index);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!inPreview || !compact) setLightboxIdx(index);
          }
        }}
        aria-label={item.caption || (isVideo ? "Video ko'rish" : "Rasm ko'rish")}
        className={cn(
          "group relative cursor-pointer overflow-hidden bg-zinc-900/90 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.72)] transition-transform duration-300 ease-out active:scale-[0.985]",
          tileClassName
        )}
        style={{
          borderRadius: compact ? `min(${resolvedRadius}, 22px)` : resolvedRadius,
          border: `1px solid ${borderColor}`,
        }}
      >
        {isVideo ? (
          <video
            src={item.url}
            poster={item.posterUrl || undefined}
            autoPlay
            loop
            muted={isMuted}
            playsInline
            preload="metadata"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <img
            src={item.url}
            alt={item.caption || "Media"}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        )}

        {/* Inner glass specular rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15"
          style={{
            borderRadius: compact ? `min(${resolvedRadius}, 22px)` : resolvedRadius,
          }}
        />

        {/* Top controls bar (Video badge / Mute / Expand) */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 flex items-center justify-between gap-1.5",
            compact ? "p-2" : "p-3"
          )}
        >
          {isVideo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md ring-1 ring-white/15">
              <Film className="h-2.5 w-2.5 text-emerald-300" />
              {!compact && <span>VIDEO</span>}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            {isVideo && !compact && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setUnmutedId((prev) => (prev === item.id ? null : item.id));
                }}
                aria-label={isMuted ? "Ovozni yoqish" : "Ovozni o'chirish"}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md ring-1 ring-white/15 transition-colors hover:bg-black/75"
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                )}
              </button>
            )}

            {item.linkUrl && !compact && (
              <a
                href={item.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Havolani ochish"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-sm transition-transform hover:scale-105"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}

            {!compact && (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md ring-1 ring-white/15 transition-opacity duration-200 group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>

        {/* Bottom Caption Scrim */}
        {(item.caption || (compact && item.linkUrl)) && (
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent",
              compact ? "px-2.5 pb-2 pt-6" : "px-3.5 pb-3 pt-9"
            )}
          >
            {item.caption && (
              <p
                className={cn(
                  "line-clamp-2 font-semibold leading-snug text-white drop-shadow-sm",
                  compact ? "text-[10px]" : "text-xs sm:text-[13px]"
                )}
              >
                {item.caption}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const activeLightboxItem = lightboxIdx !== null ? visibleItems[lightboxIdx] : null;

  return (
    <div className={cn("w-full", compact ? "space-y-2" : "space-y-3", className)}>
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-full",
              compact ? "h-5 w-5" : "h-6 w-6"
            )}
            style={{ backgroundColor: surfaceColor, color: textColor }}
          >
            <Images className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
          </span>
          <span
            className={cn(
              "truncate font-bold uppercase tracking-[0.16em]",
              compact ? "text-[9.5px]" : "text-[11px]"
            )}
            style={{ color: textColor, opacity: 0.84 }}
          >
            {(title || "Media").trim() || "Media"}
          </span>
          <span
            className="rounded-full px-1.5 py-0.5 text-[9.5px] font-bold"
            style={{ backgroundColor: surfaceColor, color: textColor, opacity: 0.78 }}
          >
            {visibleItems.length}
          </span>
        </div>

        {resolvedLayout === "carousel" && visibleItems.length > 1 && !compact && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Oldingi"
              className="flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95"
              style={{
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`,
                color: textColor,
              }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Keyingi"
              className="flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95"
              style={{
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`,
                color: textColor,
              }}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Layout Renderer */}
      {resolvedLayout === "carousel" ? (
        <div
          ref={carouselRef}
          className={cn(
            "flex snap-x snap-mandatory overflow-x-auto pb-1 scrollbar-none",
            compact ? "gap-2" : "gap-3"
          )}
        >
          {visibleItems.map((item, idx) =>
            renderTile(
              item,
              idx,
              cn(
                "shrink-0 snap-center",
                visibleItems.length === 1
                  ? "w-full"
                  : compact
                    ? "w-[80%]"
                    : "w-[82%] sm:w-[76%]",
                getAspectClass(resolvedAspect, item.aspectRatio)
              )
            )
          )}
        </div>
      ) : resolvedLayout === "spotlight" ? (
        <div className={cn("flex flex-col", compact ? "gap-2.5" : "gap-3.5")}>
          {visibleItems.map((item, idx) =>
            renderTile(
              item,
              idx,
              cn(
                "w-full",
                resolvedAspect === "portrait"
                  ? "aspect-[4/5]"
                  : resolvedAspect === "square"
                    ? "aspect-[4/3]"
                    : "aspect-[16/10]"
              )
            )
          )}
        </div>
      ) : resolvedLayout === "grid" ? (
        <div
          className={cn(
            "grid",
            visibleItems.length === 1 ? "grid-cols-1" : "grid-cols-2",
            compact ? "gap-2" : "gap-3"
          )}
        >
          {visibleItems.map((item, idx) => {
            const isSoloLast =
              visibleItems.length > 2 &&
              visibleItems.length % 2 === 1 &&
              idx === visibleItems.length - 1;
            return renderTile(
              item,
              idx,
              cn(
                isSoloLast ? "col-span-2 aspect-[16/10]" : getAspectClass(resolvedAspect, item.aspectRatio)
              )
            );
          })}
        </div>
      ) : (
        /* BENTO MOSAIC (Default signature look) */
        <div className={cn("grid grid-cols-2", compact ? "gap-2" : "gap-3")}>
          {visibleItems.map((item, idx) => {
            const isHero = idx === 0;
            const remainingCount = visibleItems.length - 1;
            const isTrailingSolo =
              !isHero && remainingCount % 2 === 1 && idx === visibleItems.length - 1;

            const spanClass =
              isHero || isTrailingSolo
                ? "col-span-2 aspect-[16/10]"
                : getAspectClass(resolvedAspect, item.aspectRatio);

            return renderTile(item, idx, spanClass);
          })}
        </div>
      )}

      {/* Full-Screen Portaled Lightbox */}
      {activeLightboxItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl animate-in fade-in duration-200 sm:p-6"
          >
            {/* Top Controls */}
            <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-4 sm:px-6">
              <span className="pointer-events-auto rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                {(lightboxIdx ?? 0) + 1} / {visibleItems.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(null);
                }}
                aria-label="Yopish"
                className="pointer-events-auto flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Prev / Next Buttons */}
            {visibleItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + visibleItems.length) % visibleItems.length
                    );
                  }}
                  aria-label="Oldingi media"
                  className="fixed left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:left-6"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((prev) =>
                      prev === null ? 0 : (prev + 1) % visibleItems.length
                    );
                  }}
                  aria-label="Keyingi media"
                  className="fixed right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:right-6"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Main Lightbox Frame */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[84dvh] w-full max-w-3xl flex-col items-center gap-3.5"
            >
              <div
                className="relative flex max-h-[70dvh] w-full items-center justify-center overflow-hidden bg-zinc-950 shadow-2xl ring-1 ring-white/15"
                style={{ borderRadius: resolvedRadius }}
              >
                {activeLightboxItem.type === "video" ? (
                  <video
                    key={activeLightboxItem.id}
                    src={activeLightboxItem.url}
                    poster={activeLightboxItem.posterUrl || undefined}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[70dvh] w-full object-contain"
                  />
                ) : (
                  <img
                    key={activeLightboxItem.id}
                    src={activeLightboxItem.url}
                    alt={activeLightboxItem.caption || "Media"}
                    className="max-h-[70dvh] w-full object-contain"
                  />
                )}
              </div>

              {(activeLightboxItem.caption || activeLightboxItem.linkUrl) && (
                <div className="flex w-full flex-col items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white backdrop-blur-md sm:flex-row">
                  <p className="text-center text-sm font-medium text-white/95 sm:text-left">
                    {activeLightboxItem.caption || activeLightboxItem.linkUrl}
                  </p>
                  {activeLightboxItem.linkUrl && (
                    <a
                      href={activeLightboxItem.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-zinc-900 transition-transform hover:scale-[1.02]"
                    >
                      <span>Havolani ochish</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
