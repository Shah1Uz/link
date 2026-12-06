"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Images,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  sanitizeMediaAspect,
  sanitizeMediaInterval,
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
  autoplay?: boolean | null;
  intervalSec?: number | null;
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
  autoplay = true,
  intervalSec = 5,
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
  const resolvedAutoplay = autoplay !== false;
  const resolvedIntervalMs = sanitizeMediaInterval(intervalSec) * 1000;
  const isCarouselMode = resolvedLayout === "carousel" || resolvedLayout === "coverflow";

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [unmutedId, setUnmutedId] = useState<string | null>(null);
  const [loadedIds, setLoadedIds] = useState<Record<string, boolean>>({});

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  // Keep activeSlide in bounds when items change
  useEffect(() => {
    if (visibleItems.length > 0 && activeSlide >= visibleItems.length) {
      setActiveSlide(0);
    }
  }, [visibleItems.length, activeSlide]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (visibleItems.length === 0) return;
      const wrapped = ((nextIndex % visibleItems.length) + visibleItems.length) % visibleItems.length;
      setActiveSlide(wrapped);
    },
    [visibleItems.length]
  );

  // Auto-advance carousel smoothly when enabled & not interacting
  useEffect(() => {
    if (
      !isCarouselMode ||
      !resolvedAutoplay ||
      isPaused ||
      isHovering ||
      lightboxIdx !== null ||
      unmutedId !== null ||
      visibleItems.length <= 1
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % visibleItems.length);
    }, resolvedIntervalMs);

    return () => window.clearInterval(timer);
  }, [
    isCarouselMode,
    resolvedAutoplay,
    resolvedIntervalMs,
    isPaused,
    isHovering,
    lightboxIdx,
    unmutedId,
    visibleItems.length,
  ]);

  // Smart video play/pause inside carousels so only the active slide plays
  useEffect(() => {
    if (!isCarouselMode) return;
    visibleItems.forEach((item, idx) => {
      if (item.type !== "video") return;
      const vid = videoRefs.current[item.id];
      if (!vid) return;
      if (idx === activeSlide && lightboxIdx === null) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [isCarouselMode, activeSlide, lightboxIdx, visibleItems]);

  // Preload next carousel image so swiping feels instantaneous
  useEffect(() => {
    if (!isCarouselMode || visibleItems.length <= 1 || typeof window === "undefined") return;
    const nextItem = visibleItems[(activeSlide + 1) % visibleItems.length];
    if (nextItem && nextItem.type === "image" && nextItem.url) {
      const preloadImg = new window.Image();
      preloadImg.src = nextItem.url;
    }
  }, [isCarouselMode, activeSlide, visibleItems]);

  // Lightbox keyboard navigation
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

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dx = endX - touchStartXRef.current;
    const dy = endY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goToSlide(activeSlide + 1);
      else goToSlide(activeSlide - 1);
    }
  };

  const effectiveRadius = compact ? `min(${resolvedRadius}, 22px)` : resolvedRadius;

  const renderTile = (
    item: MediaGalleryItem,
    index: number,
    tileClassName: string,
    customOnClick?: () => void
  ) => {
    const isVideo = item.type === "video";
    const isMuted = unmutedId !== item.id;
    const shouldAutoPlay = !isCarouselMode || index === activeSlide;
    const isPriority = index === 0 || (isCarouselMode && index === activeSlide);
    const isLoaded = Boolean(loadedIds[item.id]);

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (customOnClick) {
            customOnClick();
            return;
          }
          if (!inPreview || !compact) setLightboxIdx(index);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (customOnClick) {
              customOnClick();
              return;
            }
            if (!inPreview || !compact) setLightboxIdx(index);
          }
        }}
        aria-label={item.caption || (isVideo ? "Video ko'rish" : "Rasm ko'rish")}
        className={cn(
          "group relative cursor-pointer overflow-hidden bg-zinc-900/90 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.72)] transition-transform duration-300 ease-out active:scale-[0.985]",
          tileClassName
        )}
        style={{
          borderRadius: effectiveRadius,
          border: `1px solid ${borderColor}`,
        }}
      >
        {/* Subtle shimmer while image/video buffers */}
        {!isLoaded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-pulse bg-white/10"
          />
        )}

        {isVideo ? (
          <video
            ref={(el) => {
              videoRefs.current[item.id] = el;
            }}
            src={item.url}
            poster={item.posterUrl || undefined}
            autoPlay={shouldAutoPlay}
            loop
            muted={isMuted}
            playsInline
            preload={shouldAutoPlay ? "auto" : "metadata"}
            onLoadedData={() => setLoadedIds((prev) => ({ ...prev, [item.id]: true }))}
            onError={() => setLoadedIds((prev) => ({ ...prev, [item.id]: true }))}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <img
            src={item.url}
            alt={item.caption || "Media"}
            loading={isPriority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={isPriority ? "high" : "auto"}
            draggable={false}
            onLoad={() => setLoadedIds((prev) => ({ ...prev, [item.id]: true }))}
            onError={() => setLoadedIds((prev) => ({ ...prev, [item.id]: true }))}
            className="h-full w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          />
        )}

        {/* Inner glass specular rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15"
          style={{ borderRadius: effectiveRadius }}
        />

        {/* Top controls bar (Video badge / Mute / Link / Expand) */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-1.5",
            compact ? "p-2" : "p-3"
          )}
        >
          {isVideo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md ring-1 ring-white/15">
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
                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md ring-1 ring-white/15 transition-colors hover:bg-black/80"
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

            {!compact && !customOnClick && (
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
              "pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent",
              compact ? "px-2.5 pb-2 pt-6" : "px-4 pb-3.5 pt-10"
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
  const prevIdx = (activeSlide - 1 + visibleItems.length) % visibleItems.length;
  const nextIdx = (activeSlide + 1) % visibleItems.length;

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
            style={{ color: textColor, opacity: 0.86 }}
          >
            {(title || "Media").trim() || "Media"}
          </span>
          <span
            className="rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums"
            style={{ backgroundColor: surfaceColor, color: textColor, opacity: 0.82 }}
          >
            {isCarouselMode && visibleItems.length > 1
              ? `${activeSlide + 1}/${visibleItems.length}`
              : visibleItems.length}
          </span>
        </div>

        {/* Carousel Autoplay Play/Pause + Compact Arrows */}
        {isCarouselMode && visibleItems.length > 1 && (
          <div className="flex items-center gap-1.5">
            {resolvedAutoplay && !compact && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? "Avto-aylanishni yoqish" : "To'xtatib turish"}
                className="flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95"
                style={{
                  backgroundColor: surfaceColor,
                  border: `1px solid ${borderColor}`,
                  color: textColor,
                }}
              >
                {isPaused ? (
                  <Play className="h-3 w-3 fill-current" />
                ) : (
                  <Pause className="h-3 w-3 fill-current" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => goToSlide(activeSlide - 1)}
              aria-label="Oldingi slayd"
              className={cn(
                "flex items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95",
                compact ? "h-6 w-6" : "h-7 w-7"
              )}
              style={{
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`,
                color: textColor,
              }}
            >
              <ChevronLeft className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeSlide + 1)}
              aria-label="Keyingi slayd"
              className={cn(
                "flex items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95",
                compact ? "h-6 w-6" : "h-7 w-7"
              )}
              style={{
                backgroundColor: surfaceColor,
                border: `1px solid ${borderColor}`,
                color: textColor,
              }}
            >
              <ChevronRight className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            </button>
          </div>
        )}
      </div>

      {/* Layout Renderer */}
      {resolvedLayout === "carousel" ? (
        /* FLAGSHIP SWIPEABLE PHOTO & VIDEO SLIDER CAROUSEL */
        <div
          className="space-y-2.5"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <div
            className="relative overflow-hidden"
            style={{ borderRadius: effectiveRadius }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Track */}
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {visibleItems.map((item, idx) => (
                <div key={item.id} className="w-full shrink-0">
                  {renderTile(
                    item,
                    idx,
                    cn("w-full", getAspectClass(resolvedAspect, item.aspectRatio))
                  )}
                </div>
              ))}
            </div>

            {/* Floating Frosted Glass Arrows on Carousel Edges */}
            {visibleItems.length > 1 && !compact && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(activeSlide - 1);
                  }}
                  aria-label="Oldingi"
                  className="absolute left-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-black/70 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(activeSlide + 1);
                  }}
                  aria-label="Keyingi"
                  className="absolute right-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-black/70 active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Clickable Pill Indicators */}
          {visibleItems.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              {visibleItems.map((item, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`${idx + 1}-slayd`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "h-1.5 cursor-pointer rounded-full transition-all duration-300",
                      isActive ? (compact ? "w-5" : "w-7") : "w-1.5 opacity-40 hover:opacity-75"
                    )}
                    style={{ backgroundColor: textColor }}
                  />
                );
              })}
            </div>
          )}
        </div>
      ) : resolvedLayout === "coverflow" ? (
        /* 3D PERSPECTIVE STACKED CARD CAROUSEL */
        <div
          className="space-y-3"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <div
            className={cn(
              "relative flex w-full items-center justify-center overflow-hidden",
              compact ? "py-1.5" : "py-2.5"
            )}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Invisible height spacer matching center card */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none invisible",
                visibleItems.length === 1 ? "w-full" : compact ? "w-[76%]" : "w-[78%] sm:w-[74%]",
                getAspectClass(resolvedAspect, visibleItems[activeSlide]?.aspectRatio)
              )}
            />

            {visibleItems.map((item, idx) => {
              const isCenter = idx === activeSlide;
              const isPrev = visibleItems.length > 1 && idx === prevIdx;
              const isNext = visibleItems.length > 2 && idx === nextIdx;
              const isTwoItemSide = visibleItems.length === 2 && !isCenter;

              if (!isCenter && !isPrev && !isNext && !isTwoItemSide) return null;

              const positionClass = isCenter
                ? "z-20 translate-x-0 scale-100 rotate-0 opacity-100"
                : isPrev && !isTwoItemSide
                  ? "z-10 -translate-x-[58%] scale-[0.84] -rotate-3 opacity-60 hover:opacity-80"
                  : "z-10 translate-x-[58%] scale-[0.84] rotate-3 opacity-60 hover:opacity-80";

              return (
                <div
                  key={item.id}
                  className={cn(
                    "absolute top-1/2 -translate-y-1/2 transition-all duration-500 ease-out",
                    visibleItems.length === 1
                      ? "w-full"
                      : compact
                        ? "w-[76%]"
                        : "w-[78%] sm:w-[74%]",
                    positionClass
                  )}
                >
                  {renderTile(
                    item,
                    idx,
                    cn("w-full", getAspectClass(resolvedAspect, item.aspectRatio)),
                    isCenter ? undefined : () => goToSlide(idx)
                  )}
                </div>
              );
            })}

            {/* Floating Arrows on Coverflow Edges */}
            {visibleItems.length > 1 && !compact && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(activeSlide - 1);
                  }}
                  aria-label="Oldingi"
                  className="absolute left-1.5 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white shadow-lg backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-black/75 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(activeSlide + 1);
                  }}
                  aria-label="Keyingi"
                  className="absolute right-1.5 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white shadow-lg backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-black/75 active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Clickable Pill Indicators */}
          {visibleItems.length > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              {visibleItems.map((item, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`${idx + 1}-karta`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "h-1.5 cursor-pointer rounded-full transition-all duration-300",
                      isActive ? (compact ? "w-5" : "w-7") : "w-1.5 opacity-40 hover:opacity-75"
                    )}
                    style={{ backgroundColor: textColor }}
                  />
                );
              })}
            </div>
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
                isSoloLast
                  ? "col-span-2 aspect-[16/10]"
                  : getAspectClass(resolvedAspect, item.aspectRatio)
              )
            );
          })}
        </div>
      ) : (
        /* BENTO MOSAIC */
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
