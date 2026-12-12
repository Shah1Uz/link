"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Instagram,
  Plus,
  Sparkles,
  Send,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  Trash2,
  Edit3,
  Play,
  Loader2,
  Settings2,
  History,
  Zap,
  ExternalLink,
  RefreshCw,
  UserCheck,
  X,
  Lock,
  Unlink,
  Radio,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  InstagramAutomationRule,
  InstagramExecutionLog,
  InstagramTriggerType,
  AutomationExecutionOutput,
} from "@/lib/instagram-autodm";

interface SafeConnection {
  connected: boolean;
  mode: "live" | "demo";
  igAccountId: string;
  igUsername: string;
  igName: string;
  igAvatarUrl?: string | null;
  followersCount?: number;
  tokenExpiresAt?: string | null;
  connectedAt?: string | null;
}

interface ChatPlaceTemplate {
  templateKey: string;
  emoji: string;
  name: string;
  triggerType: InstagramTriggerType;
  keywords: string[];
  requireFollowGate: boolean;
}

interface SimChatBubble {
  id: string;
  sender: "user" | "bot";
  text: string;
  buttonLabel?: string | null;
  buttonUrl?: string | null;
  secondButtonLabel?: string | null;
  secondButtonUrl?: string | null;
  quickReplyLabel?: string | null;
  quickReplyRuleId?: string | null;
  badge?: string;
}

type ActiveTab = "rules" | "simulator" | "logs" | "setup";

const EMPTY_DRAFT = (bioUrl: string): Omit<InstagramAutomationRule, "id" | "stats" | "createdAt" | "updatedAt"> => ({
  name: "",
  isEnabled: true,
  triggerType: "COMMENT",
  matchMode: "KEYWORDS",
  keywords: ["LINK", "+"],
  targetMediaId: "ALL",
  publicReplyEnabled: true,
  publicReplies: [
    "Directingizga yubordim! 🔥",
    "Salom! Havola Directda 👇",
  ],
  requireFollowGate: true,
  followGateMessage:
    "Salom {{username}}! 👋 Havolani olish uchun avval sahifamga obuna bo'ling va pastdagi tugmani bosing 👇",
  followGateButtonLabel: "Obuna bo'ldim ✅",
  followNotYetMessage:
    "Hali obuna ko'rinmadi 🤔 Obuna bo'lib, tugmani qayta bosing!",
  dmMessage:
    "Rahmat {{username}}! 🎉 Mana siz so'ragan havola:",
  dmButtonLabel: "Havolani ochish 🔗",
  dmButtonUrl: bioUrl,
  secondButtonLabel: "",
  secondButtonUrl: "",
});

