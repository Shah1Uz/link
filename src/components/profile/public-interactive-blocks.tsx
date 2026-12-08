"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { resolveThemeSurface, themeButtonStyle, withAlpha } from "./theme-surface";
import { formatUrlForHref } from "@/lib/utils";
import { toast } from "sonner";

export interface PublicPollConfig {
  enabled: boolean;
  question: string;
  options: Array<{ id: string; label: string; votesCount: number }>;
}

export interface PublicCountdownConfig {
  enabled: boolean;
  title: string;
  targetAt: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
}

export interface PublicContactFormConfig {
  enabled: boolean;
  title: string;
  subtitle?: string | null;
  buttonText?: string | null;
  askPhone?: boolean;
}

interface PublicInteractiveBlocksProps {
  profileId: string;
  theme?: any;
  poll?: PublicPollConfig;
  countdown?: PublicCountdownConfig;
  contactForm?: PublicContactFormConfig;
  inPreview?: boolean;
}

function CountdownWidget({
  countdown,
  theme,
}: {
  countdown: PublicCountdownConfig;
  theme?: any;
}) {
  const ts = resolveThemeSurface(theme);
  const btnStyle = themeButtonStyle(theme);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = countdown.targetAt ? new Date(countdown.targetAt).getTime() : 0;
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const isFinished = !targetMs || diffSec <= 0;

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      className="w-full rounded-[26px] border p-5 text-center shadow-lg backdrop-blur-xl"
      style={{
        backgroundColor: ts.surface,
        borderColor: ts.border,
        color: ts.text,
      }}
    >
      <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider"
        style={{ backgroundColor: withAlpha(ts.text, 0.1) }}
      >
        <Clock className="h-3 w-3" />
        <span>{isFinished ? "Live Now" : "Countdown"}</span>
      </div>

      <h3 className="mt-2.5 font-heading text-lg font-black tracking-tight">
        {countdown.title || "Dropping soon"}
      </h3>

      {!isFinished ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {[
            { label: "Days", value: pad(days) },
            { label: "Hours", value: pad(hours) },
            { label: "Mins", value: pad(minutes) },
            { label: "Secs", value: pad(seconds) },
          ].map((unit) => (
            <div
              key={unit.label}
              className="rounded-2xl border py-2.5"
              style={{
                backgroundColor: withAlpha(ts.text, 0.08),
                borderColor: ts.border,
              }}
            >
              <span className="block font-heading text-xl font-black tabular-nums sm:text-2xl">
                {unit.value}
              </span>
              <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-wider opacity-70">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs font-semibold opacity-80">
          The countdown has ended!
        </p>
      )}

      {countdown.ctaLabel && countdown.ctaUrl && (
        <a
          href={formatUrlForHref(countdown.ctaUrl)}
          target="_blank"
          rel="noopener noreferrer"
          style={btnStyle}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 py-3 text-xs font-bold shadow-md transition-transform hover:scale-[1.01] active:scale-[0.99] no-underline"
        >
          <span>{countdown.ctaLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

function PollWidget({
  profileId,
  poll,
  theme,
  inPreview,
}: {
  profileId: string;
  poll: PublicPollConfig;
  theme?: any;
  inPreview?: boolean;
}) {
  const ts = resolveThemeSurface(theme);
  const [options, setOptions] = useState(poll.options);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(null);
  const [isVoting, setIsVoting] = useState(false);

  const storageKey = `bs_poll_voted_${profileId}_${poll.question}`;

  useEffect(() => {
    setOptions(poll.options);
  }, [poll.options]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setVotedOptionId(saved);
    } catch {}
  }, [storageKey]);

  const totalVotes = useMemo(
    () => options.reduce((sum, o) => sum + (o.votesCount || 0), 0),
    [options]
  );

  const handleVote = async (optionId: string) => {
    if (votedOptionId || isVoting) return;
    if (inPreview) {
      setVotedOptionId(optionId);
      setOptions((prev) =>
        prev.map((o) =>
          o.id === optionId ? { ...o, votesCount: o.votesCount + 1 } : o
        )
      );
      return;
    }

    setIsVoting(true);
    try {
      const res = await fetch("/api/blocks/poll/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, optionId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Vote failed");
      if (Array.isArray(json.options)) {
        setOptions(json.options);
      }
      setVotedOptionId(optionId);
      try {
        localStorage.setItem(storageKey, optionId);
      } catch {}
      toast.success("Vote recorded!");
    } catch (err: any) {
      toast.error(err?.message || "Could not submit vote");
    } finally {
      setIsVoting(false);
    }
  };

  if (options.length < 2) return null;

  return (
    <div
      className="w-full rounded-[26px] border p-5 text-left shadow-lg backdrop-blur-xl"
      style={{
        backgroundColor: ts.surface,
        borderColor: ts.border,
        color: ts.text,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
          style={{ backgroundColor: withAlpha(ts.text, 0.1) }}
        >
          <BarChart3 className="h-3 w-3" />
          Poll
        </span>
        {votedOptionId && (
          <span className="text-[11px] font-semibold opacity-75">
            {totalVotes} vote{totalVotes === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 font-heading text-base font-extrabold leading-snug tracking-tight">
        {poll.question}
      </h3>

      <div className="mt-3.5 space-y-2">
        {options.map((opt) => {
          const pct =
            totalVotes > 0 ? Math.round((opt.votesCount / totalVotes) * 100) : 0;
          const isPicked = votedOptionId === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(votedOptionId) || isVoting}
              onClick={() => handleVote(opt.id)}
              className="relative flex w-full items-center justify-between overflow-hidden rounded-2xl border px-4 py-3 text-left text-xs font-bold transition-all hover:scale-[1.01] disabled:cursor-default disabled:hover:scale-100"
              style={{
                borderColor: isPicked ? theme?.accentColor || ts.text : ts.border,
                backgroundColor: withAlpha(ts.text, 0.06),
              }}
            >
              {votedOptionId && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: withAlpha(
                      isPicked ? theme?.accentColor || ts.text : ts.text,
                      isPicked ? 0.3 : 0.14
                    ),
                  }}
                />
              )}

              <span className="relative z-10 flex items-center gap-2 pr-2">
                {isPicked && <Check className="h-3.5 w-3.5 shrink-0" />}
                <span>{opt.label}</span>
              </span>

              {votedOptionId && (
                <span className="relative z-10 shrink-0 font-mono text-xs font-black tabular-nums">
                  {pct}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ContactFormWidget({
  profileId,
  contactForm,
  theme,
  inPreview,
}: {
  profileId: string;
  contactForm: PublicContactFormConfig;
  theme?: any;
  inPreview?: boolean;
}) {
  const ts = resolveThemeSurface(theme);
  const btnStyle = themeButtonStyle(theme);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message");
      return;
    }
    if (inPreview) {
      setSent(true);
      return;
    }
    setIsSending(true);
    try {
      const res = await fetch("/api/blocks/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          message: message.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not send inquiry");
      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      toast.success("Inquiry sent!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to send inquiry");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="w-full rounded-[26px] border p-5 text-left shadow-lg backdrop-blur-xl"
      style={{
        backgroundColor: ts.surface,
        borderColor: ts.border,
        color: ts.text,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-xl"
          style={{ backgroundColor: withAlpha(ts.text, 0.12) }}
        >
          <Mail className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-heading text-base font-extrabold leading-tight">
            {contactForm.title || "Work with me"}
          </h3>
          {contactForm.subtitle && (
            <p className="text-[11px] opacity-75">{contactForm.subtitle}</p>
          )}
        </div>
      </div>

      {sent ? (
        <div className="mt-4 rounded-2xl border p-5 text-center" style={{ borderColor: ts.border }}>
          <Check className="mx-auto h-7 w-7 text-emerald-400" />
          <p className="mt-2 text-sm font-extrabold">Thanks! Inquiry received.</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-3 rounded-full px-4 py-1.5 text-xs font-bold underline"
          >
            Send another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="h-10 rounded-xl border px-3 text-xs outline-none placeholder:opacity-60"
              style={{
                backgroundColor: withAlpha(ts.text, 0.06),
                borderColor: ts.border,
                color: ts.text,
              }}
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="h-10 rounded-xl border px-3 text-xs outline-none placeholder:opacity-60"
              style={{
                backgroundColor: withAlpha(ts.text, 0.06),
                borderColor: ts.border,
                color: ts.text,
              }}
            />
          </div>

          {contactForm.askPhone !== false && (
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone or @telegram (optional)"
              className="h-10 w-full rounded-xl border px-3 text-xs outline-none placeholder:opacity-60"
              style={{
                backgroundColor: withAlpha(ts.text, 0.06),
                borderColor: ts.border,
                color: ts.text,
              }}
            />
          )}

          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell me about your project or inquiry..."
            className="w-full resize-none rounded-xl border p-3 text-xs outline-none placeholder:opacity-60"
            style={{
              backgroundColor: withAlpha(ts.text, 0.06),
              borderColor: ts.border,
              color: ts.text,
            }}
          />

          <button
            type="submit"
            disabled={isSending}
            style={btnStyle}
            className="flex h-11 w-full items-center justify-center gap-2 text-xs font-bold shadow-md transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>
              {isSending
                ? "Sending..."
                : contactForm.buttonText || "Send inquiry"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}

export function PublicInteractiveBlocks({
  profileId,
  theme,
  poll,
  countdown,
  contactForm,
  inPreview = false,
}: PublicInteractiveBlocksProps) {
  const showCountdown = Boolean(countdown?.enabled && countdown.targetAt);
  const showPoll = Boolean(poll?.enabled && (poll.options?.length ?? 0) >= 2);
  const showContact = Boolean(contactForm?.enabled);

  if (!showCountdown && !showPoll && !showContact) return null;

  return (
    <div className="space-y-4 pt-2">
      {showCountdown && countdown && (
        <CountdownWidget countdown={countdown} theme={theme} />
      )}
      {showPoll && poll && (
        <PollWidget
          profileId={profileId}
          poll={poll}
          theme={theme}
          inPreview={inPreview}
        />
      )}
      {showContact && contactForm && (
        <ContactFormWidget
          profileId={profileId}
          contactForm={contactForm}
          theme={theme}
          inPreview={inPreview}
        />
      )}
    </div>
  );
}
