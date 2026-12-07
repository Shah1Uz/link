"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Lock, Images, X, Share2, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface ExclusivePhotoItem {
  id: string;
  url: string;
  caption?: string | null;
  position?: number;
}

export interface ExclusiveGalleryConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  count: number;
  /** Only populated in dashboard preview or when already unlocked */
  previewPhotos?: ExclusivePhotoItem[];
}

interface PublicExclusiveGalleryProps {
  profileId: string;
  username: string;
  config: ExclusiveGalleryConfig;
  buttonStyle?: React.CSSProperties;
  buttonRadius?: string;
  inPreview?: boolean;
}

export function PublicExclusiveGallery({
  profileId,
  username,
  config,
  buttonStyle,
  buttonRadius = "16px",
  inPreview = false,
}: PublicExclusiveGalleryProps) {
  const [mounted, setMounted] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [photos, setPhotos] = useState<ExclusivePhotoItem[]>(config.previewPhotos || []);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const storageKey = `bs_excl_unlocked_${profileId}`;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Check if visitor already unlocked this creator's exclusive gallery
  useEffect(() => {
    if (!mounted || inPreview || !profileId || !config.enabled) return;

    let remembered = false;
    try {
      remembered = window.localStorage.getItem(storageKey) === "1";
    } catch {}

    if (remembered) {
      setIsUnlocked(true);
    }

    // Verify cookie/session unlock & pre-hydrate photos silently if unlocked
    fetch(`/api/exclusive-photos/unlock?profileId=${encodeURIComponent(profileId)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.unlocked) {
          setIsUnlocked(true);
          if (Array.isArray(data.photos)) {
            setPhotos(data.photos);
          }
          try {
            window.localStorage.setItem(storageKey, "1");
          } catch {}
        }
      })
      .catch(() => {});
  }, [mounted, inPreview, profileId, config.enabled, storageKey]);

  // Lock body scroll & handle Escape when a modal is open
  useEffect(() => {
    if (!subscribeOpen && !galleryOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSubscribeOpen(false);
        setGalleryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [subscribeOpen, galleryOpen]);

  if (!config.enabled || config.count <= 0) {
    return null;
  }

  const displayTitle = config.title?.trim() || "unlock exclusive photos";
  const displaySubtitle =
    config.subtitle?.trim() ||
    "Enter your details to be notified about new content on this BioSpace.";
  const photoCount = photos.length > 0 ? photos.length : config.count;

  const handleRowClick = async () => {
    if (!isUnlocked) {
      setErrorMsg(null);
      setSubscribeOpen(true);
      return;
    }

    // Already unlocked -> open the photo gallery!
    if (photos.length === 0 && !inPreview) {
      setLoadingPhotos(true);
      try {
        const res = await fetch(
          `/api/exclusive-photos/unlock?profileId=${encodeURIComponent(profileId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (data?.unlocked && Array.isArray(data.photos)) {
          setPhotos(data.photos);
          setGalleryOpen(true);
        } else {
          // Cookie expired -> ask email again cleanly
          setIsUnlocked(false);
          try {
            window.localStorage.removeItem(storageKey);
          } catch {}
          setSubscribeOpen(true);
        }
      } catch {
        toast.error("Rasmlarni yuklashda xatolik yuz berdi");
      } finally {
        setLoadingPhotos(false);
      }
      return;
    }

    setGalleryOpen(true);
  };

  const handleSubscribeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Iltimos, to'g'ri elektron manzil kiriting");
      return;
    }

    if (inPreview) {
      setIsUnlocked(true);
      setSubscribeOpen(false);
      setEmail("");
      toast.success("Ochildi! Rasmlarni ko'rish uchun ustiga bosing.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/exclusive-photos/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          email: cleanEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Ochishda xatolik yuz berdi");
      }

      if (Array.isArray(data.photos)) {
        setPhotos(data.photos);
      }
      setIsUnlocked(true);
      try {
        window.localStorage.setItem(storageKey, "1");
      } catch {}

      // IMPORTANT: Close the subscribe modal and stay on the bio page.
      // Visitor now taps the unlocked button to view all exclusive photos.
      setSubscribeOpen(false);
      setEmail("");
      toast.success("Ochildi! Rasmlarni ko'rish uchun ustiga bosing.");
    } catch (err: any) {
      setErrorMsg(err.message || "Xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareGallery = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: displayTitle,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      toast.success("Havola nusxalandi!");
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // User cancelled native share
    }
  };

  // =========================================================================
  // MODAL 1: "Unlock by Subscribing" Email Gate (Matches Image 1)
  // =========================================================================
  const subscribeModal =
    mounted &&
    subscribeOpen &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Unlock by Subscribing"
        onClick={() => setSubscribeOpen(false)}
        className="fixed inset-0 z-[95] flex items-end justify-center bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[440px] overflow-hidden rounded-t-[1.75rem] bg-black shadow-2xl animate-in slide-in-from-bottom-6 duration-200 sm:rounded-[1.75rem]"
        >
          {/* Dark top echo bar with title + lock icon (Image 1 top bar) */}
          <div className="relative flex items-center justify-center px-12 py-4 text-white">
            <span className="truncate text-center font-serif text-[15px] font-medium tracking-wide text-white/95">
              {displayTitle}
            </span>
            <Lock className="absolute right-5 h-4 w-4 text-white/90" strokeWidth={1.8} />
          </div>

          {/* Crisp White Subscribe Card */}
          <div className="rounded-t-[1.75rem] bg-white px-6 pb-8 pt-7 text-center text-[#111111] sm:px-8">
            <h2 className="font-heading text-[22px] font-bold tracking-[-0.02em] text-[#111111]">
              Unlock by Subscribing
            </h2>
            <p className="mx-auto mt-2.5 max-w-[320px] text-[14.5px] leading-relaxed text-[#6b7280]">
              {displaySubtitle}
            </p>

            <form onSubmit={handleSubscribeSubmit} className="mt-6 space-y-3.5 text-left">
              <div>
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Email"
                  aria-label="Email"
                  className="h-12 w-full rounded-xl bg-[#f3f4f6] px-4 text-[15px] font-medium text-[#111111] placeholder:text-[#6b7280] transition-all focus:bg-[#eceef2] focus:outline-none focus:ring-2 focus:ring-black/20"
                />
                {errorMsg && (
                  <p className="mt-1.5 px-1 text-xs font-semibold text-rose-600">
                    {errorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black text-[15px] font-bold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? "Unlocking..." : "Submit"}</span>
              </button>
            </form>

            <p className="mx-auto mt-5 max-w-[330px] text-[12px] leading-relaxed text-[#6b7280]">
              By subscribing, you agree to BioSpace&apos;s{" "}
              <Link
                href="/terms"
                target="_blank"
                className="underline underline-offset-2 hover:text-black"
              >
                T&amp;Cs
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="underline underline-offset-2 hover:text-black"
              >
                Privacy Notice
              </Link>
              , and to your contact details being shared with {username}, who may
              contact you.
            </p>
          </div>
        </div>
      </div>,
      document.body
    );

  // =========================================================================
  // MODAL 2: Full-Screen Exclusive Photo Gallery (Matches Image 2)
  // =========================================================================
  const galleryModal =
    mounted &&
    galleryOpen &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={displayTitle}
        className="fixed inset-0 z-[96] flex flex-col bg-white text-[#111111] animate-in fade-in duration-200"
      >
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* Clean Centered Header (Image 2 exact typography & photo count) */}
          <header className="sticky top-0 z-10 bg-white/95 px-5 pb-4 pt-6 text-center backdrop-blur-md">
            <h2 className="font-serif text-[18px] font-medium tracking-tight text-[#111111] sm:text-[20px]">
              {displayTitle}
            </h2>
            <p className="mt-1 inline-flex items-center justify-center gap-1.5 text-[13px] font-normal text-[#6b7280]">
              <Images className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>
                Gallery · {photoCount} {photoCount === 1 ? "photo" : "photos"}
              </span>
            </p>
          </header>

          {/* Vertically Stacked Full-Width Photos */}
          <div className="mx-auto max-w-[560px] space-y-4 px-4 pb-28 pt-2 sm:px-6">
            {photos.map((photo, idx) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-[1.25rem] bg-zinc-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.18)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.caption || `${displayTitle} ${idx + 1}`}
                  loading={idx < 2 ? "eager" : "lazy"}
                  decoding="async"
                  className="block h-auto w-full object-cover"
                />
                {photo.caption && (
                  <figcaption className="bg-white px-4 py-2.5 text-center text-xs font-medium text-[#535862]">
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>

        {/* Floating Bottom-Right Share & Close Circular Buttons (Image 2 exact style) */}
        <div className="pointer-events-none fixed bottom-5 right-5 z-20 flex items-center gap-2.5 sm:bottom-7 sm:right-7">
          <button
            type="button"
            onClick={handleShareGallery}
            aria-label="Share gallery"
            className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#111111] shadow-[0_10px_30px_-6px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 active:scale-95"
          >
            {copiedShare ? (
              <Check className="h-5 w-5 text-[#254f1a]" />
            ) : (
              <Share2 className="h-5 w-5" strokeWidth={1.8} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setGalleryOpen(false)}
            aria-label="Close gallery"
            className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#111111] shadow-[0_10px_30px_-6px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 active:scale-95"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </div>,
      document.body
    );

  return (
    <>
      <button
        type="button"
        onClick={() => void handleRowClick()}
        disabled={loadingPhotos}
        style={{
          ...buttonStyle,
          borderRadius: buttonRadius,
        }}
        className={cn(
          "group relative flex min-h-[56px] w-full items-center justify-center px-12 py-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985]"
        )}
      >
        <div className="min-w-0">
          <span className="block truncate text-[15px] font-semibold tracking-tight">
            {displayTitle}
          </span>
          {isUnlocked && (
            <span className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-bold opacity-75">
              <Images className="h-3 w-3" />
              <span>
                Gallery · {photoCount} {photoCount === 1 ? "photo" : "photos"}
              </span>
            </span>
          )}
        </div>

        <span className="absolute right-4 top-1/2 -translate-y-1/2 opacity-90 transition-transform duration-200 group-hover:scale-110">
          {loadingPhotos ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isUnlocked ? (
            <Images className="h-4 w-4" strokeWidth={1.9} />
          ) : (
            <Lock className="h-4 w-4" strokeWidth={1.9} />
          )}
        </span>
      </button>

      {subscribeModal}
      {galleryModal}
    </>
  );
}
