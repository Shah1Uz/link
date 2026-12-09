"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Hash,
  Loader2,
  Mail,
  Phone,
  QrCode,
  Send,
  Sparkles,
  UserCheck,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface ContactDropProfileData {
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  contactDropPhone?: string | null;
  contactDropEmail?: string | null;
  contactDropRole?: string | null;
}

export interface ReceivedExchangeContact {
  id: string;
  senderUsername?: string | null;
  senderName: string;
  senderAvatarUrl?: string | null;
  senderBio?: string | null;
  senderPhone?: string | null;
  senderEmail?: string | null;
  senderTelegram?: string | null;
  senderInstagram?: string | null;
  senderBioUrl?: string | null;
  note?: string | null;
  createdAt?: string;
}

interface ViewerBioProfile {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  phone: string | null;
  email: string | null;
  telegram: string | null;
  instagram: string | null;
}

/** Synthesizes a subtle, crystalline iOS NameDrop-inspired harmonic chime via Web Audio API. */
function playNameDropChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 crystalline swell
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.055 + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.78);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.82);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Ignore autoplay restrictions
  }
}

function triggerHaptic(pattern: number | number[] = [16, 42, 26]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {}
  }
}

function triggerVCardDownload(url: string) {
  if (typeof window === "undefined") return;
  const link = document.createElement("a");
  link.href = url;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Iconic iOS 17 NameDrop Liquid Light Wave erupting from the top-center edge (Dynamic Island)
 * and rippling down across the screen with golden-white, sky-cyan, and violet plasma luminescence.
 */
function NameDropLiquidWave({ burstKey }: { burstKey: number }) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* Intense Top-Center Core Plasma Flare */}
      <motion.div
        initial={{ scale: 0.12, opacity: 0, y: -90 }}
        animate={{
          scale: [0.15, 1.35, 2.4],
          opacity: [0, 1, 0],
          y: [-80, 10, 120],
        }}
        transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-1/2 top-0 h-[300px] w-[360px] -translate-x-1/2 rounded-full blur-[44px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(254,240,138,0.88) 24%, rgba(56,189,248,0.72) 52%, rgba(168,85,247,0.38) 76%, transparent 100%)",
        }}
      />

      {/* Expanding Luminous Curved Ripple Ring 1 */}
      <motion.div
        initial={{ scale: 0.1, opacity: 0.95, y: -120 }}
        animate={{ scale: 3.6, opacity: 0, y: 180 }}
        transition={{ duration: 1.25, ease: [0.12, 0.92, 0.25, 1] }}
        className="absolute left-1/2 top-0 h-[280px] w-[280px] -translate-x-1/2 rounded-full border-[14px] border-white/75 blur-[18px]"
      />

      {/* Expanding Iridescent Cyan-Violet Ripple Ring 2 */}
      <motion.div
        initial={{ scale: 0.08, opacity: 0.85, y: -100 }}
        animate={{ scale: 4.1, opacity: 0, y: 240 }}
        transition={{ duration: 1.45, delay: 0.08, ease: [0.12, 0.92, 0.25, 1] }}
        className="absolute left-1/2 top-0 h-[280px] w-[280px] -translate-x-1/2 rounded-full border-[18px] border-sky-300/65 blur-[26px]"
      />

      {/* Top Edge Rim Shimmer Bar */}
      <motion.div
        initial={{ opacity: 0, scaleX: 0.2 }}
        animate={{ opacity: [0, 1, 0], scaleX: [0.2, 1.15, 1.5] }}
        transition={{ duration: 0.95, ease: "easeOut" }}
        className="absolute left-1/2 top-0 h-3 w-[88%] max-w-md -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-white to-transparent blur-md"
      />
    </div>
  );
}

