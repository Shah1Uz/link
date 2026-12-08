"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Send, X } from "lucide-react";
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
  buttonStyle: React.CSSProperties;
  buttonRadius: string;
  inPreview?: boolean;
}

export function PublicMessageMeCard({
  profileId,
  username,
  displayName,
  avatarUrl,
  config,
  visitorCountry,
  buttonStyle,
  buttonRadius,
  inPreview = false,
}: PublicMessageMeCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [visitorPlatform, setVisitorPlatform] = useState<string | null>(null);
  const [visitorLanguage, setVisitorLanguage] = useState<string | null>(null);
  const [isShortLinkVisit, setIsShortLinkVisit] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source");
    const shortFlag = params.get("message") === "1";
    setIsShortLinkVisit(shortFlag);
    setVisitorPlatform(
      detectVisitorPlatformFromReferrer(document.referrer, utmSource)
    );
    setVisitorLanguage(navigator.language || null);
  }, []);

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

  const handleOpenComposer = () => {
    trackClick();
    setSentSuccess(false);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = messageText.trim();
    if (!cleanText) {
      toast.error("Please write a message first");
      return;
    }
    if (inPreview) {
      setSentSuccess(true);
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch("/api/message-me/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          content: cleanText,
          senderName: senderName.trim() || undefined,
          senderContact: senderContact.trim() || undefined,
          source: isShortLinkVisit ? "short_link" : "profile",
          referrer: typeof document !== "undefined" ? document.referrer : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not send message");

      setSentSuccess(true);
      setMessageText("");
      toast.success(`Message sent to ${displayName || `@${username}`}!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="w-full">
      {/* DISPLAY MODE: FEATURED CARD (matches Screenshot 1) */}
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
              onClick={handleOpenComposer}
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
          onClick={handleOpenComposer}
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

      {/* INLINE EXPANDED COMPOSER (Auto-expand or clicked) */}
      {isOpen && (
        <div className="mt-2.5 overflow-hidden rounded-[24px] border border-zinc-200/90 bg-white p-4 text-left text-zinc-950 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-zinc-900 text-white">
                {effectiveImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={effectiveImage}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-black">
                    {(displayName || username).slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <p className="text-[13px] font-extrabold leading-tight text-zinc-950">
                  {effectiveSubtitle}
                </p>
                <p className="text-[11px] font-medium text-zinc-500">
                  Direct to @{username}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close message box"
              className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {sentSuccess ? (
            <div className="flex flex-col items-center py-5 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <p className="mt-2.5 text-[14px] font-extrabold text-zinc-950">
                Message sent!
              </p>
              <p className="mt-0.5 text-[12px] text-zinc-500">
                {displayName || `@${username}`} will see it in their BioSpace inbox.
              </p>
              <button
                type="button"
                onClick={() => setSentSuccess(false)}
                className="mt-3 rounded-full bg-zinc-100 px-4 py-1.5 text-[12px] font-bold text-zinc-900 hover:bg-zinc-200"
              >
                Send another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <textarea
                rows={3}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={1000}
                placeholder="Write your message..."
                className="w-full resize-none rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[13px] text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  maxLength={80}
                  placeholder="Your name (optional)"
                  className="h-9 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-[12px] text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white"
                />
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  maxLength={120}
                  placeholder="Email or @telegram (optional)"
                  className="h-9 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-[12px] text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSending || !messageText.trim()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-zinc-950 text-[13px] font-bold text-white transition-all hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-50"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isSending ? "Sending..." : "Send message"}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
