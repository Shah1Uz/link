"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  getTelegramEmojiFileUrl,
  type TelegramEmojiFormat,
} from "@/lib/badge-emoji";
import { cn } from "@/lib/utils";

interface TelegramEmojiRendererProps {
  fileId: string;
  format: TelegramEmojiFormat;
  fallbackEmoji?: string;
  className?: string;
  title?: string;
}

// Client-side singleton caches so repeated animated emojis never refetch or re-import lottie
let lottieLibPromise: Promise<any> | null = null;
const lottieJsonCache = new Map<string, Promise<any>>();

function loadLottieLib() {
  if (!lottieLibPromise) {
    lottieLibPromise = import("lottie-web/build/player/lottie_light").then(
      (mod) => mod.default || mod
    );
  }
  return lottieLibPromise;
}

function fetchLottieAnimationData(url: string): Promise<any> {
  const existing = lottieJsonCache.get(url);
  if (existing) return existing;

  const promise = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("Failed to load Telegram Lottie emoji");
      return res.json();
    })
    .catch((err) => {
      lottieJsonCache.delete(url);
      throw err;
    });

  lottieJsonCache.set(url, promise);
  return promise;
}

export function TelegramEmojiRenderer({
  fileId,
  format,
  fallbackEmoji = "✨",
  className,
  title = "Telegram Status Emoji",
}: TelegramEmojiRendererProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const animRef = useRef<any>(null);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(format !== "tgs");

  const assetUrl = getTelegramEmojiFileUrl(fileId, format);

  useEffect(() => {
    setHasError(false);
    if (format !== "tgs") {
      setIsLoaded(true);
      return;
    }

    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    setIsLoaded(false);

    const mountLottie = async () => {
      try {
        const [lottie, animationData] = await Promise.all([
          loadLottieLib(),
          fetchLottieAnimationData(assetUrl),
        ]);

        if (cancelled || !containerRef.current) return;

        // Clone animationData so multiple instances of the same emoji don't mutate shared state
        const clonedData =
          typeof structuredClone === "function"
            ? structuredClone(animationData)
            : JSON.parse(JSON.stringify(animationData));

        containerRef.current.innerHTML = "";
        const instance = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: true,
          animationData: clonedData,
          rendererSettings: {
            preserveAspectRatio: "xMidYMid meet",
            progressiveLoad: false,
          },
        });

        animRef.current = instance;
        setIsLoaded(true);

        if (typeof IntersectionObserver !== "undefined" && containerRef.current) {
          observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!animRef.current) return;
              if (entry?.isIntersecting) {
                animRef.current.play();
              } else {
                animRef.current.pause();
              }
            },
            { threshold: 0.05 }
          );
          observer.observe(containerRef.current);
        }
      } catch {
        if (!cancelled) {
          setHasError(true);
        }
      }
    };

    mountLottie();

    return () => {
      cancelled = true;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (animRef.current) {
        try {
          animRef.current.destroy();
        } catch {}
        animRef.current = null;
      }
    };
  }, [assetUrl, format]);

  if (hasError) {
    return (
      <span
        role="img"
        aria-label={title}
        title={title}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center leading-none",
          className
        )}
      >
        {fallbackEmoji}
      </span>
    );
  }

  if (format === "webm") {
    return (
      <span
        role="img"
        aria-label={title}
        title={title}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center overflow-hidden transition-transform duration-200 hover:scale-110",
          className
        )}
      >
        <video
          src={assetUrl}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onError={() => setHasError(true)}
          className="h-full w-full object-contain pointer-events-none"
        />
      </span>
    );
  }

  if (format === "webp") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={assetUrl}
        alt={title}
        title={title}
        loading="lazy"
        decoding="async"
        onError={() => setHasError(true)}
        className={cn(
          "inline-block shrink-0 select-none object-contain transition-transform duration-200 hover:scale-110",
          className
        )}
      />
    );
  }

  // .tgs (Telegram Animated Lottie Vector)
  return (
    <span
      role="img"
      aria-label={title}
      title={title}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center transition-transform duration-200 hover:scale-110",
        className
      )}
    >
      {!isLoaded && (
        <span className="absolute inset-0 flex items-center justify-center text-[0.75em] opacity-40 animate-pulse">
          {fallbackEmoji}
        </span>
      )}
      <span
        ref={containerRef}
        className="inline-flex h-full w-full items-center justify-center [&>svg]:h-full [&>svg]:w-full"
      />
    </span>
  );
}
