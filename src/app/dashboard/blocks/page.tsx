"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { useI18n } from "@/components/i18n-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

type BlockTab = "poll" | "countdown" | "contact" | "coupons";

interface PollOpt {
  id?: string;
  label: string;
  votesCount: number;
}

interface ContactLead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface CouponRecord {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isEnabled: boolean;
}

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function InteractiveBlocksPage() {
  const { L } = useI18n();
  const [activeTab, setActiveTab] = useState<BlockTab>("poll");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Poll state
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("What should I create next?");
  const [pollOptions, setPollOptions] = useState<PollOpt[]>([
    { label: "New YouTube video", votesCount: 0 },
    { label: "Exclusive tutorial", votesCount: 0 },
  ]);

  // Countdown state
  const [countdownEnabled, setCountdownEnabled] = useState(false);
  const [countdownTitle, setCountdownTitle] = useState("Dropping soon");
  const [countdownTargetAt, setCountdownTargetAt] = useState("");
  const [countdownCtaLabel, setCountdownCtaLabel] = useState("");
  const [countdownCtaUrl, setCountdownCtaUrl] = useState("");

  // Contact form state
  const [contactEnabled, setContactEnabled] = useState(false);
  const [contactTitle, setContactTitle] = useState("Work with me");
  const [contactSubtitle, setContactSubtitle] = useState(
    "Send a collaboration or business inquiry."
  );
  const [contactButtonText, setContactButtonText] = useState("Send inquiry");
  const [contactAskPhone, setContactAskPhone] = useState(true);
  const [submissions, setSubmissions] = useState<ContactLead[]>([]);

  // Coupons state
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("20");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/blocks", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.blocks?.poll) {
        setPollEnabled(Boolean(json.blocks.poll.enabled));
        setPollQuestion(json.blocks.poll.question || "What should I create next?");
        if (json.blocks.poll.options?.length > 0) {
          setPollOptions(json.blocks.poll.options);
        }
      }
      if (json.blocks?.countdown) {
        setCountdownEnabled(Boolean(json.blocks.countdown.enabled));
        setCountdownTitle(json.blocks.countdown.title || "Dropping soon");
        setCountdownTargetAt(toDatetimeLocal(json.blocks.countdown.targetAt));
        setCountdownCtaLabel(json.blocks.countdown.ctaLabel || "");
        setCountdownCtaUrl(json.blocks.countdown.ctaUrl || "");
      }
      if (json.blocks?.contactForm) {
        setContactEnabled(Boolean(json.blocks.contactForm.enabled));
        setContactTitle(json.blocks.contactForm.title || "Work with me");
        setContactSubtitle(json.blocks.contactForm.subtitle || "");
        setContactButtonText(json.blocks.contactForm.buttonText || "Send inquiry");
        setContactAskPhone(json.blocks.contactForm.askPhone !== false);
      }
      setSubmissions(Array.isArray(json.submissions) ? json.submissions : []);
      setCoupons(Array.isArray(json.coupons) ? json.coupons : []);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pollOptions
      .map((o) => ({ id: o.id, label: o.label.trim() }))
      .filter((o) => o.label.length > 0);
    if (cleaned.length < 2) {
      toast.error("Please add at least 2 poll options");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pollEnabled,
          pollQuestion: pollQuestion.trim() || "What should I create next?",
          pollOptions: cleaned,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save poll");
      if (Array.isArray(json.pollOptions)) setPollOptions(json.pollOptions);
      toast.success("Poll saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save poll");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetVotes = async () => {
    const res = await fetch("/api/blocks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetPollVotes: true }),
    });
    if (res.ok) {
      setPollOptions((prev) => prev.map((o) => ({ ...o, votesCount: 0 })));
      toast.success("Poll votes reset to 0");
    }
  };

  const handleSaveCountdown = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countdownEnabled,
          countdownTitle: countdownTitle.trim() || "Dropping soon",
          countdownTargetAt: countdownTargetAt
            ? new Date(countdownTargetAt).toISOString()
            : null,
          countdownCtaLabel: countdownCtaLabel.trim() || null,
          countdownCtaUrl: countdownCtaUrl.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save countdown");
      toast.success("Countdown saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save countdown");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactFormEnabled: contactEnabled,
          contactFormTitle: contactTitle.trim() || "Work with me",
          contactFormSubtitle: contactSubtitle.trim() || null,
          contactFormButtonText: contactButtonText.trim() || "Send inquiry",
          contactFormAskPhone: contactAskPhone,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save contact form");
      toast.success("Contact form saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save contact form");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(discountValue);
    if (!couponCode.trim() || !Number.isFinite(numericVal) || numericVal <= 0) {
      toast.error("Enter a valid promo code and discount amount");
      return;
    }
    setIsCreatingCoupon(true);
    try {
      const res = await fetch("/api/store/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          discountType,
          discountValue: numericVal,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not create coupon");
      setCoupons((prev) => [json.coupon, ...prev]);
      setCouponCode("");
      setMaxUses("");
      setExpiresAt("");
      toast.success(`Promo code ${json.coupon.code} created!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create coupon");
    } finally {
      setIsCreatingCoupon(false);
    }
  };

  const unreadLeads = submissions.filter((s) => !s.isRead).length;

  return (
    <div>
      <DashboardHeader
        title={L("Interaktiv bloklar va kuponlar", "Интерактивные блоки и купоны", "Interactive Blocks & Coupons")}
        description={L(
          "BioSpace sahifangizga jonli so'rovnomalar, sanagichlar (countdown), aloqa formasi va do'kon promokodlarini qo'shing.",
          "Добавляйте опросы, таймеры обратного отсчёта, формы заявок и промокоды магазина в ваш BioSpace.",
          "Add live Polls, launch Countdowns, Contact Lead Forms, and Store Promo Codes to your BioSpace."
        )}
      />

      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* 4-Tab Bar */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border/80 bg-surface/60 p-1 sm:grid-cols-4 sm:rounded-full">
          {(
            [
              { id: "poll", label: L("So'rovnoma", "Опрос", "Poll"), icon: BarChart3 },
              { id: "countdown", label: L("Taymer", "Таймер", "Countdown"), icon: Clock },
              {
                id: "contact",
                label:
                  unreadLeads > 0
                    ? `${L("Aloqa", "Заявки", "Contact")} (${unreadLeads})`
                    : L("Aloqa formasi", "Форма связи", "Contact Form"),
                icon: Mail,
              },
              { id: "coupons", label: L("Promokodlar", "Промокоды", "Promo Codes"), icon: Tag },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all sm:rounded-full ${
                  isActive
                    ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
          </div>
        ) : (
          <>
            {/* TAB 1: POLL */}
            {activeTab === "poll" && (
              <form onSubmit={handleSavePoll} className="space-y-5">
                <Card className="space-y-5 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-heading text-sm font-black">
                        Show Poll on BioSpace
                      </h2>
                      <p className="text-[11px] text-text-secondary">
                        Let visitors vote right on your bio page and see live results.
                      </p>
                    </div>
                    <Switch checked={pollEnabled} onCheckedChange={setPollEnabled} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="poll-q">Question</Label>
                    <Input
                      id="poll-q"
                      value={pollQuestion}
                      maxLength={160}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder="What should I release next?"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Label>Options (2 to 6)</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleResetVotes}
                        className="h-7 gap-1 text-[11px] text-text-secondary"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset votes
                      </Button>
                    </div>

                    {pollOptions.map((opt, idx) => (
                      <div key={opt.id || idx} className="flex items-center gap-2">
                        <Input
                          value={opt.label}
                          maxLength={80}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                        />
                        <Badge variant="outline" className="shrink-0 tabular-nums text-[10px]">
                          {opt.votesCount} votes
                        </Badge>
                        {pollOptions.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="h-9 w-9 shrink-0 text-text-secondary hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}

                    {pollOptions.length < 6 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPollOptions((prev) => [...prev, { label: "", votesCount: 0 }])
                        }
                        className="gap-1.5 rounded-full text-xs font-bold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add option
                      </Button>
                    )}
                  </div>

                  <Button
                    type="submit"
                    isLoading={isSaving}
                    className="gap-1.5 rounded-full px-6 text-xs font-bold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Poll
                  </Button>
                </Card>
              </form>
            )}

            {/* TAB 2: COUNTDOWN */}
            {activeTab === "countdown" && (
              <form onSubmit={handleSaveCountdown} className="space-y-5">
                <Card className="space-y-5 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-heading text-sm font-black">
                        Show Countdown Timer
                      </h2>
                      <p className="text-[11px] text-text-secondary">
                        Build hype for an album drop, course launch, live stream, or sale.
                      </p>
                    </div>
                    <Switch
                      checked={countdownEnabled}
                      onCheckedChange={setCountdownEnabled}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="cd-title">Event Title</Label>
                      <Input
                        id="cd-title"
                        value={countdownTitle}
                        maxLength={100}
                        onChange={(e) => setCountdownTitle(e.target.value)}
                        placeholder="New Collection Drops In..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cd-date">Target Date &amp; Time</Label>
                      <Input
                        id="cd-date"
                        type="datetime-local"
                        value={countdownTargetAt}
                        onChange={(e) => setCountdownTargetAt(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cd-cta-label">CTA Button Label (optional)</Label>
                      <Input
                        id="cd-cta-label"
                        value={countdownCtaLabel}
                        maxLength={50}
                        onChange={(e) => setCountdownCtaLabel(e.target.value)}
                        placeholder="Pre-save on Spotify"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cd-cta-url">CTA Link URL (optional)</Label>
                      <Input
                        id="cd-cta-url"
                        type="url"
                        value={countdownCtaUrl}
                        onChange={(e) => setCountdownCtaUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    isLoading={isSaving}
                    className="gap-1.5 rounded-full px-6 text-xs font-bold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Countdown
                  </Button>
                </Card>
              </form>
            )}

            {/* TAB 3: CONTACT FORM & INQUIRIES */}
            {activeTab === "contact" && (
              <div className="space-y-6">
                <form onSubmit={handleSaveContact}>
                  <Card className="space-y-4 p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="font-heading text-sm font-black">
                          Show Contact / Lead Form
                        </h2>
                        <p className="text-[11px] text-text-secondary">
                          Collect brand sponsorship, freelance, and client leads directly on your bio.
                        </p>
                      </div>
                      <Switch
                        checked={contactEnabled}
                        onCheckedChange={setContactEnabled}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Form Heading</Label>
                        <Input
                          value={contactTitle}
                          maxLength={80}
                          onChange={(e) => setContactTitle(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Submit Button Text</Label>
                        <Input
                          value={contactButtonText}
                          maxLength={40}
                          onChange={(e) => setContactButtonText(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Subtitle</Label>
                        <Input
                          value={contactSubtitle}
                          maxLength={180}
                          onChange={(e) => setContactSubtitle(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-border/70 bg-surface/40 px-4 py-3">
                      <span className="text-xs font-bold">
                        Include Phone / Telegram handle field
                      </span>
                      <Switch
                        checked={contactAskPhone}
                        onCheckedChange={setContactAskPhone}
                      />
                    </div>

                    <Button
                      type="submit"
                      isLoading={isSaving}
                      className="gap-1.5 rounded-full px-6 text-xs font-bold"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Contact Form
                    </Button>
                  </Card>
                </form>

                {/* Leads Inbox */}
                <div className="space-y-3">
                  <h3 className="font-heading text-sm font-black">
                    Incoming Leads ({submissions.length})
                  </h3>
                  {submissions.length === 0 ? (
                    <Card className="p-8 text-center text-xs text-text-secondary">
                      No contact form inquiries yet.
                    </Card>
                  ) : (
                    submissions.map((sub) => (
                      <Card key={sub.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {!sub.isRead && (
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              )}
                              <span className="text-xs font-extrabold">{sub.name}</span>
                              <a
                                href={`mailto:${sub.email}`}
                                className="font-mono text-[11px] font-semibold text-blue-600 underline dark:text-sky-400"
                              >
                                {sub.email}
                              </a>
                              {sub.phone && (
                                <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px]">
                                  {sub.phone}
                                </span>
                              )}
                            </div>
                            <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                              {sub.message}
                            </p>
                            <p className="mt-2 text-[10px] text-text-secondary">
                              {new Date(sub.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={async () => {
                                const next = !sub.isRead;
                                setSubmissions((prev) =>
                                  prev.map((s) =>
                                    s.id === sub.id ? { ...s, isRead: next } : s
                                  )
                                );
                                await fetch(`/api/blocks/contact/${sub.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ isRead: next }),
                                });
                              }}
                              className="h-8 w-8 rounded-full"
                            >
                              {sub.isRead ? (
                                <CheckCheck className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={async () => {
                                setSubmissions((prev) =>
                                  prev.filter((s) => s.id !== sub.id)
                                );
                                await fetch(`/api/blocks/contact/${sub.id}`, {
                                  method: "DELETE",
                                });
                              }}
                              className="h-8 w-8 rounded-full text-text-secondary hover:text-red-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: STORE PROMO CODES / COUPONS */}
            {activeTab === "coupons" && (
              <div className="space-y-6">
                <Card className="p-5">
                  <h2 className="font-heading text-sm font-black">
                    Create Store Promo Code
                  </h2>
                  <p className="mt-0.5 text-[11px] text-text-secondary">
                    Buyers can enter these discount codes directly in your BioSpace Store checkout.
                  </p>

                  <form onSubmit={handleCreateCoupon} className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Promo Code</Label>
                        <Input
                          required
                          value={couponCode}
                          maxLength={24}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          placeholder="SAVE20"
                          className="font-mono font-bold uppercase"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Type</Label>
                        <select
                          value={discountType}
                          onChange={(e) =>
                            setDiscountType(e.target.value as "PERCENT" | "FIXED")
                          }
                          className="h-10 w-full rounded-xl border border-border/90 bg-background px-3 text-xs font-semibold"
                        >
                          <option value="PERCENT">Percent (%)</option>
                          <option value="FIXED">Fixed ($)</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Discount</Label>
                        <Input
                          required
                          type="number"
                          min="1"
                          step="0.01"
                          value={discountValue}
                          onChange={(e) => setDiscountValue(e.target.value)}
                          placeholder="20"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Max Uses (optional)</Label>
                        <Input
                          type="number"
                          min="1"
                          value={maxUses}
                          onChange={(e) => setMaxUses(e.target.value)}
                          placeholder="Unlimited"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Expires At (optional)</Label>
                        <Input
                          type="datetime-local"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      isLoading={isCreatingCoupon}
                      className="gap-1.5 rounded-full px-6 text-xs font-bold"
                    >
                      <Plus className="h-4 w-4" />
                      Create Promo Code
                    </Button>
                  </form>
                </Card>

                <div className="space-y-2.5">
                  {coupons.length === 0 ? (
                    <Card className="p-8 text-center text-xs text-text-secondary">
                      No promo codes yet. Create one like <span className="font-mono font-bold">WELCOME20</span> above!
                    </Card>
                  ) : (
                    coupons.map((c) => (
                      <Card
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-4 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300">
                              {c.code}
                            </span>
                            <Badge variant="verified" className="text-[10px]">
                              {c.discountType === "PERCENT"
                                ? `${c.discountValue}% OFF`
                                : `$${c.discountValue} OFF`}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-[11px] text-text-secondary">
                            Used: <strong>{c.usedCount}</strong>
                            {c.maxUses ? ` / ${c.maxUses}` : " (unlimited)"}
                            {c.expiresAt
                              ? ` · Expires ${new Date(c.expiresAt).toLocaleDateString()}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Switch
                            checked={c.isEnabled}
                            onCheckedChange={async (val) => {
                              setCoupons((prev) =>
                                prev.map((x) =>
                                  x.id === c.id ? { ...x, isEnabled: val } : x
                                )
                              );
                              await fetch(`/api/store/coupons/${c.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ isEnabled: val }),
                              });
                            }}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={async () => {
                              setCoupons((prev) => prev.filter((x) => x.id !== c.id));
                              await fetch(`/api/store/coupons/${c.id}`, {
                                method: "DELETE",
                              });
                              toast.success("Coupon deleted");
                            }}
                            className="h-8 w-8 rounded-full text-text-secondary hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
