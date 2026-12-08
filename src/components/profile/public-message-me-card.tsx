"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  Loader2,
  MoreHorizontal,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  detectVisitorPlatformFromReferrer,
  evaluateMessageMeRules,
  formatRelativeActive,
  getMessageMeAnimationClass,
  type LinkRule,
  type MessageMeAnimation,
  type MessageMeDisplay,
  type MessageMePrioritize,
} from "@/lib/message-me";
import { toast } from "sonner";

export interface PublicMessageMeConfig {
  enabled: boolean;
  title: string;
  subtitle?: string | null;
  display: MessageMeDisplay;
  thumbnail?: string | null;
  animation?: MessageMeAnimation | string | null;
  prioritize?: MessageMePrioritize | string | null;
  redirectUrl?: string | null;
  rules?: LinkRule[];
  lastActiveAt?: string | null;
}

interface PublicMessageMeCardProps {
  profileId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  config: PublicMessageMeConfig;
  visitorCountry?: string | null;
  viewerEmail?: string | null;
  viewerName?: string | null;
  buttonStyle: React.CSSProperties;
  buttonRadius: string;
  inPreview?: boolean;
}

interface ChatItem {
  id: string;
  sender: "creator" | "visitor" | "biospace_promo";
  text: string;
  emailForPromo?: string;
  onlyVisibleToYou?: boolean;
}

type ChatStep = "compose" | "email" | "name";

const VISITOR_IDENTITY_KEY = "bs_msgme_visitor_identity_v1";

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 1) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const dotIdx = domain.lastIndexOf(".");
  const maskedLocal =
    local.length <= 2
      ? `${local[0]}*`
      : `${local[0]}${"*".repeat(Math.min(9, local.length - 2))}${local[local.length - 1]}`;
  if (dotIdx <= 1) {
    return `${maskedLocal}@${domain[0] || ""}***`;
  }
  const domName = domain.slice(0, dotIdx);
  const tld = domain.slice(dotIdx + 1);
  const maskedDom =
    domName.length <= 2
      ? `${domName[0]}*`
      : `${domName[0]}${"*".repeat(Math.min(5, domName.length - 2))}${domName[domName.length - 1]}`;
  return `${maskedLocal}@${maskedDom}.${"*".repeat(Math.max(2, tld.length))}`;
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