/** Top Dynamic Island notification pill (matching the right iPhone in the video!) */
function DynamicIslandBanner({
  visible,
  avatarUrl,
  title,
  subtitle,
}: {
  visible: boolean;
  avatarUrl?: string | null;
  title: string;
  subtitle: string;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -64, scale: 0.65, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          exit={{ y: -48, scale: 0.78, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          className="fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/15 bg-black/92 py-1.5 pl-2 pr-4 text-white shadow-[0_14px_38px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-black text-white">
            {avatarUrl ? (
              <img src={avatarUrl} alt={title} className="h-full w-full object-cover" />
            ) : (
              title.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="min-w-0 text-left leading-tight">
            <p className="max-w-[180px] truncate text-[12px] font-bold text-white">{title}</p>
            <p className="max-w-[180px] truncate text-[10px] font-medium text-sky-300">
              {subtitle}
            </p>
          </div>
          <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <Check className="h-3 w-3 stroke-[2.8]" />
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface ContactDropOverlayProps {
  open: boolean;
  onClose: () => void;
  profile: ContactDropProfileData;
  /** "visitor" = viewing someone's profile (Receive Only / Share); "host" = sharing your own QR & 4-digit code live */
  mode?: "visitor" | "host";
  sessionToken?: string | null;
  onContactReceived?: (contact: ReceivedExchangeContact) => void;
}

export function ContactDropOverlay({
  open,
  onClose,
  profile,
  mode = "visitor",
  sessionToken = null,
  onContactReceived,
}: ContactDropOverlayProps) {
  const [burstKey, setBurstKey] = useState(1);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [islandBanner, setIslandBanner] = useState<{
    title: string;
    subtitle: string;
    avatarUrl?: string | null;
  } | null>(null);

  // Visitor mode states
  const [step, setStep] = useState<"poster" | "shareForm" | "exchanged">("poster");
  const [viewerProfile, setViewerProfile] = useState<ViewerBioProfile | null>(null);
  const [useMyBioSpace, setUseMyBioSpace] = useState(true);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestTelegram, setGuestTelegram] = useState("");
  const [guestInstagram, setGuestInstagram] = useState("");
  const [guestNote, setGuestNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Host mode states (live QR + 4-digit Drop Code + real-time incoming exchange)
  const [hostSession, setHostSession] = useState<{
    token: string;
    shortCode: string;
    dropUrl: string;
    qrDataUrl: string;
  } | null>(null);
  const [hostLoading, setHostLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [receivedContact, setReceivedContact] = useState<ReceivedExchangeContact | null>(null);
  const seenExchangeIdsRef = useRef<Set<string>>(new Set());

  // Nearby 4-digit code joiner (allows typing someone else's 4-digit code)
  const [showCodeJoin, setShowCodeJoin] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joiningCode, setJoiningCode] = useState(false);

  const fireWave = useCallback(
    (banner?: { title: string; subtitle: string; avatarUrl?: string | null }) => {
      setBurstKey((k) => k + 1);
      playNameDropChime();
      triggerHaptic();
      if (banner) {
        setIslandBanner(banner);
        window.setTimeout(() => {
          setIslandBanner((curr) => (curr?.title === banner.title ? null : curr));
        }, 4200);
      }
    },
    []
  );

  // Initialize on open
  useEffect(() => {
    if (!open) {
      setStep("poster");
      setDetailsExpanded(false);
      setReceivedContact(null);
      setShowCodeJoin(false);
      setJoinCodeInput("");
      return;
    }

    fireWave({
      title: profile.displayName || `@${profile.username}`,
      subtitle: mode === "host" ? "Contact Drop tayyor" : "Share Your Contact",
      avatarUrl: profile.avatarUrl,
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    // Check if visitor has their own BioSpace account for 1-tap mutual share
    if (mode === "visitor") {
      fetch("/api/contact-drop/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          if (data?.loggedIn && data?.profile) {
            setViewerProfile(data.profile);
            setUseMyBioSpace(true);
            setGuestPhone(data.profile.phone || "");
          } else {
            setViewerProfile(null);
            setUseMyBioSpace(false);
          }
        })
        .catch(() => {});
    }

    // Start live session in host mode
    if (mode === "host") {
      setHostLoading(true);
      seenExchangeIdsRef.current = new Set();
      fetch("/api/contact-drop/session", { method: "POST" })
        .then((r) => r.json())
        .then(async (data) => {
          if (!data?.token) return;
          const dropUrl = `${window.location.origin}/${encodeURIComponent(
            data.username || profile.username
          )}?drop=${encodeURIComponent(data.token)}`;
          const qrDataUrl = await QRCode.toDataURL(dropUrl, {
            width: 240,
            margin: 1,
            color: { dark: "#09090b", light: "#ffffff" },
          });
          setHostSession({
            token: data.token,
            shortCode: data.shortCode,
            dropUrl,
            qrDataUrl,
          });
        })
        .catch(() => {})
        .finally(() => setHostLoading(false));
    }

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, mode, profile.username, profile.displayName, profile.avatarUrl, fireWave, onClose]);

  // Real-time polling in Host mode for incoming contacts from the 2nd device!
  useEffect(() => {
    if (!open || mode !== "host" || !hostSession?.token) return;

    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/contact-drop/session?pollToken=${encodeURIComponent(hostSession.token)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list: ReceivedExchangeContact[] = Array.isArray(data?.exchanges)
          ? data.exchanges
          : [];
        const newest = list.find((item) => !seenExchangeIdsRef.current.has(item.id));
        if (newest) {
          seenExchangeIdsRef.current.add(newest.id);
          setReceivedContact(newest);
          fireWave({
            title: newest.senderName,
            subtitle: "Kontakt qabul qilindi!",
            avatarUrl: newest.senderAvatarUrl,
          });
          onContactReceived?.(newest);
        }
      } catch {}
    }, 1800);

    return () => window.clearInterval(interval);
  }, [open, mode, hostSession?.token, fireWave, onContactReceived]);

  const handleReceiveOnly = () => {
    const vcardUrl = `/api/vcard/${encodeURIComponent(profile.username)}`;
    fireWave({
      title: profile.displayName || `@${profile.username}`,
      subtitle: "Kontakt saqlanmoqda (.vcf)",
      avatarUrl: profile.avatarUrl,
    });
    triggerVCardDownload(vcardUrl);
    toast.success("Kontakt kartasi ochildi — telefoningizga saqlang!");
    setStep("exchanged");
  };

  const handleMutualShareSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitting) return;

    const sendingOwnBio = Boolean(useMyBioSpace && viewerProfile);
    if (!sendingOwnBio && !guestName.trim()) {
      toast.error("Ismingizni kiriting");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact-drop/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientUsername: profile.username,
          sessionToken,
          useMyBioSpace: sendingOwnBio,
          senderName: sendingOwnBio ? viewerProfile?.displayName : guestName.trim(),
          senderPhone: guestPhone.trim() || undefined,
          senderEmail: guestEmail.trim() || undefined,
          senderTelegram: guestTelegram.trim() || undefined,
          senderInstagram: guestInstagram.trim() || undefined,
          note: guestNote.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Kontakt yuborib bo'lmadi");
        return;
      }

      fireWave({
        title: profile.displayName || `@${profile.username}`,
        subtitle: "2 tomonlama almashildi!",
        avatarUrl: profile.avatarUrl,
      });

      // Automatically trigger native iPhone / Android vCard save for Person B too!
      const vcardUrl = data.recipientVCardUrl || `/api/vcard/${encodeURIComponent(profile.username)}`;
      window.setTimeout(() => {
        triggerVCardDownload(vcardUrl);
      }, 380);

      setStep("exchanged");
      toast.success("Kontaktlar muvaffaqiyatli almashildi!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCodeInput.replace(/\D/g, "").slice(0, 4);
    if (clean.length !== 4) {
      toast.error("4 xonali Drop kodini kiriting");
      return;
    }
    setJoiningCode(true);
    try {
      const res = await fetch(`/api/contact-drop/session?code=${clean}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.profile?.username) {
        toast.error(data.error || "Kod topilmadi yoki muddati tugagan");
        return;
      }
      window.location.href = `/${encodeURIComponent(data.profile.username)}?drop=${encodeURIComponent(
        data.token
      )}`;
    } finally {
      setJoiningCode(false);
    }
  };

  const copyDropLink = async () => {
    if (!hostSession?.dropUrl) return;
    try {
      await navigator.clipboard.writeText(hostSession.dropUrl);
      setCopiedCode(true);
      toast.success("Contact Drop havolasi nusxalandi!");
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  };

  if (typeof document === "undefined") return null;

  const displayName = (profile.displayName || "").trim() || `@${profile.username}`;
  const subtitleContact =
    profile.contactDropEmail || profile.contactDropPhone || `biospace.site/@${profile.username}`;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Share Your Contact"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-between overflow-y-auto bg-[#0b0d14]/92 px-5 pb-8 pt-6 text-white backdrop-blur-2xl"
        >
          {/* Ambient Atmospheric Poster Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <div
              className="absolute left-1/2 top-[24%] h-[340px] w-[340px] -translate-x-1/2 rounded-full opacity-45 blur-[110px]"
              style={{
                background:
                  "radial-gradient(circle, rgba(56,189,248,0.55) 0%, rgba(168,85,247,0.38) 55%, transparent 100%)",
              }}
            />
            <div
              className="absolute bottom-[-80px] left-1/2 h-[280px] w-[420px] -translate-x-1/2 rounded-full opacity-35 blur-[110px]"
              style={{
                background:
                  "radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(16,185,129,0.25) 60%, transparent 100%)",
              }}
            />
          </div>

          {/* Iconic iOS NameDrop Top-Edge Liquid Light Wave */}
          <NameDropLiquidWave burstKey={burstKey} />

          {/* Dynamic Island Top Notification Pill */}
          <DynamicIslandBanner
            visible={Boolean(islandBanner)}
            avatarUrl={islandBanner?.avatarUrl}
            title={islandBanner?.title || ""}
            subtitle={islandBanner?.subtitle || ""}
          />

          {/* Top Header Row ("Share Your Contact" + Close) */}
          <div className="relative z-20 flex w-full max-w-sm items-center justify-between pt-2">
            <div className="w-9" />
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-white/90">
              {receivedContact ? "Contact Received" : "Share Your Contact"}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 backdrop-blur-md transition-colors hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* MAIN CONTENT — switches cleanly between Host Receiver, Visitor Poster, Share Form, and Exchanged */}
          <div className="relative z-20 my-auto flex w-full max-w-sm flex-col items-center py-6 text-center">
            {/* HOST RECEIVED A LIVE CONTACT FROM 2ND DEVICE! */}
            {mode === "host" && receivedContact ? (
              <motion.div
                key="received-poster"
                initial={{ scale: 0.78, y: -32, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 210, damping: 20 }}
                className="flex w-full flex-col items-center"
              >
                <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-300">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Yangi kontakt qabul qilindi!</span>
                </span>

                <div className="relative mb-5">
                  <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-emerald-400 via-sky-400 to-amber-300 opacity-55 blur-xl" />
                  <div className="relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-gradient-to-br from-zinc-800 to-zinc-900 text-4xl font-black text-white shadow-2xl">
                    {receivedContact.senderAvatarUrl ? (
                      <img
                        src={receivedContact.senderAvatarUrl}
                        alt={receivedContact.senderName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      receivedContact.senderName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                </div>

                <h2 className="font-heading text-[34px] font-black leading-tight tracking-[-0.03em] text-white">
                  {receivedContact.senderName}
                </h2>
                {receivedContact.senderUsername && (
                  <p className="mt-1 font-mono text-sm font-semibold text-sky-300">
                    @{receivedContact.senderUsername}
                  </p>
                )}

                <div className="mt-4 w-full space-y-1.5 rounded-2xl border border-white/12 bg-white/[0.07] p-3.5 text-left text-xs backdrop-blur-md">
                  {receivedContact.senderPhone && (
                    <p className="flex items-center gap-2 text-white/90">
                      <Phone className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{receivedContact.senderPhone}</span>
                    </p>
                  )}
                  {receivedContact.senderEmail && (
                    <p className="flex items-center gap-2 text-white/90">
                      <Mail className="h-3.5 w-3.5 text-sky-400" />
                      <span className="truncate">{receivedContact.senderEmail}</span>
                    </p>
                  )}
                  {receivedContact.senderTelegram && (
                    <p className="text-white/85">Telegram: @{receivedContact.senderTelegram.replace(/^@/, "")}</p>
                  )}
                  {receivedContact.senderInstagram && (
                    <p className="text-white/85">Instagram: @{receivedContact.senderInstagram.replace(/^@/, "")}</p>
                  )}
                  {receivedContact.note && (
                    <p className="pt-1 italic text-white/75">&ldquo;{receivedContact.note}&rdquo;</p>
                  )}
                </div>

                <div className="mt-6 grid w-full grid-cols-2 gap-3">
                  {receivedContact.senderBioUrl ? (
                    <a
                      href={receivedContact.senderBioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-[52px] items-center justify-center gap-1.5 rounded-[20px] border border-white/15 bg-white/[0.14] text-[14px] font-semibold text-white backdrop-blur-xl transition-colors hover:bg-white/20"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>BioSpace</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReceivedContact(null)}
                      className="flex h-[52px] items-center justify-center rounded-[20px] border border-white/15 bg-white/[0.14] text-[14px] font-semibold text-white backdrop-blur-xl hover:bg-white/20 cursor-pointer"
                    >
                      Yana kutish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      triggerVCardDownload(`/api/vcard/exchange/${encodeURIComponent(receivedContact.id)}`)
                    }
                    className="flex h-[52px] items-center justify-center gap-1.5 rounded-[20px] bg-white text-[14px] font-bold text-[#09090b] shadow-[0_12px_30px_rgba(255,255,255,0.22)] transition-transform active:scale-[0.98] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Saqlash (.vcf)</span>
                  </button>
                </div>
              </motion.div>
            ) : mode === "host" ? (
              /* HOST LIVE SESSION — QR + 4-digit Drop Code + Waiting Pulse */
              <motion.div
                key="host-poster"
                initial={{ scale: 0.88, y: -18, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 22 }}
                className="flex w-full flex-col items-center"
              >
                <div className="relative mb-4">
                  <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-sky-400 via-indigo-400 to-amber-300 opacity-50 blur-xl" />
                  <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-zinc-900 text-3xl font-black text-white shadow-2xl">
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      displayName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                </div>

                <h2 className="font-heading text-[30px] font-black leading-tight tracking-[-0.03em] text-white">
                  {displayName}
                </h2>
                <p className="mt-1 text-xs font-medium text-white/70">{subtitleContact}</p>

                {/* QR & 4-Digit Nearby Drop Code Card */}
                <div className="mt-5 w-full rounded-[28px] border border-white/15 bg-white/[0.08] p-5 backdrop-blur-xl">
                  {hostLoading || !hostSession ? (
                    <div className="flex h-48 items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-sky-300" />
                    </div>
                  ) : showCodeJoin ? (
                    <form onSubmit={handleJoinByCode} className="space-y-3 py-4">
                      <p className="text-xs font-bold text-white/85">
                        Boshqa telefonning 4 xonali kodini kiriting
                      </p>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="4829"
                        className="h-14 w-full rounded-2xl border border-white/20 bg-black/40 text-center font-mono text-3xl font-black tracking-[0.35em] text-white outline-none focus:border-sky-400"
                      />
                      <button
                        type="submit"
                        disabled={joiningCode}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-xs font-extrabold text-[#09090b] cursor-pointer"
                      >
                        {joiningCode ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        <span>Ulanish</span>
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="mx-auto w-fit rounded-2xl bg-white p-2.5 shadow-xl">
                        <img
                          src={hostSession.qrDataUrl}
                          alt="Contact Drop QR"
                          className="h-40 w-40 rounded-lg"
                        />
                      </div>

                      <div className="mt-4 flex items-center justify-center gap-2">
                        <span className="text-[11px] font-semibold text-white/65">Drop Kodi:</span>
                        <span className="rounded-full border border-sky-400/35 bg-sky-500/20 px-3.5 py-1 font-mono text-base font-black tracking-[0.22em] text-sky-200">
                          {hostSession.shortCode}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-300">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                        </span>
                        <span>Ikkinchi telefon skanerlashini kutyapti...</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Bottom Action Pills in Host Mode */}
                <div className="mt-5 grid w-full grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCodeJoin((v) => !v)}
                    className="flex h-[50px] items-center justify-center gap-1.5 rounded-[20px] border border-white/15 bg-white/[0.14] text-[13px] font-semibold text-white backdrop-blur-xl hover:bg-white/20 cursor-pointer"
                  >
                    {showCodeJoin ? <QrCode className="h-4 w-4" /> : <Hash className="h-4 w-4" />}
                    <span>{showCodeJoin ? "Mening QR" : "Kod kiritish"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={copyDropLink}
                    className="flex h-[50px] items-center justify-center gap-1.5 rounded-[20px] bg-white text-[13px] font-bold text-[#09090b] shadow-[0_12px_30px_rgba(255,255,255,0.2)] cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedCode ? "Nusxalandi" : "Havolani ulash"}</span>
                  </button>
                </div>
              </motion.div>
            ) : step === "poster" ? (
              /* VISITOR NAMEDROP POSTER — EXACT FRAME 00:06 FROM THE VIDEO! */
              <motion.div
                key="visitor-poster"
                initial={{ scale: 0.82, y: -36, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 190, damping: 21, delay: 0.08 }}
                className="flex w-full flex-col items-center"
              >
                {/* Large Glowing Contact Poster Avatar */}
                <div className="relative mb-6">
                  <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-sky-400/50 via-white/30 to-amber-300/45 blur-2xl" />
                  <div className="relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border-2 border-white/25 bg-gradient-to-br from-zinc-800 to-zinc-900 text-5xl font-black text-white shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      displayName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                </div>

                {/* Huge Apple Contact Poster Name */}
                <h2 className="font-heading text-[38px] font-black leading-[1.06] tracking-[-0.03em] text-white drop-shadow-md sm:text-[42px]">
                  {displayName}
                </h2>

                {/* Subtitle with Expandable Info Chevron (exact `daniel@theapplehub.com v` style) */}
                <button
                  type="button"
                  onClick={() => setDetailsExpanded((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <span className="max-w-[240px] truncate">{subtitleContact}</span>
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/15">
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform duration-200",
                        detailsExpanded && "rotate-180"
                      )}
                    />
                  </span>
                </button>

                <AnimatePresence>
                  {detailsExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-2 w-full overflow-hidden rounded-2xl border border-white/12 bg-white/[0.08] px-4 py-3 text-left text-xs text-white/85 backdrop-blur-md"
                    >
                      <p className="font-bold text-white">@{profile.username}</p>
                      {profile.bio && <p className="mt-1 line-clamp-2 text-white/75">{profile.bio}</p>}
                      {profile.contactDropPhone && (
                        <p className="mt-1.5 flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-emerald-400" />
                          <span>{profile.contactDropPhone}</span>
                        </p>
                      )}
                      {profile.contactDropEmail && (
                        <p className="mt-1 flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-sky-400" />
                          <span>{profile.contactDropEmail}</span>
                        </p>
                      )}
                      <p className="mt-2 text-[10.5px] text-sky-300">
                        iPhone va Android Kontaktlariga (.vcf) barcha ijtimoiy tarmoqlari bilan saqlanadi.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : step === "shareForm" ? (
              /* 2-WAY SHARE FORM (1-Tap Auto-Share for BioSpace users, or Quick Card for guests) */
              <motion.div
                key="share-form"
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="w-full rounded-[28px] border border-white/15 bg-white/[0.08] p-5 text-left backdrop-blur-xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-heading text-base font-black text-white">
                      O&apos;zingizning kontaktingizni ulashing
                    </h3>
                    <p className="text-[11px] text-white/70">
                      {displayName} ga sizning ma&apos;lumotlaringiz o&apos;tadi va uniki telefoningizga saqlanadi.
                    </p>
                  </div>
                </div>

                {viewerProfile && (
                  <div className="mb-4 rounded-2xl border border-sky-400/35 bg-sky-500/15 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-500 text-xs font-black text-white">
                          {viewerProfile.avatarUrl ? (
                            <img
                              src={viewerProfile.avatarUrl}
                              alt={viewerProfile.displayName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            viewerProfile.displayName.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-white">
                            {viewerProfile.displayName}
                          </p>
                          <p className="truncate font-mono text-[11px] text-sky-200">
                            @{viewerProfile.username} · BioSpace
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useMyBioSpace}
                          onChange={(e) => setUseMyBioSpace(e.target.checked)}
                          className="h-4 w-4 accent-sky-400"
                        />
                        <span>Avto</span>
                      </label>
                    </div>
                  </div>
                )}

                <form onSubmit={handleMutualShareSubmit} className="space-y-2.5">
                  {(!useMyBioSpace || !viewerProfile) && (
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Ismingiz *"
                      className="h-11 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 text-sm font-medium text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                    />
                  )}
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="Telefon raqam (ixtiyoriy, masalan +998 90...)"
                    className="h-11 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 text-sm font-medium text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                  />
                  {(!useMyBioSpace || !viewerProfile) && (
                    <>
                      <input
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="Email (ixtiyoriy)"
                        className="h-10 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 text-xs text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={guestTelegram}
                          onChange={(e) => setGuestTelegram(e.target.value)}
                          placeholder="@telegram"
                          className="h-10 w-full rounded-xl border border-white/15 bg-black/35 px-3 text-xs text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                        />
                        <input
                          type="text"
                          value={guestInstagram}
                          onChange={(e) => setGuestInstagram(e.target.value)}
                          placeholder="@instagram"
                          className="h-10 w-full rounded-xl border border-white/15 bg-black/35 px-3 text-xs text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                        />
                      </div>
                    </>
                  )}
                  <input
                    type="text"
                    value={guestNote}
                    onChange={(e) => setGuestNote(e.target.value)}
                    placeholder="Qisqa izoh (ixtiyoriy)"
                    className="h-10 w-full rounded-xl border border-white/15 bg-black/35 px-3 text-xs text-white placeholder:text-white/45 outline-none focus:border-sky-400"
                  />

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep("poster")}
                      className="flex h-12 flex-1 items-center justify-center rounded-[18px] border border-white/15 bg-white/10 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                    >
                      Orqaga
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-12 flex-[1.5] items-center justify-center gap-1.5 rounded-[18px] bg-white text-xs font-extrabold text-[#09090b] shadow-lg disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>Almashish &amp; Saqlash</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              /* EXCHANGED SUCCESS STATE */
              <motion.div
                key="exchanged"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex w-full flex-col items-center"
              >
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400/40">
                  <Check className="h-10 w-10 stroke-[2.6]" />
                </div>
                <h3 className="font-heading text-2xl font-black text-white">
                  Kontakt tayyor!
                </h3>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/75">
                  {displayName} ning kontakt kartasi (.vcf) telefoningizga yuborildi. Agar avtomatik ochilmasa, pastdagi tugmani bosing.
                </p>

                <div className="mt-6 flex w-full flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerVCardDownload(`/api/vcard/${encodeURIComponent(profile.username)}`)
                    }
                    className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[20px] bg-white text-[14px] font-bold text-[#09090b] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Kontaktga saqlash (.vcf)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex h-[48px] w-full items-center justify-center rounded-[20px] border border-white/15 bg-white/10 text-[14px] font-semibold text-white cursor-pointer"
                  >
                    Tayyor
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* BOTTOM SIGNATURE TWO BUTTONS (`Receive Only` / `Share` — EXACT FRAME 00:06!) */}
          <div className="relative z-20 w-full max-w-sm">
            {mode === "visitor" && step === "poster" ? (
              <motion.div
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.16, duration: 0.35 }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleReceiveOnly}
                    className="flex h-[52px] items-center justify-center rounded-[20px] border border-white/15 bg-white/[0.14] text-[15px] font-semibold tracking-[-0.01em] text-white backdrop-blur-xl transition-all hover:bg-white/[0.2] active:scale-[0.98] cursor-pointer"
                  >
                    Receive Only
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (viewerProfile && useMyBioSpace) {
                        setStep("shareForm");
                      } else {
                        setStep("shareForm");
                      }
                    }}
                    className="flex h-[52px] items-center justify-center rounded-[20px] bg-white text-[15px] font-bold tracking-[-0.01em] text-[#09090b] shadow-[0_12px_32px_rgba(255,255,255,0.22)] transition-all hover:bg-white/95 active:scale-[0.98] cursor-pointer"
                  >
                    Share
                  </button>
                </div>
                <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-white/55">
                  <Wifi className="h-3 w-3 text-sky-400" />
                  <span>iPhone, Android va kompyuterda ishlaydi</span>
                </p>
              </motion.div>
            ) : (
              <div className="h-4" />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