function InstagramAutoDMContent() {
  const { L } = useI18n();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("rules");
  const [connection, setConnection] = useState<SafeConnection | null>(null);
  const [rules, setRules] = useState<InstagramAutomationRule[]>([]);
  const [logs, setLogs] = useState<InstagramExecutionLog[]>([]);
  const [templates, setTemplates] = useState<ChatPlaceTemplate[]>([]);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [metaConfigured, setMetaConfigured] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileUsername, setProfileUsername] = useState("creator");

  // Demo connect handle input
  const [demoHandle, setDemoHandle] = useState("");
  const [connectingDemo, setConnectingDemo] = useState(false);

  // Rule builder modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [draft, setDraft] = useState(() => EMPTY_DRAFT("https://biospace.site/creator"));
  const [keywordsText, setKeywordsText] = useState("LINK, +");
  const [publicRepliesText, setPublicRepliesText] = useState(
    "Directingizga yubordim! 🔥\nSalom! Havola Directda 👇"
  );
  const [savingRule, setSavingRule] = useState(false);

  // Live Simulator state
  const [simTrigger, setSimTrigger] = useState<InstagramTriggerType>("COMMENT");
  const [simUsername, setSimUsername] = useState("aziz_creator");
  const [simText, setSimText] = useState("LINK");
  const [simIsFollower, setSimIsFollower] = useState(false);
  const [simRunning, setSimRunning] = useState(false);
  const [simPublicComment, setSimPublicComment] = useState<{
    sender: string;
    comment: string;
    reply: string | null;
  } | null>(null);
  const [simMessages, setSimMessages] = useState<SimChatBubble[]>([]);

  // Admin Meta App config form
  const [metaAppIdInput, setMetaAppIdInput] = useState("");
  const [metaAppSecretInput, setMetaAppSecretInput] = useState("");
  const [metaVerifyInput, setMetaVerifyInput] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  // Copy helper
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/instagram/workspace", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setConnection(data.connection || null);
      setRules(data.rules || []);
      setLogs(data.logs || []);
      setTemplates(data.templates || []);
      setWebhookUrl(data.webhookUrl || "");
      setCallbackUrl(data.callbackUrl || "");
      setVerifyToken(data.verifyToken || "");
      setMetaVerifyInput(data.verifyToken || "");
      setMetaConfigured(Boolean(data.metaConfigured));
      if (data.metaAppId) setMetaAppIdInput(data.metaAppId);
      setIsAdmin(Boolean(data.isAdmin));
      setProfileUsername(data.profileUsername || "creator");
      setDemoHandle(data.connection?.igUsername || data.profileUsername || "");
    } catch {
      toast.error(
        L(
          "Instagram AutoDM ma'lumotlarini yuklab bo'lmadi",
          "Не удалось загрузить Instagram Авто-DM",
          "Failed to load Instagram AutoDM workspace"
        )
      );
    } finally {
      setLoading(false);
    }
  }, [L]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    const connected = searchParams.get("connected");
    const err = searchParams.get("error");
    if (connected === "1") {
      toast.success(
        L(
          "Instagram akkauntingiz muvaffaqiyatli ulandi! 🎉",
          "Ваш Instagram аккаунт успешно подключён! 🎉",
          "Your Instagram account is now connected! 🎉"
        )
      );
    } else if (err === "meta_not_configured") {
      toast.info(
        L(
          "Real OAuth uchun avval Meta App kalitlarini kiriting yoki Demo rejimda sinab ko'ring.",
          "Для реального OAuth сначала настройте ключи Meta App или используйте демо-режим.",
          "Configure Meta App keys for live OAuth first, or try Demo Mode right away."
        )
      );
      setActiveTab("setup");
    } else if (err) {
      toast.error(`Instagram OAuth: ${err}`);
    }
  }, [searchParams, L]);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(L("Nusxalandi!", "Скопировано!", "Copied!"));
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {}
  };

  const handleConnectDemo = async () => {
    try {
      setConnectingDemo(true);
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connectDemo",
          igUsername: demoHandle || profileUsername,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setConnection(data.connection);
      if (data.rules) setRules(data.rules);
      toast.success(
        L(
          "Demo Instagram ulandi! Endi avtomatizatsiyalarni jonli sinab ko'rishingiz mumkin.",
          "Демо-Instagram подключён! Теперь вы можете тестировать автоматизации.",
          "Demo Instagram connected! You can now build and test automations live."
        )
      );
    } catch (err: any) {
      toast.error(err?.message || "Error");
    } finally {
      setConnectingDemo(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (!res.ok) throw new Error("Disconnect failed");
      setConnection(null);
      toast.info(L("Instagram uzildi", "Instagram отключён", "Instagram disconnected"));
    } catch {
      toast.error("Error");
    }
  };

  const openNewRuleModal = () => {
    const bioUrl = `https://biospace.site/${profileUsername}`;
    const fresh = EMPTY_DRAFT(bioUrl);
    setEditingRuleId(null);
    setDraft(fresh);
    setKeywordsText(fresh.keywords.join(", "));
    setPublicRepliesText(fresh.publicReplies.join("\n"));
    setEditorOpen(true);
  };

  const openEditRuleModal = (rule: InstagramAutomationRule) => {
    setEditingRuleId(rule.id);
    setDraft({
      name: rule.name,
      isEnabled: rule.isEnabled,
      triggerType: rule.triggerType,
      matchMode: rule.matchMode,
      keywords: rule.keywords,
      targetMediaId: rule.targetMediaId || "ALL",
      publicReplyEnabled: rule.publicReplyEnabled,
      publicReplies: rule.publicReplies,
      requireFollowGate: rule.requireFollowGate,
      followGateMessage: rule.followGateMessage,
      followGateButtonLabel: rule.followGateButtonLabel,
      followNotYetMessage: rule.followNotYetMessage,
      dmMessage: rule.dmMessage,
      dmButtonLabel: rule.dmButtonLabel,
      dmButtonUrl: rule.dmButtonUrl,
      secondButtonLabel: rule.secondButtonLabel || "",
      secondButtonUrl: rule.secondButtonUrl || "",
    });
    setKeywordsText(rule.keywords.join(", "));
    setPublicRepliesText(rule.publicReplies.join("\n"));
    setEditorOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      toast.error(L("Qoida nomini kiriting", "Введите название правила", "Enter a rule name"));
      return;
    }
    if (!draft.dmMessage.trim()) {
      toast.error(L("DM xabar matnini kiriting", "Введите текст DM сообщения", "Enter a DM message"));
      return;
    }

    const parsedKeywords = keywordsText
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedReplies = publicRepliesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      setSavingRule(true);
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveRule",
          rule: {
            ...draft,
            id: editingRuleId || undefined,
            keywords: parsedKeywords,
            publicReplies: parsedReplies,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setRules(data.rules || []);
      setEditorOpen(false);
      toast.success(L("Avtomatizatsiya saqlandi!", "Автоматизация сохранена!", "Automation saved!"));
    } catch (err: any) {
      toast.error(err?.message || "Save error");
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (ruleId: string, isEnabled: boolean) => {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, isEnabled } : r)));
    try {
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleRule", ruleId, isEnabled }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      void loadWorkspace();
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deleteRule", ruleId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("Failed");
      setRules(data.rules || []);
      toast.info(L("Qoida o'chirildi", "Правило удалено", "Rule deleted"));
    } catch {
      toast.error("Error");
    }
  };

  const handleInstallTemplate = async (templateKey: string) => {
    try {
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "installTemplate", templateKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setRules(data.rules || []);
      toast.success(
        L("Shablon qo'shildi!", "Шаблон добавлен!", "Template added!")
      );
    } catch (err: any) {
      toast.error(err?.message || "Error");
    }
  };

  const runSimulation = async (options?: {
    confirmFollowRuleId?: string;
    overrideFollower?: boolean;
  }) => {
    const textToSend = options?.confirmFollowRuleId
      ? L("Obuna bo'ldim ✅", "Я подписался ✅", "I followed ✅")
      : simText.trim();
    if (!textToSend) return;

    const effectiveFollower =
      options?.overrideFollower !== undefined ? options.overrideFollower : simIsFollower;

    try {
      setSimRunning(true);
      const res = await fetch("/api/instagram/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          triggerType: simTrigger,
          senderUsername: simUsername.trim() || "aziz_creator",
          text: textToSend,
          isFollower: effectiveFollower,
          confirmFollowRuleId: options?.confirmFollowRuleId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simulation error");

      const out: AutomationExecutionOutput = data.result;
      if (data.rules) setRules(data.rules);
      if (data.logs) setLogs(data.logs);

      if (!out.matched) {
        toast.info(
          L(
            "Bu matnga mos faol qoida topilmadi. Kalit so'zni tekshiring (masalan: LINK).",
            "Подходящее активное правило не найдено. Проверьте ключевое слово (например: LINK).",
            "No active rule matched this text. Check your trigger keywords (e.g. LINK)."
          )
        );
        return;
      }

      if (!options?.confirmFollowRuleId && simTrigger === "COMMENT") {
        setSimPublicComment({
          sender: simUsername.replace(/^@/, ""),
          comment: textToSend,
          reply: out.publicReplyText || null,
        });
      }

      const nextBubbles: SimChatBubble[] = [];
      if (options?.confirmFollowRuleId) {
        nextBubbles.push({
          id: `u_${Date.now()}`,
          sender: "user",
          text: textToSend,
        });
      } else if (simTrigger !== "COMMENT") {
        nextBubbles.push({
          id: `u_${Date.now()}`,
          sender: "user",
          text: textToSend,
          badge:
            simTrigger === "STORY_REPLY"
              ? L("Story javobi", "Ответ на сторис", "Story reply")
              : "DM",
        });
      }

      if (out.dmText) {
        nextBubbles.push({
          id: `b_${Date.now() + 1}`,
          sender: "bot",
          text: out.dmText,
          buttonLabel: out.dmButtonLabel,
          buttonUrl: out.dmButtonUrl,
          secondButtonLabel: out.secondButtonLabel,
          secondButtonUrl: out.secondButtonUrl,
          quickReplyLabel: out.quickReplyLabel,
          quickReplyRuleId: out.quickReplyLabel ? out.ruleId : null,
          badge:
            out.followGateStatus === "ASKED"
              ? L("Obuna tekshiruvi", "Проверка подписки", "Follow Gate")
              : out.followGateStatus === "VERIFIED"
              ? L("Obuna tasdiqlandi ✓", "Подписка подтверждена ✓", "Follow Verified ✓")
              : out.ruleName,
        });
      }

      setSimMessages((prev) =>
        options?.confirmFollowRuleId ? [...prev, ...nextBubbles] : nextBubbles
      );
    } catch (err: any) {
      toast.error(err?.message || "Simulation failed");
    } finally {
      setSimRunning(false);
    }
  };

  const handleSaveMetaConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingMeta(true);
      const res = await fetch("/api/instagram/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveMetaConfig",
          appId: metaAppIdInput,
          appSecret: metaAppSecretInput,
          verifyToken: metaVerifyInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setMetaConfigured(Boolean(data.metaConfigured));
      if (data.verifyToken) setVerifyToken(data.verifyToken);
      setMetaAppSecretInput("");
      toast.success(
        L(
          "Meta App kalitlari xavfsiz (shifrlangan holda) saqlandi!",
          "Ключи Meta App безопасно сохранены!",
          "Meta App credentials saved securely!"
        )
      );
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSavingMeta(false);
    }
  };

  const totalTriggered = rules.reduce((acc, r) => acc + (r.stats?.triggered || 0), 0);
  const totalDmSent = rules.reduce((acc, r) => acc + (r.stats?.dmSent || 0), 0);
  const totalFollowPassed = rules.reduce(
    (acc, r) => acc + (r.stats?.followGatePassed || 0),
    0
  );
  const activeRulesCount = rules.filter((r) => r.isEnabled).length;

  const triggerLabel = (type: InstagramTriggerType) => {
    if (type === "COMMENT")
      return L("Reels / Post Komment", "Комментарий к Reels / Посту", "Reel / Post Comment");
    if (type === "STORY_REPLY")
      return L("Story javobi", "Ответ на Story", "Story Reply");
    return L("Direct kalit so'z", "Ключевое слово в DM", "DM Keyword");
  };

  return (
    <div className="min-h-screen w-full pb-20">
      <DashboardHeader
        title={L(
          "Instagram AutoDM (ChatPlace)",
          "Instagram Авто-DM (ChatPlace)",
          "Instagram AutoDM (ChatPlace)"
        )}
        description={L(
          "Reels/Post kommentariyalariga avto-javob, Obuna tekshiruvi (Follow Gate) va Direct'ga avtomatik BioSpace havola yuborish.",
          "Автоответы на комментарии Reels/постов, проверка подписки и автоматическая отправка ссылок в Direct.",
          "Auto-reply to Reels/Post comments, enforce Follower Verification Gate, and deliver BioSpace links straight to Instagram DM."
        )}
        action={
          <Button
            size="sm"
            onClick={openNewRuleModal}
            className="gap-1.5 rounded-full bg-[#254f1a] px-4 text-xs font-black text-[#d2e823] hover:bg-[#1e4015] dark:bg-[#d2e823] dark:text-[#1e2330]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{L("Yangi qoida", "Новое правило", "New Automation")}</span>
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-[#254f1a] dark:text-[#d2e823]" />
          </div>
        ) : (
          <>
            {/* TOP CONNECTION BANNER */}
            <Card className="relative overflow-hidden border-black/[0.08] p-0 dark:border-white/10">
              <div className="flex flex-col justify-between gap-4 bg-gradient-to-r from-[#833ab4]/10 via-[#fd1d1d]/10 to-[#fcb045]/10 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white shadow-lg">
                    <Instagram className="h-7 w-7" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-black text-foreground sm:text-lg">
                        {connection?.connected
                          ? `@${connection.igUsername}`
                          : L(
                              "Instagram akkauntingizni ulang",
                              "Подключите ваш Instagram аккаунт",
                              "Connect your Instagram account"
                            )}
                      </h2>
                      {connection?.connected ? (
                        <Badge
                          variant={connection.mode === "live" ? "pro" : "secondary"}
                          className="gap-1 text-[10px]"
                        >
                          <Radio className="h-2.5 w-2.5" />
                          {connection.mode === "live"
                            ? L("Jonli (Meta API)", "Активно (Meta API)", "Live (Meta API)")
                            : L("Demo rejim", "Демо-режим", "Demo Mode")}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {L("Ulanmagan", "Не подключён", "Not connected")}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-text-secondary">
                      {connection?.connected
                        ? connection.mode === "live"
                          ? L(
                              "Rasmiy Meta Instagram Graph API ulangan — barcha izohlar va DM lar avtomatik qayta ishlanadi.",
                              "Подключён официальный Meta Graph API — комментарии и DM обрабатываются автоматически.",
                              "Connected via official Meta Instagram Graph API — comments and DMs are processed live."
                            )
                          : L(
                              "Demo rejim faol: barcha qoidalarni tuzib Jonli Simulyatorda tekshiring. Meta App tayyor bo'lganda 1 bosishda Live ulaysiz.",
                              "Демо-режим активен: создавайте правила и тестируйте в симуляторе. Когда Meta App будет готов — подключите Live в 1 клик.",
                              "Demo mode active: build rules and test in the Live Simulator. Upgrade to Live OAuth in 1 click once your Meta App is ready."
                            )
                        : L(
                            "Reels kommentariyalariga avto-javob berish va obunachilarni yig'ish uchun Instagram Business / Creator akkauntingizni ulang.",
                            "Подключите Instagram Business / Creator аккаунт для автоответов на Reels и проверки подписки.",
                            "Connect an Instagram Business or Creator account to automate Reels comments, Follow Gates, and Direct Messages."
                          )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(!connection?.connected || connection.mode === "demo") && (
                    <a
                      href="/api/instagram/connect"
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] px-5 text-xs font-black text-white shadow-md transition-transform hover:brightness-105 active:scale-[0.98]"
                    >
                      <Instagram className="h-4 w-4" />
                      <span>
                        {metaConfigured
                          ? L("Instagram ulash (Live)", "Подключить Instagram", "Connect Instagram (Live)")
                          : L("Meta OAuth ulash", "Подключить Meta OAuth", "Connect Meta OAuth")}
                      </span>
                    </a>
                  )}

                  {!connection?.connected ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={connectingDemo}
                      onClick={handleConnectDemo}
                      className="h-10 gap-1.5 rounded-full px-4 text-xs font-extrabold"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{L("Demo rejimda sinash", "Попробовать Демо", "Try Demo Mode")}</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDisconnect}
                      className="h-10 gap-1.5 rounded-full border-rose-500/25 px-4 text-xs font-bold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      <span>{L("Uzish", "Отключить", "Disconnect")}</span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* 4 KPI CARDS */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {[
                {
                  label: L("Jami ishga tushgan", "Срабатываний", "Total Triggered"),
                  value: totalTriggered,
                  icon: Zap,
                  accent: "bg-[#254f1a] text-[#d2e823]",
                },
                {
                  label: L("Yuborilgan DM lar", "Отправлено DM", "DMs Delivered"),
                  value: totalDmSent,
                  icon: Send,
                  accent: "bg-[#502274] text-[#e9c0e9]",
                },
                {
                  label: L("Obuna tasdiqlandi", "Прошли подписку", "Follow Gate Passed"),
                  value: totalFollowPassed,
                  icon: UserCheck,
                  accent: "bg-emerald-600 text-white",
                },
                {
                  label: L("Faol qoidalar", "Активных правил", "Active Automations"),
                  value: `${activeRulesCount} / ${rules.length}`,
                  icon: Sparkles,
                  accent: "bg-[#1e2330] text-[#d2e823]",
                },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <Card key={kpi.label} className="flex items-center gap-3.5 p-4">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-xs",
                        kpi.accent
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-heading text-xl font-black text-foreground tabular-nums">
                        {kpi.value}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-text-secondary">
                        {kpi.label}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* 4-TAB NAVIGATION */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-surface/60 p-1.5 sm:grid-cols-4 sm:rounded-full">
              {(
                [
                  {
                    id: "rules",
                    label: L("Avtomatizatsiyalar", "Автоматизации", "Automations"),
                    icon: Zap,
                  },
                  {
                    id: "simulator",
                    label: L("Jonli Simulyator", "Симулятор", "Live Simulator"),
                    icon: Play,
                  },
                  {
                    id: "logs",
                    label: `${L("Tarix", "Логи", "Logs")} (${logs.length})`,
                    icon: History,
                  },
                  {
                    id: "setup",
                    label: L("Meta App sozlash", "Настройка Meta", "Meta App Setup"),
                    icon: Settings2,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition-all sm:rounded-full",
                      active
                        ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                        : "text-text-secondary hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ================================================================= */}
            {/* TAB 1: AUTOMATIONS LIST + 1-CLICK CHATPLACE TEMPLATES             */}
            {/* ================================================================= */}
            {activeTab === "rules" && (
              <div className="space-y-6">
                {/* ChatPlace Quick Templates */}
                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-heading text-sm font-black text-foreground">
                      <Sparkles className="h-4 w-4 text-[#254f1a] dark:text-[#d2e823]" />
                      <span>
                        {L(
                          "Tayyor ChatPlace shablonlari (1 bosishda ulash)",
                          "Готовые шаблоны ChatPlace (в 1 клик)",
                          "1-Click ChatPlace Templates"
                        )}
                      </span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {templates.map((tpl) => (
                      <button
                        key={tpl.templateKey}
                        type="button"
                        onClick={() => void handleInstallTemplate(tpl.templateKey)}
                        className="group flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#f3f3f1]/65 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#254f1a]/40 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xl">{tpl.emoji}</span>
                            <span className="rounded-full bg-[#254f1a]/10 px-2 py-0.5 text-[10px] font-black text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
                              + {L("Qo'shish", "Добавить", "Add")}
                            </span>
                          </div>
                          <p className="mt-2.5 text-xs font-extrabold leading-snug text-foreground">
                            {tpl.name}
                          </p>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {tpl.keywords.slice(0, 3).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-secondary dark:bg-white/10"
                            >
                              {kw}
                            </span>
                          ))}
                          {tpl.requireFollowGate && (
                            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              Follow Gate
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>

                {/* Active Automations List */}
                {rules.length === 0 ? (
                  <Card className="p-10 text-center">
                    <p className="font-heading text-base font-black text-foreground">
                      {L("Hali avtomatizatsiya yo'q", "Пока нет автоматизаций", "No automations yet")}
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      {L(
                        "Yuqoridagi tayyor shablonlardan birini tanlang yoki yangi qoida yarating.",
                        "Выберите шаблон выше или создайте своё первое правило.",
                        "Pick a template above or create your first automation rule."
                      )}
                    </p>
                    <Button onClick={openNewRuleModal} className="mt-4 gap-1.5 rounded-full">
                      <Plus className="h-4 w-4" />
                      <span>{L("Yangi qoida yaratish", "Создать правило", "Create Automation")}</span>
                    </Button>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {rules.map((rule) => (
                      <Card
                        key={rule.id}
                        className={cn(
                          "flex flex-col justify-between gap-4 p-5 transition-all",
                          !rule.isEnabled && "opacity-65"
                        )}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="secondary" className="text-[10px]">
                                  {triggerLabel(rule.triggerType)}
                                </Badge>
                                {rule.requireFollowGate && (
                                  <Badge
                                    variant="outline"
                                    className="border-emerald-500/35 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                                  >
                                    <ShieldCheck className="mr-1 h-3 w-3" />
                                    {L("Obuna tekshiruvi", "Проверка подписки", "Follow Gate")}
                                  </Badge>
                                )}
                              </div>
                              <h3 className="mt-2 truncate font-heading text-base font-black text-foreground">
                                {rule.name}
                              </h3>
                            </div>

                            <Switch
                              checked={rule.isEnabled}
                              onCheckedChange={(v) => void handleToggleRule(rule.id, v)}
                              aria-label="Toggle automation"
                            />
                          </div>

                          {/* Keywords */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-text-secondary">
                              {L("Kalit so'zlar:", "Триггер:", "Keywords:")}
                            </span>
                            {rule.matchMode === "ANY" ? (
                              <span className="rounded-full bg-[#502274]/10 px-2.5 py-0.5 text-[11px] font-extrabold text-[#502274] dark:bg-[#e9c0e9]/15 dark:text-[#e9c0e9]">
                                {L("Istalgan izoh (*)", "Любой комментарий (*)", "Any message (*)")}
                              </span>
                            ) : (
                              rule.keywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="rounded-full bg-[#eff0ec] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#1e2330] dark:bg-white/10 dark:text-white"
                                >
                                  {kw}
                                </span>
                              ))
                            )}
                          </div>

                          {/* DM Preview snippet */}
                          <div className="rounded-2xl border border-black/[0.06] bg-[#f3f3f1]/65 p-3 text-xs dark:border-white/[0.08] dark:bg-white/[0.03]">
                            <p className="line-clamp-2 font-medium text-foreground">
                              {rule.dmMessage}
                            </p>
                            {rule.dmButtonLabel && (
                              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-black px-3 py-1 text-[10.5px] font-bold text-white dark:bg-white dark:text-black">
                                <span>{rule.dmButtonLabel}</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Stats + Actions Footer */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                          <div className="flex items-center gap-3 text-[11px] font-bold text-text-secondary">
                            <span>
                              ⚡ {rule.stats?.triggered || 0}
                            </span>
                            <span>
                              ✉️ {rule.stats?.dmSent || 0}
                            </span>
                            {rule.requireFollowGate && (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                ✓ {rule.stats?.followGatePassed || 0}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSimTrigger(rule.triggerType);
                                setSimText(rule.keywords[0] || "LINK");
                                setSimMessages([]);
                                setSimPublicComment(null);
                                setActiveTab("simulator");
                              }}
                              className="h-8 gap-1 rounded-full px-3 text-[11px] font-bold"
                            >
                              <Play className="h-3 w-3" />
                              <span>{L("Sinash", "Тест", "Test")}</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => openEditRuleModal(rule)}
                              className="h-8 w-8 rounded-full p-0"
                              title={L("Tahrirlash", "Редактировать", "Edit")}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleDeleteRule(rule.id)}
                              className="h-8 w-8 rounded-full p-0 text-rose-500 hover:bg-rose-500/10"
                              title={L("O'chirish", "Удалить", "Delete")}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 2: LIVE INSTAGRAM REELS + DM SIMULATOR                        */}
            {/* ================================================================= */}
            {activeTab === "simulator" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Simulator Controls */}
                <Card className="space-y-4 p-5 lg:col-span-6">
                  <div>
                    <h3 className="font-heading text-base font-black text-foreground">
                      {L(
                        "Jonli Instagram AutoDM Simulyatori",
                        "Живой симулятор Instagram Авто-DM",
                        "Live Instagram AutoDM Simulator"
                      )}
                    </h3>
                    <p className="mt-1 text-xs text-text-secondary">
                      {L(
                        "Meta App tasdiqlanishini kutmasdan, barcha qoidalaringiz va Obuna tekshiruvini real Instagram oynasida tekshiring.",
                        "Проверьте все правила и проверку подписки в реалистичном окне Instagram ещё до запуска Meta App.",
                        "Test all your rules and Follower Verification Gates in a live Instagram preview before going live with Meta."
                      )}
                    </p>
                  </div>

                  {/* Trigger Type Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
                      {L("Hodisa turi", "Тип события", "Trigger Event")}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[#eff0ec] p-1 dark:bg-white/10">
                      {(["COMMENT", "DM_KEYWORD", "STORY_REPLY"] as const).map((tr) => (
                        <button
                          key={tr}
                          type="button"
                          onClick={() => setSimTrigger(tr)}
                          className={cn(
                            "rounded-full px-2 py-1.5 text-[11px] font-extrabold transition-colors",
                            simTrigger === tr
                              ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                              : "text-text-secondary"
                          )}
                        >
                          {tr === "COMMENT"
                            ? "Reels/Post"
                            : tr === "STORY_REPLY"
                            ? "Story"
                            : "Direct"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
                        {L("Foydalanuvchi (@username)", "Пользователь (@username)", "Sender (@username)")}
                      </label>
                      <Input
                        value={simUsername}
                        onChange={(e) => setSimUsername(e.target.value)}
                        placeholder="aziz_creator"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
                        {L("Yozgan matni / izohi", "Комментарий / сообщение", "Incoming text")}
                      </label>
                      <Input
                        value={simText}
                        onChange={(e) => setSimText(e.target.value)}
                        placeholder="LINK"
                      />
                    </div>
                  </div>

                  {/* Quick Keyword Chips from active rules */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-text-secondary">
                      {L("Tez yozish:", "Быстрый ввод:", "Quick fill:")}
                    </span>
                    {Array.from(
                      new Set(
                        rules
                          .flatMap((r) => r.keywords)
                          .concat(["LINK", "DARS", "NARX", "+"])
                      )
                    )
                      .slice(0, 8)
                      .map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setSimText(kw)}
                          className="rounded-full bg-[#eff0ec] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1e2330] hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white"
                        >
                          {kw}
                        </button>
                      ))}
                  </div>

                  {/* Is Follower Toggle */}
                  <div className="flex items-center justify-between rounded-2xl border border-border/80 bg-surface/50 p-3.5">
                    <div>
                      <p className="text-xs font-extrabold text-foreground">
                        {L(
                          "Foydalanuvchi obuna bo'lganmi?",
                          "Пользователь подписан на вас?",
                          "Is this user already following you?"
                        )}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        {simIsFollower
                          ? L(
                              "Ha — to'g'ridan-to'g'ri havola yuboriladi",
                              "Да — ссылка отправится сразу",
                              "Yes — delivers the link immediately"
                            )
                          : L(
                              "Yo'q — avval Obuna tekshiruvi (Follow Gate) chiqadi",
                              "Нет — сначала сработает проверка подписки",
                              "No — triggers the Follow Gate first"
                            )}
                      </p>
                    </div>
                    <Switch
                      checked={simIsFollower}
                      onCheckedChange={setSimIsFollower}
                      aria-label="Toggle follower simulation"
                    />
                  </div>

                  <Button
                    type="button"
                    isLoading={simRunning}
                    onClick={() => void runSimulation()}
                    className="h-11 w-full gap-2 rounded-full bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] text-xs font-black text-white shadow-md hover:brightness-105"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {L("Simulyatsiyani ishga tushirish", "Запустить симуляцию", "Run Simulation")}
                    </span>
                  </Button>
                </Card>

                {/* Realistic Instagram iPhone Preview */}
                <div className="flex justify-center lg:col-span-6">
                  <div className="w-full max-w-[380px] overflow-hidden rounded-[2.5rem] border-[6px] border-zinc-900 bg-[#0b0b0e] text-white shadow-2xl">
                    {/* Phone Header */}
                    <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-xs font-black">
                          IG
                        </span>
                        <div>
                          <p className="text-xs font-extrabold">
                            @{connection?.igUsername || profileUsername}
                          </p>
                          <p className="text-[10px] text-white/55">
                            Instagram Direct · AutoDM
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        Active
                      </span>
                    </div>

                    {/* Optional Public Reel Comment Thread */}
                    {simPublicComment && (
                      <div className="border-b border-white/10 bg-white/[0.04] p-4">
                        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-white/45">
                          {L("Reels izohlari (Ommaviy)", "Комментарии Reels", "Public Reel Comments")}
                        </p>
                        <div className="space-y-2 text-xs">
                          <div className="flex items-start gap-2">
                            <span className="font-bold text-white/90">
                              @{simPublicComment.sender}
                            </span>
                            <span className="text-white/80">{simPublicComment.comment}</span>
                          </div>
                          {simPublicComment.reply && (
                            <div className="ml-4 flex items-start gap-2 rounded-xl bg-white/[0.07] px-3 py-2">
                              <span className="font-bold text-[#d2e823]">
                                @{connection?.igUsername || profileUsername}
                              </span>
                              <span className="text-white/90">{simPublicComment.reply}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Direct Message Chat Stream */}
                    <div className="min-h-[300px] space-y-3 p-4">
                      {simMessages.length === 0 ? (
                        <div className="flex h-[260px] flex-col items-center justify-center text-center text-white/45">
                          <MessageCircle className="mb-2 h-8 w-8 opacity-50" />
                          <p className="text-xs font-semibold">
                            {L(
                              "Chapdan izoh yozib 'Simulyatsiyani ishga tushirish' ni bosing",
                              "Введите текст слева и нажмите «Запустить симуляцию»",
                              "Enter a comment on the left and click Run Simulation"
                            )}
                          </p>
                        </div>
                      ) : (
                        simMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={cn(
                              "flex flex-col",
                              msg.sender === "user" ? "items-end" : "items-start"
                            )}
                          >
                            {msg.badge && (
                              <span className="mb-1 text-[9.5px] font-bold uppercase tracking-wider text-white/45">
                                {msg.badge}
                              </span>
                            )}
                            <div
                              className={cn(
                                "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                                msg.sender === "user"
                                  ? "bg-[#3797f0] text-white"
                                  : "bg-[#26262b] text-white"
                              )}
                            >
                              <p className="whitespace-pre-line">{msg.text}</p>

                              {msg.buttonLabel && msg.buttonUrl && (
                                <a
                                  href={msg.buttonUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11.5px] font-extrabold text-zinc-950 transition-transform hover:scale-[1.01]"
                                >
                                  <span>{msg.buttonLabel}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}

                              {msg.secondButtonLabel && msg.secondButtonUrl && (
                                <a
                                  href={msg.secondButtonUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-[11.5px] font-bold text-white hover:bg-white/25"
                                >
                                  <span>{msg.secondButtonLabel}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>

                            {/* Interactive Follow Gate Quick Reply Button! */}
                            {msg.quickReplyLabel && msg.quickReplyRuleId && (
                              <button
                                type="button"
                                disabled={simRunning}
                                onClick={() => {
                                  setSimIsFollower(true);
                                  void runSimulation({
                                    confirmFollowRuleId: msg.quickReplyRuleId!,
                                    overrideFollower: true,
                                  });
                                }}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#d2e823]/60 bg-[#d2e823]/15 px-4 py-1.5 text-xs font-extrabold text-[#d2e823] transition-all hover:bg-[#d2e823] hover:text-[#1e2330]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{msg.quickReplyLabel}</span>
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 3: EXECUTION LOGS                                             */}
            {/* ================================================================= */}
            {activeTab === "logs" && (
              <Card className="overflow-hidden p-0">
                <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
                  <h3 className="font-heading text-sm font-black text-foreground">
                    {L("So'nggi ishga tushishlar", "Последние события", "Recent Automation Events")}
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void loadWorkspace()}
                      className="h-8 gap-1 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{L("Yangilash", "Обновить", "Refresh")}</span>
                    </Button>
                    {logs.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await fetch("/api/instagram/workspace", {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "clearLogs" }),
                          });
                          setLogs([]);
                        }}
                        className="h-8 text-xs text-rose-500 hover:bg-rose-500/10"
                      >
                        {L("Tozalash", "Очистить", "Clear")}
                      </Button>
                    )}
                  </div>
                </div>

                {logs.length === 0 ? (
                  <div className="p-10 text-center text-xs text-text-secondary">
                    {L(
                      "Hali loglar yo'q. Simulyatorda tekshirib ko'ring yoki Instagram'ni ulang.",
                      "Логов пока нет. Запустите тест в симуляторе или подключите Instagram.",
                      "No logs yet. Run a test in the Live Simulator or connect Instagram."
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {logs.map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-extrabold text-foreground">
                              @{log.senderUsername}
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                              {log.ruleName}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                log.mode === "live"
                                  ? "border-emerald-500/40 text-emerald-600"
                                  : "text-text-secondary"
                              )}
                            >
                              {log.mode === "live" ? "LIVE" : "TEST"}
                            </Badge>
                          </div>
                          <p className="mt-1 truncate text-[11.5px] text-text-secondary">
                            &ldquo;{log.incomingText}&rdquo;
                            {log.matchedKeyword ? ` → [${log.matchedKeyword}]` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-extrabold",
                              log.dmSent
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-600"
                            )}
                          >
                            {log.followGateStatus === "ASKED"
                              ? L("Obuna so'raldi", "Запрос подписки", "Follow Asked")
                              : log.dmSent
                              ? L("DM yuborildi ✓", "DM отправлен ✓", "DM Sent ✓")
                              : L("Xatolik", "Ошибка", "Failed")}
                          </span>
                          <span className="text-[10.5px] text-text-secondary">
                            {new Date(log.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {/* ================================================================= */}
            {/* TAB 4: META DEVELOPER APP & WEBHOOK SETUP GUIDE + ADMIN CONFIG    */}
            {/* ================================================================= */}
            {activeTab === "setup" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="space-y-5 p-6 lg:col-span-7">
                  <div>
                    <Badge variant="pro" className="mb-2 text-[10px]">
                      META INSTAGRAM GRAPH API
                    </Badge>
                    <h3 className="font-heading text-lg font-black text-foreground">
                      {L(
                        "Real Instagram ulash yo'riqnomasi",
                        "Инструкция подключения Meta App",
                        "Connect Real Meta Developer App"
                      )}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {L(
                        "developers.facebook.com da App yaratgach, quyidagi tayyor manzillarni Meta paneliga kiriting:",
                        "После создания приложения в developers.facebook.com вставьте эти адреса в настройки Instagram API:",
                        "Create a Meta Developer App with Instagram API with Instagram Login, then paste these URLs:"
                      )}
                    </p>
                  </div>

                  {/* Copyable Webhook / OAuth Endpoints */}
                  <div className="space-y-3">
                    {[
                      {
                        key: "webhook",
                        label: "Webhook Callback URL",
                        value: webhookUrl,
                      },
                      {
                        key: "verify",
                        label: "Webhook Verify Token",
                        value: verifyToken,
                      },
                      {
                        key: "redirect",
                        label: "OAuth Redirect URI",
                        value: callbackUrl,
                      },
                    ].map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-surface/50 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-text-secondary">
                            {row.label}
                          </p>
                          <p className="truncate font-mono text-xs font-bold text-foreground">
                            {row.value}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void copyValue(row.key, row.value)}
                          className="h-8 shrink-0 gap-1 rounded-full px-3 text-[11px]"
                        >
                          {copiedKey === row.key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{L("Nusxa", "Копия", "Copy")}</span>
                        </Button>
                      </div>
                    ))}
                  </div>

                  <ol className="space-y-2.5 text-xs leading-relaxed text-text-secondary list-decimal pl-4">
                    <li>
                      <strong className="text-foreground">developers.facebook.com</strong> →{" "}
                      {L(
                        "Create App → 'Other' → 'Business' tanlang va 'Instagram' mahsulotini qo'shing.",
                        "Create App → 'Other' → 'Business' и добавьте продукт 'Instagram'.",
                        "Create App → 'Other' → 'Business' and add the 'Instagram' product."
                      )}
                    </li>
                    <li>
                      {L(
                        "Instagram API with Instagram Login bo'limida OAuth Redirect URI ni joylashtiring.",
                        "В разделе Instagram API with Instagram Login добавьте OAuth Redirect URI.",
                        "Paste the OAuth Redirect URI under Instagram API with Instagram Login."
                      )}
                    </li>
                    <li>
                      {L(
                        "Webhooks bo'limida Callback URL va Verify Token ni kiriting hamda 'comments' va 'messages' hodisalariga obuna bo'ling.",
                        "В разделе Webhooks введите Callback URL и Verify Token, затем подпишитесь на 'comments' и 'messages'.",
                        "In Webhooks, configure Callback URL + Verify Token and subscribe to 'comments' and 'messages'."
                      )}
                    </li>
                    <li>
                      {L(
                        "Instagram App ID va App Secret ni o'ng tarafdagi forma (yoki .env fayl) orqali kiriting.",
                        "Введите Instagram App ID и App Secret в форму справа (или в .env).",
                        "Paste your Instagram App ID and App Secret in the Admin form on the right (or in .env)."
                      )}
                    </li>
                  </ol>
                </Card>

                {/* Admin Credentials Form */}
                <Card className="space-y-4 p-6 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#254f1a] dark:text-[#d2e823]" />
                      <h3 className="font-heading text-base font-black text-foreground">
                        {L("Meta App Kalitlari", "Ключи Meta App", "Meta App Credentials")}
                      </h3>
                    </div>
                    <Badge variant={metaConfigured ? "pro" : "secondary"} className="text-[10px]">
                      {metaConfigured
                        ? L("Sozlangan ✓", "Настроено ✓", "Configured ✓")
                        : L("Kiritilmagan", "Не настроено", "Not Set")}
                    </Badge>
                  </div>

                  {isAdmin ? (
                    <form onSubmit={handleSaveMetaConfig} className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-text-secondary">
                          META_APP_ID / Instagram App ID
                        </label>
                        <Input
                          value={metaAppIdInput}
                          onChange={(e) => setMetaAppIdInput(e.target.value)}
                          placeholder="123456789012345"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-text-secondary">
                          META_APP_SECRET / Instagram App Secret
                        </label>
                        <Input
                          type="password"
                          value={metaAppSecretInput}
                          onChange={(e) => setMetaAppSecretInput(e.target.value)}
                          placeholder={
                            metaConfigured
                              ? "•••••••••••••••• (saqlangan)"
                              : "App Secret kiriting"
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-text-secondary">
                          META_WEBHOOK_VERIFY_TOKEN
                        </label>
                        <Input
                          value={metaVerifyInput}
                          onChange={(e) => setMetaVerifyInput(e.target.value)}
                          placeholder="biospace_ig_verify_2026"
                        />
                      </div>
                      <Button
                        type="submit"
                        isLoading={savingMeta}
                        className="w-full rounded-full bg-[#254f1a] text-xs font-black text-[#d2e823] hover:bg-[#1e4015] dark:bg-[#d2e823] dark:text-[#1e2330]"
                      >
                        {L("Kalitlarni xavfsiz saqlash", "Сохранить ключи", "Save Credentials Securely")}
                      </Button>
                    </form>
                  ) : (
                    <p className="text-xs leading-relaxed text-text-secondary">
                      {L(
                        "Meta App kalitlari platforma administratori tomonidan sozlanadi. Sozlangach 'Instagram ulash' tugmasi barcha foydalanuvchilar uchun ishlaydi.",
                        "Ключи Meta App настраиваются администратором платформы. После настройки кнопка подключения заработает для всех.",
                        "Meta App credentials are configured by the platform administrator. Once configured, live Instagram connect works for all creators."
                      )}
                    </p>
                  )}
                </Card>
              </div>
            )}
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* AUTOMATION RULE BUILDER MODAL                                         */}
      {/* ===================================================================== */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 backdrop-blur-xs sm:items-center sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-border bg-background shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
              <h3 className="font-heading text-base font-black text-foreground">
                {editingRuleId
                  ? L("Avtomatizatsiyani tahrirlash", "Редактировать правило", "Edit Automation")
                  : L("Yangi Instagram Avtomatizatsiya", "Новая автоматизация", "New Instagram Automation")}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveRule}
              className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-foreground">
                    {L("Qoida nomi", "Название правила", "Rule Name")}
                  </label>
                  <Input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Reels → BioSpace Link"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-foreground">
                    {L("Trigger turi", "Триггер", "Trigger Type")}
                  </label>
                  <select
                    value={draft.triggerType}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        triggerType: e.target.value as InstagramTriggerType,
                      })
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground"
                  >
                    <option value="COMMENT">
                      {L("Reels / Post Kommentariya", "Комментарий Reels / Пост", "Reel / Post Comment")}
                    </option>
                    <option value="DM_KEYWORD">
                      {L("Direct (DM) kalit so'z", "Ключевое слово в DM", "DM Keyword")}
                    </option>
                    <option value="STORY_REPLY">
                      {L("Story javobi", "Ответ на Story", "Story Reply")}
                    </option>
                  </select>
                </div>
              </div>

              {/* Match Mode + Keywords */}
              <div className="space-y-2 rounded-2xl border border-border/80 bg-surface/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-foreground">
                    {L("Kalit so'zlar (vergul bilan ajrating)", "Ключевые слова (через запятую)", "Trigger Keywords (comma-separated)")}
                  </label>
                  <div className="inline-flex rounded-full bg-background p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, matchMode: "KEYWORDS" })}
                      className={cn(
                        "rounded-full px-3 py-1",
                        draft.matchMode === "KEYWORDS"
                          ? "bg-[#254f1a] text-[#d2e823]"
                          : "text-text-secondary"
                      )}
                    >
                      {L("Kalit so'z", "Слова", "Keywords")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, matchMode: "ANY" })}
                      className={cn(
                        "rounded-full px-3 py-1",
                        draft.matchMode === "ANY"
                          ? "bg-[#254f1a] text-[#d2e823]"
                          : "text-text-secondary"
                      )}
                    >
                      {L("Har qanday matn", "Любой текст", "Any text")}
                    </button>
                  </div>
                </div>
                {draft.matchMode === "KEYWORDS" && (
                  <Input
                    value={keywordsText}
                    onChange={(e) => setKeywordsText(e.target.value)}
                    placeholder="LINK, DARS, HAVOLA, +"
                  />
                )}
              </div>

              {/* Public Comment Replies */}
              {draft.triggerType === "COMMENT" && (
                <div className="space-y-2.5 rounded-2xl border border-border/80 bg-surface/40 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-foreground">
                        {L(
                          "Izoh ostiga avtomatik javob yozish",
                          "Публичный ответ на комментарий",
                          "Auto-reply to public comment"
                        )}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        {L(
                          "Har bir qator — tasodifiy tanlanadigan javob varianti",
                          "Каждая строка — случайный вариант ответа",
                          "One reply per line — randomly rotated to stay natural"
                        )}
                      </p>
                    </div>
                    <Switch
                      checked={draft.publicReplyEnabled}
                      onCheckedChange={(v) => setDraft({ ...draft, publicReplyEnabled: v })}
                    />
                  </div>
                  {draft.publicReplyEnabled && (
                    <Textarea
                      rows={3}
                      value={publicRepliesText}
                      onChange={(e) => setPublicRepliesText(e.target.value)}
                      placeholder={"Directingizga yubordim! 🔥\nSalom! Havola Directda 👇"}
                    />
                  )}
                </div>
              )}

              {/* ChatPlace Follow Gate */}
              <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span>
                        {L(
                          "Obuna tekshiruvi (ChatPlace Follow Gate)",
                          "Проверка подписки (Follow Gate)",
                          "Follower Verification Gate (ChatPlace Style)"
                        )}
                      </span>
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {L(
                        "Havolani berishdan oldin sahifangizga obuna bo'lishni so'raydi",
                        "Просит подписаться перед отправкой ссылки",
                        "Asks users to follow your account before receiving the link"
                      )}
                    </p>
                  </div>
                  <Switch
                    checked={draft.requireFollowGate}
                    onCheckedChange={(v) => setDraft({ ...draft, requireFollowGate: v })}
                  />
                </div>

                {draft.requireFollowGate && (
                  <div className="space-y-2.5 pt-1">
                    <Textarea
                      rows={2}
                      value={draft.followGateMessage}
                      onChange={(e) =>
                        setDraft({ ...draft, followGateMessage: e.target.value })
                      }
                      placeholder="Salom {{username}}! Avval obuna bo'ling..."
                    />
                    <Input
                      value={draft.followGateButtonLabel}
                      onChange={(e) =>
                        setDraft({ ...draft, followGateButtonLabel: e.target.value })
                      }
                      placeholder="Obuna bo'ldim ✅"
                    />
                  </div>
                )}
              </div>

              {/* Final DM Delivery */}
              <div className="space-y-3 rounded-2xl border border-border/80 bg-surface/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-foreground">
                    {L("Asosiy Direct (DM) xabari", "Основное DM сообщение", "Direct Message Content")}
                  </label>
                  <div className="flex gap-1.5">
                    {["{{username}}", "{{bio_link}}"].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, dmMessage: `${draft.dmMessage} ${token}` })
                        }
                        className="rounded-full bg-background px-2 py-0.5 font-mono text-[10px] font-bold text-foreground shadow-2xs"
                      >
                        + {token}
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  required
                  rows={3}
                  value={draft.dmMessage}
                  onChange={(e) => setDraft({ ...draft, dmMessage: e.target.value })}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-text-secondary">
                      {L("Tugma matni", "Текст кнопки", "Button Label")}
                    </label>
                    <Input
                      value={draft.dmButtonLabel}
                      onChange={(e) =>
                        setDraft({ ...draft, dmButtonLabel: e.target.value })
                      }
                      placeholder="BioSpace sahifam 🔗"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-text-secondary">
                      {L("Tugma havolasi (URL)", "Ссылка кнопки (URL)", "Button URL")}
                    </label>
                    <Input
                      value={draft.dmButtonUrl}
                      onChange={(e) =>
                        setDraft({ ...draft, dmButtonUrl: e.target.value })
                      }
                      placeholder={`https://biospace.site/${profileUsername}`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditorOpen(false)}
                >
                  {L("Bekor qilish", "Отмена", "Cancel")}
                </Button>
                <Button
                  type="submit"
                  isLoading={savingRule}
                  className="rounded-full bg-[#254f1a] px-6 text-xs font-black text-[#d2e823] hover:bg-[#1e4015] dark:bg-[#d2e823] dark:text-[#1e2330]"
                >
                  {L("Saqlash", "Сохранить", "Save Automation")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InstagramAutoDMPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#254f1a]" />
        </div>
      }
    >
      <InstagramAutoDMContent />
    </Suspense>
  );
}