export function PublicMessageMeCard({
  profileId,
  username,
  displayName,
  avatarUrl,
  config,
  visitorCountry,
  viewerEmail,
  viewerName,
  buttonStyle,
  buttonRadius,
  inPreview = false,
}: PublicMessageMeCardProps) {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);

  const [step, setStep] = useState<ChatStep>("compose");
  const [draftInput, setDraftInput] = useState("");
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  // Visitor identity state (saved email & name)
  const [savedEmail, setSavedEmail] = useState<string>(viewerEmail || "");
  const [savedName, setSavedName] = useState<string>(viewerName || "");
  const [usingMaskedPreset, setUsingMaskedPreset] = useState<boolean>(
    Boolean(viewerEmail)
  );
  const [emailInput, setEmailInput] = useState<string>(viewerEmail || "");
  const [nameInput, setNameInput] = useState<string>(viewerName || "");
  const [hasCompletedIdentity, setHasCompletedIdentity] = useState(false);
  const [promoShown, setPromoShown] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [openedTimeLabel, setOpenedTimeLabel] = useState("Today");

  const [visitorPlatform, setVisitorPlatform] = useState<string | null>(null);
  const [visitorLanguage, setVisitorLanguage] = useState<string | null>(null);
  const [isShortLinkVisit, setIsShortLinkVisit] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const greetingText = useMemo(() => {
    const custom = (config.subtitle || "").trim();
    if (custom && custom.toLowerCase() !== "let's chat!") {
      return custom;
    }
    return "Hey 👋 feel free to say hi or ask me anything!";
  }, [config.subtitle]);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setOpenedTimeLabel(`Today at ${hh}:${mm}`);

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source");
    const shortFlag = params.get("message") === "1";
    setIsShortLinkVisit(shortFlag);
    setVisitorPlatform(
      detectVisitorPlatformFromReferrer(document.referrer, utmSource)
    );
    setVisitorLanguage(navigator.language || null);

    // Hydrate saved visitor email/name if not already provided by logged-in viewer
    if (!viewerEmail) {
      try {
        const stored = localStorage.getItem(VISITOR_IDENTITY_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.email) {
            setSavedEmail(parsed.email);
            setEmailInput(parsed.email);
            setUsingMaskedPreset(true);
          }
          if (parsed?.name) {
            setSavedName(parsed.name);
            setNameInput(parsed.name);
          }
        }
      } catch {}
    }
  }, [viewerEmail]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: "greeting",
          sender: "creator",
          text: greetingText,
        },
      ]);
    }
  }, [isOpen, messages.length, greetingText]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, step, isOpen]);

  const ruleEval = useMemo(() => {
    if (inPreview || !config.rules || config.rules.length === 0) {
      return { hidden: false, titleOverride: null };
    }
    return evaluateMessageMeRules(config.rules, {
      country: visitorCountry,
      platform: visitorPlatform,
      language: visitorLanguage,
    });
  }, [config.rules, inPreview, visitorCountry, visitorPlatform, visitorLanguage]);

  // Handle Prioritize modes (Auto-expand & Redirect) and ?message=1 short link
  useEffect(() => {
    if (inPreview || !config.enabled || ruleEval.hidden) return;

    if (config.prioritize === "redirect" && config.redirectUrl) {
      window.location.replace(config.redirectUrl);
      return;
    }

    if (config.prioritize === "auto-expand" || isShortLinkVisit) {
      setIsOpen(true);
    }
  }, [
    config.enabled,
    config.prioritize,
    config.redirectUrl,
    inPreview,
    isShortLinkVisit,
    ruleEval.hidden,
  ]);

  if (!config.enabled || ruleEval.hidden) {
    return null;
  }

  const effectiveTitle = ruleEval.titleOverride || config.title || "Message me";
  const effectiveSubtitle = config.subtitle || "Let's chat!";
  const effectiveImage = config.thumbnail || avatarUrl || null;
  const animClass = getMessageMeAnimationClass(config.animation);

  const trackClick = () => {
    if (inPreview) return;
    fetch("/api/message-me/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profileId,
        source: isShortLinkVisit ? "short_link" : "profile",
        referrer: typeof document !== "undefined" ? document.referrer : undefined,
      }),
    }).catch(() => {});
  };

  const handleOpenChat = () => {
    trackClick();
    setIsOpen(true);
  };

  const sendToServer = async (
    text: string,
    email: string,
    name: string,
    pendingBubbleId?: string
  ) => {
    setIsSending(true);
    try {
      if (!inPreview) {
        const res = await fetch("/api/message-me/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profileId,
            content: text,
            senderName: name || undefined,
            senderContact: email || undefined,
            source: isShortLinkVisit ? "short_link" : "profile",
            referrer:
              typeof document !== "undefined" ? document.referrer : undefined,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Could not send message");
      }

      // Mark visitor's message as confirmed (remove "Only visible to you")
      setMessages((prev) => {
        const updated = prev.map((m) =>
          pendingBubbleId && m.id === pendingBubbleId
            ? { ...m, onlyVisibleToYou: false }
            : m
        );

        // Append the BioSpace promotional notification card right after name/send (Screenshot 4)
        if (!promoShown) {
          return [
            ...updated,
            {
              id: `promo_${Date.now()}`,
              sender: "biospace_promo",
              text: `Hey! To be notified when @${username} replies, use BioSpace and log in using your email, ${email}.`,
              emailForPromo: email,
              onlyVisibleToYou: true,
            },
          ];
        }
        return updated;
      });

      setPromoShown(true);
      setHasCompletedIdentity(true);
      setSavedEmail(email);
      setSavedName(name);
      setPendingMessage(null);
      setStep("compose");

      try {
        localStorage.setItem(
          VISITOR_IDENTITY_KEY,
          JSON.stringify({ email, name })
        );
      } catch {}
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  // Step 1: Visitor submits message from bottom pill bar
  const handleSendDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draftInput.trim();
    if (!clean || isSending) return;

    const msgId = `msg_${Date.now()}`;
    setDraftInput("");

    if (hasCompletedIdentity && savedEmail && savedName) {
      setMessages((prev) => [
        ...prev,
        { id: msgId, sender: "visitor", text: clean },
      ]);
      await sendToServer(clean, savedEmail, savedName, msgId);
      return;
    }

    // First message -> show right dark bubble with "Only visible to you" and open Email confirmation card (Screenshot 2)
    setMessages((prev) => [
      ...prev,
      {
        id: msgId,
        sender: "visitor",
        text: clean,
        onlyVisibleToYou: true,
      },
    ]);
    setPendingMessage(clean);
    setStep("email");
  };

  // Step 2: Visitor confirms email (Screenshot 2) -> transitions to Name step (Screenshot 3)
  const handleConfirmEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedEmail = (usingMaskedPreset ? savedEmail : emailInput).trim();
    if (!isValidEmail(resolvedEmail)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setSavedEmail(resolvedEmail);
    setEmailInput(resolvedEmail);
    setStep("name");
  };

  // Step 3: Visitor enters their name (Screenshot 3) -> sends message & shows BioSpace promo card (Screenshot 4)
  const handleConfirmName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) {
      toast.error("Please enter your name");
      return;
    }
    const textToSend = pendingMessage || "Hi!";
    const lastPending = [...messages]
      .reverse()
      .find((m) => m.sender === "visitor" && m.onlyVisibleToYou);

    await sendToServer(textToSend, savedEmail, cleanName, lastPending?.id);
  };

  const handleHeaderBackOrClose = () => {
    if (step === "name") {
      setStep("email");
      return;
    }
    if (step === "email") {
      // Remove unconfirmed message and return to compose
      setMessages((prev) => prev.filter((m) => !m.onlyVisibleToYou || m.sender !== "visitor"));
      setPendingMessage(null);
      setStep("compose");
      return;
    }
    setIsOpen(false);
  };

  const chatModal =
    isOpen && mounted
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Message @${username}`}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-2 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex h-[92dvh] max-h-[760px] w-full max-w-[440px] flex-col overflow-hidden rounded-[32px] bg-[#fbfbf9] text-zinc-950 shadow-[0_28px_80px_rgba(0,0,0,0.45)] animate-in zoom-in-95 slide-in-from-bottom-4 duration-200"
            >
              {/* TOP FLOATING HEADER (matching Screenshots 1-4) */}
              <div className="relative z-20 flex items-start justify-between px-4 pt-4 pb-2">
                <button
                  type="button"
                  onClick={handleHeaderBackOrClose}
                  aria-label={step === "compose" ? "Close chat" : "Back"}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-900 shadow-sm transition-all hover:bg-zinc-50 active:scale-95"
                >
                  {step === "compose" ? (
                    <X className="h-5 w-5" />
                  ) : (
                    <ArrowLeft className="h-5 w-5" />
                  )}
                </button>

                {/* Center overlapping avatar + @username pill */}
                <div className="flex flex-col items-center">
                  <div className="h-12 w-12 overflow-hidden rounded-full bg-zinc-950 ring-2 ring-white shadow-md">
                    {avatarUrl || effectiveImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarUrl || effectiveImage || ""}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-base font-black text-[#d2e823]">
                        {(displayName || username).slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="-mt-2.5 rounded-full border border-zinc-200/70 bg-white px-4 py-1 text-[13px] font-extrabold tracking-tight text-zinc-950 shadow-sm">
                    @{username}
                  </div>
                </div>

                {/* Right more menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowHeaderMenu((prev) => !prev)}
                    aria-label="More options"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-900 shadow-sm transition-all hover:bg-zinc-50 active:scale-95"
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </button>

                  {showHeaderMenu && (
                    <div className="absolute right-0 top-13 z-30 w-44 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderMenu(false);
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/${username}?message=1`
                            );
                            toast.success("Chat link copied!");
                          }
                        }}
                        className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
                      >
                        Copy chat link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderMenu(false);
                          setMessages([
                            {
                              id: "greeting",
                              sender: "creator",
                              text: greetingText,
                            },
                          ]);
                          setStep("compose");
                          setPendingMessage(null);
                          setPromoShown(false);
                        }}
                        className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
                      >
                        Reset conversation
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* CHAT MESSAGES STREAM */}
              <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3">
                <p className="mb-5 text-center text-[12px] font-medium text-zinc-500">
                  {openedTimeLabel}
                </p>

                <div className="space-y-4">
                  {messages.map((item) => {
                    if (item.sender === "creator") {
                      return (
                        <div
                          key={item.id}
                          className="flex items-end gap-2.5 pr-8"
                        >
                          <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-zinc-950">
                            {avatarUrl || effectiveImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={avatarUrl || effectiveImage || ""}
                                alt={displayName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-black text-[#d2e823]">
                                {(displayName || username).slice(0, 1).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="rounded-[20px] rounded-bl-md bg-[#f2f1ee] px-4 py-3 text-[14px] leading-snug font-medium text-zinc-900">
                            {item.text}
                          </div>
                        </div>
                      );
                    }

                    if (item.sender === "visitor") {
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col items-end pl-12"
                        >
                          <div className="relative rounded-[20px] rounded-br-sm bg-[#1c2331] px-4 py-2.5 text-[14px] font-medium text-white shadow-xs">
                            {item.text}
                          </div>
                          {item.onlyVisibleToYou && (
                            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                              <Eye className="h-3.5 w-3.5" />
                              <span>Only visible to you</span>
                            </span>
                          )}
                        </div>
                      );
                    }

                    // BioSpace promotional notification bubbles (exact Screenshot 4 design!)
                    return (
                      <div key={item.id} className="space-y-2 pr-6 pt-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="pl-9">
                          <div className="rounded-[20px] rounded-bl-md bg-[#f2f1ee] px-4 py-3 text-[13.5px] leading-relaxed font-medium text-zinc-900">
                            {item.text}
                          </div>
                        </div>

                        <div className="flex items-end gap-2.5">
                          {/* Bright BioSpace green circular icon badge */}
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#39e04f] text-zinc-950 shadow-xs">
                            <Sparkles className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>

                          {/* BioSpace promo card with blue Get button */}
                          <div className="flex items-center gap-3 rounded-[22px] rounded-bl-md bg-[#f2f1ee] py-2.5 pl-3 pr-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#254f1a] text-[#d2e823] shadow-xs">
                              <Sparkles className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 pr-1">
                              <p className="truncate text-[13.5px] font-bold text-zinc-950">
                                Use BioSpace
                              </p>
                              <p className="truncate text-[10.5px] font-medium text-zinc-500">
                                Create your free page
                              </p>
                            </div>
                            <a
                              href="/sign-up"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#0084ff] px-4 text-[13px] font-bold text-white shadow-xs transition-all hover:bg-[#0070db] active:scale-95"
                            >
                              Get
                            </a>
                          </div>
                        </div>

                        <div className="pl-9">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                            <Eye className="h-3.5 w-3.5" />
                            <span>Only visible to you</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={scrollEndRef} />
                </div>
              </div>

              {/* BOTTOM AREA: 3 STATES MATCHING SCREENSHOTS 1, 2, 3, 4 */}
              {step === "email" ? (
                /* STEP 2: Email Confirmation Sheet (Screenshot 2) */
                <div className="px-3 pb-3">
                  <form
                    onSubmit={handleConfirmEmail}
                    className="rounded-[26px] border border-zinc-200/80 bg-white p-5 shadow-[0_-6px_30px_rgba(0,0,0,0.06)] animate-in slide-in-from-bottom-3 duration-200"
                  >
                    <h3 className="text-center font-heading text-[16px] font-extrabold tracking-tight text-zinc-950">
                      Let @{username} know who you are
                    </h3>

                    <div className="mt-4">
                      {usingMaskedPreset && savedEmail ? (
                        <div className="rounded-xl bg-[#e7e6df] px-3.5 py-2.5">
                          <span className="block text-[11px] font-medium text-zinc-500">
                            Email
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[14px] font-semibold text-zinc-600">
                            {maskEmail(savedEmail)}
                          </span>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-zinc-200 bg-[#f4f3ef] px-3.5 py-2 focus-within:border-zinc-900 focus-within:bg-white">
                          <label
                            htmlFor="msgme-visitor-email"
                            className="block text-[11px] font-semibold text-zinc-500"
                          >
                            Email
                          </label>
                          <input
                            id="msgme-visitor-email"
                            type="email"
                            required
                            autoFocus
                            value={emailInput}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full bg-transparent text-[14px] font-medium text-zinc-950 outline-none placeholder:text-zinc-400"
                          />
                        </div>
                      )}

                      {usingMaskedPreset && savedEmail && (
                        <p className="mt-2 text-[12px] text-zinc-500">
                          Not you?{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setUsingMaskedPreset(false);
                              setEmailInput("");
                            }}
                            className="font-semibold text-zinc-800 underline underline-offset-2 hover:text-zinc-950"
                          >
                            Change email
                          </button>
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-[#8112ff] text-[14px] font-bold text-white shadow-sm transition-all hover:bg-[#6f0be0] active:scale-[0.99]"
                    >
                      Confirm &amp; send
                    </button>

                    <p className="mt-3 text-center text-[11px] leading-relaxed text-zinc-500">
                      By messaging, you agree to your contact details being
                      shared with @{username}, who may contact you.
                    </p>
                  </form>
                </div>
              ) : step === "name" ? (
                /* STEP 3: Visitor Name Input Bar (Screenshot 3) */
                <form
                  onSubmit={handleConfirmName}
                  className="border-t border-zinc-200/80 bg-white px-4 pb-5 pt-4 animate-in slide-in-from-bottom-2 duration-150"
                >
                  <p className="mb-3 text-[15px] font-extrabold tracking-tight text-zinc-950">
                    Let @{username} know who you are
                  </p>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      required
                      autoFocus
                      maxLength={80}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Your name"
                      className="h-12 flex-1 rounded-2xl border border-zinc-200 bg-white px-4 text-[14px] font-medium text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-950"
                    />
                    <button
                      type="submit"
                      disabled={isSending || !nameInput.trim()}
                      aria-label="Send message with name"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white transition-all hover:bg-zinc-800 active:scale-95 disabled:bg-zinc-200 disabled:text-zinc-500"
                    >
                      {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ChevronRight className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                /* STEP 1 & 4: Floating Pill Message Input Bar (Screenshots 1 & 4) */
                <div className="px-3 pb-3 pt-1">
                  <form
                    onSubmit={handleSendDraft}
                    className="flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white py-2 pl-5 pr-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)]"
                  >
                    <input
                      type="text"
                      value={draftInput}
                      maxLength={1000}
                      onChange={(e) => setDraftInput(e.target.value)}
                      placeholder={`Write something to @${username}`}
                      className="h-9 flex-1 bg-transparent text-[14px] font-medium text-zinc-950 outline-none placeholder:text-zinc-400"
                    />
                    <button
                      type="submit"
                      disabled={isSending || !draftInput.trim()}
                      aria-label="Send"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white transition-all hover:bg-zinc-800 active:scale-95 disabled:bg-[#a6a6a6] disabled:text-white/90"
                    >
                      {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="w-full">
      {/* DISPLAY MODE: FEATURED CARD */}
      {config.display === "featured" ? (
        <div
          className={`relative overflow-hidden rounded-[26px] border border-white/20 bg-white/85 px-5 pb-5 pt-6 text-center text-zinc-900 shadow-lg backdrop-blur-xl transition-transform duration-300 ${animClass}`}
        >
          <div className="mx-auto flex flex-col items-center">
            <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-white shadow-md">
              {effectiveImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={effectiveImage}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-lg font-black text-white">
                  {(displayName || username).slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenChat}
              className="-mt-3 flex w-full max-w-[240px] items-center justify-between rounded-full bg-white py-2 pl-4 pr-2 text-left shadow-md ring-1 ring-black/5 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span className="truncate text-[13px] font-medium text-zinc-500">
                {effectiveTitle}
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white">
                <Send className="h-3.5 w-3.5" />
              </span>
            </button>

            <p className="mt-3 text-[15px] font-extrabold tracking-tight text-zinc-950">
              {effectiveSubtitle}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-zinc-600">
              Personal replies · {formatRelativeActive(config.lastActiveAt)}
            </p>
          </div>
        </div>
      ) : (
        /* DISPLAY MODE: CLASSIC LINK BUTTON */
        <button
          type="button"
          onClick={handleOpenChat}
          style={{
            ...buttonStyle,
            borderRadius: buttonRadius,
          }}
          className={`group relative flex w-full items-center justify-center px-12 py-3.5 text-center shadow-sm transition-all duration-200 hover:scale-[1.015] active:scale-[0.99] ${animClass}`}
        >
          {effectiveImage && (
            <span className="absolute left-2.5 h-9 w-9 overflow-hidden rounded-xl border border-white/15 bg-black/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={effectiveImage}
                alt={effectiveTitle}
                className="h-full w-full object-cover"
              />
            </span>
          )}
          <span className="truncate text-[14px] font-bold tracking-tight">
            {effectiveTitle}
          </span>
          <Send className="absolute right-4 h-4 w-4 opacity-80 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}

      {chatModal}
    </div>
  );
}
