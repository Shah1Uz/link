import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const IG_META_CONFIG_KEY = "ig_autodm_meta_config";
export const IG_WORKSPACE_PREFIX = "ig_autodm_profile:";
export const IG_ACCOUNT_INDEX_PREFIX = "ig_autodm_igid:";

export type InstagramTriggerType = "COMMENT" | "DM_KEYWORD" | "STORY_REPLY";
export type InstagramMatchMode = "KEYWORDS" | "ANY";

export interface InstagramMetaConfig {
  appId: string;
  appSecret: string;
  verifyToken: string;
  graphVersion: string;
}

export interface InstagramConnection {
  connected: boolean;
  mode: "live" | "demo";
  igAccountId: string;
  igUsername: string;
  igName: string;
  igAvatarUrl?: string | null;
  followersCount?: number;
  accessTokenEnc?: string | null;
  tokenExpiresAt?: string | null;
  connectedAt?: string | null;
}

export interface InstagramRuleStats {
  triggered: number;
  dmSent: number;
  followGateAsked: number;
  followGatePassed: number;
  lastTriggeredAt?: string | null;
}

export interface InstagramAutomationRule {
  id: string;
  name: string;
  isEnabled: boolean;
  triggerType: InstagramTriggerType;
  matchMode: InstagramMatchMode;
  keywords: string[];
  targetMediaId: string; // "ALL" or specific Reel/Post ID/URL
  publicReplyEnabled: boolean;
  publicReplies: string[];
  requireFollowGate: boolean;
  followGateMessage: string;
  followGateButtonLabel: string;
  followNotYetMessage: string;
  dmMessage: string;
  dmButtonLabel: string;
  dmButtonUrl: string;
  secondButtonLabel?: string;
  secondButtonUrl?: string;
  stats: InstagramRuleStats;
  createdAt: string;
  updatedAt: string;
}

export interface InstagramExecutionLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerType: InstagramTriggerType;
  senderUsername: string;
  incomingText: string;
  matchedKeyword: string | null;
  publicReplyText: string | null;
  followGateStatus: "SKIPPED" | "ASKED" | "VERIFIED" | "NOT_FOLLOWING";
  dmSent: boolean;
  mode: "live" | "simulation";
  error?: string | null;
  createdAt: string;
}

export interface InstagramWorkspaceData {
  connection: InstagramConnection | null;
  rules: InstagramAutomationRule[];
  logs: InstagramExecutionLog[];
}

export interface AutomationExecutionOutput {
  matched: boolean;
  ruleId?: string;
  ruleName?: string;
  matchedKeyword?: string | null;
  publicReplyText?: string | null;
  followGateStatus: "SKIPPED" | "ASKED" | "VERIFIED" | "NOT_FOLLOWING";
  dmText?: string | null;
  dmButtonLabel?: string | null;
  dmButtonUrl?: string | null;
  secondButtonLabel?: string | null;
  secondButtonUrl?: string | null;
  quickReplyLabel?: string | null;
  dmSent: boolean;
  apiError?: string | null;
}

function getEncryptionKey(): Buffer {
  const secret =
    process.env.INSTAGRAM_TOKEN_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.DATABASE_URL ||
    "biospace-instagram-autodm-fallback-key";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${enc.toString("hex")}`;
}

export function decryptToken(encoded?: string | null): string | null {
  if (!encoded) return null;
  const parts = encoded.split(".");
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], "hex");
    const tag = Buffer.from(parts[1], "hex");
    const data = Buffer.from(parts[2], "hex");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export async function getMetaConfig(): Promise<InstagramMetaConfig> {
  const envAppId = (process.env.META_APP_ID || process.env.INSTAGRAM_APP_ID || "").trim();
  const envAppSecret = (
    process.env.META_APP_SECRET ||
    process.env.INSTAGRAM_APP_SECRET ||
    ""
  ).trim();
  const envVerifyToken = (
    process.env.META_WEBHOOK_VERIFY_TOKEN ||
    "biospace_ig_verify_2026"
  ).trim();

  let dbConfig: Partial<InstagramMetaConfig> = {};
  try {
    const flag = await prisma.featureFlag.findUnique({
      where: { key: IG_META_CONFIG_KEY },
    });
    if (flag?.rules) {
      dbConfig = JSON.parse(flag.rules);
    }
  } catch {
    // Use env fallback
  }

  const decryptedSecret = dbConfig.appSecret
    ? decryptToken(dbConfig.appSecret) || dbConfig.appSecret
    : "";

  return {
    appId: envAppId || (dbConfig.appId || "").trim(),
    appSecret: envAppSecret || decryptedSecret.trim(),
    verifyToken:
      (dbConfig.verifyToken || "").trim() || envVerifyToken || "biospace_ig_verify_2026",
    graphVersion: (dbConfig.graphVersion || "v21.0").trim(),
  };
}

export async function saveMetaConfig(input: {
  appId?: string;
  appSecret?: string;
  verifyToken?: string;
  graphVersion?: string;
}): Promise<void> {
  const existing = await getMetaConfig();
  const nextAppId =
    input.appId !== undefined ? input.appId.trim() : existing.appId;
  const nextVerify =
    input.verifyToken !== undefined && input.verifyToken.trim()
      ? input.verifyToken.trim()
      : existing.verifyToken;
  const nextSecretPlain =
    input.appSecret !== undefined && input.appSecret.trim()
      ? input.appSecret.trim()
      : existing.appSecret;

  const stored = {
    appId: nextAppId,
    appSecret: nextSecretPlain ? encryptToken(nextSecretPlain) : "",
    verifyToken: nextVerify,
    graphVersion: (input.graphVersion || existing.graphVersion || "v21.0").trim(),
  };

  await prisma.featureFlag.upsert({
    where: { key: IG_META_CONFIG_KEY },
    update: {
      name: "Instagram AutoDM Meta Config",
      isEnabled: true,
      rules: JSON.stringify(stored),
    },
    create: {
      key: IG_META_CONFIG_KEY,
      name: "Instagram AutoDM Meta Config",
      description: "Meta Developer App credentials for BioSpace Instagram AutoDM",
      isEnabled: true,
      rules: JSON.stringify(stored),
    },
  });
}

export function buildDefaultRules(username: string): InstagramAutomationRule[] {
  const bioUrl = `https://biospace.site/${username}`;
  const now = new Date().toISOString();
  return [
    {
      id: "rule_reels_bio_link",
      name: "Reels Komment → BioSpace Havola",
      isEnabled: true,
      triggerType: "COMMENT",
      matchMode: "KEYWORDS",
      keywords: ["LINK", "HAVOLA", "+"],
      targetMediaId: "ALL",
      publicReplyEnabled: true,
      publicReplies: [
        "Directingizga yubordim! 🔥",
        "Salom! Havola Directda sizni kutmoqda 👇",
        "Yuborildi, DM ni tekshiring ✉️",
      ],
      requireFollowGate: true,
      followGateMessage:
        "Salom {{username}}! 👋 Havolani olish uchun avval sahifamga obuna bo'ling va pastdagi tugmani bosing 👇",
      followGateButtonLabel: "Obuna bo'ldim ✅",
      followNotYetMessage:
        "Hali obuna ko'rinmadi 🤔 Sahifamga obuna bo'lib, tugmani qayta bosing!",
      dmMessage:
        "Rahmat {{username}}! 🎉 Mana siz so'ragan havola — barcha foydali materiallar shu yerda:",
      dmButtonLabel: "BioSpace sahifamni ochish 🔗",
      dmButtonUrl: bioUrl,
      stats: {
        triggered: 0,
        dmSent: 0,
        followGateAsked: 0,
        followGatePassed: 0,
        lastTriggeredAt: null,
      },
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getInstagramAutoDMTemplates(username: string): Array<
  Omit<InstagramAutomationRule, "id" | "stats" | "createdAt" | "updatedAt"> & {
    templateKey: string;
    emoji: string;
  }
> {
  const bioUrl = `https://biospace.site/${username}`;
  return [
    {
      templateKey: "reels-link-gate",
      emoji: "🎬",
      name: "Reels Komment → Havola (+ Obuna tekshiruvi)",
      isEnabled: true,
      triggerType: "COMMENT",
      matchMode: "KEYWORDS",
      keywords: ["LINK", "HAVOLA", "+"],
      targetMediaId: "ALL",
      publicReplyEnabled: true,
      publicReplies: [
        "Directingizga yubordim! 🔥",
        "Salom! Havolani Directga tashladim 👇",
        "Yuborildi! DM ni tekshiring ✉️",
      ],
      requireFollowGate: true,
      followGateMessage:
        "Salom {{username}}! 👋 Havolani olish uchun avval sahifamga obuna bo'ling va tugmani bosing 👇",
      followGateButtonLabel: "Obuna bo'ldim ✅",
      followNotYetMessage:
        "Hali obuna ko'rinmadi 🤔 Obuna bo'lib, qayta bosing!",
      dmMessage:
        "Ajoyib {{username}}! 🎉 Mana siz so'ragan asosiy havola:",
      dmButtonLabel: "Havolani ochish 🔗",
      dmButtonUrl: bioUrl,
    },
    {
      templateKey: "lead-magnet",
      emoji: "🎁",
      name: "Bepul Dars / Gayd tarqatish",
      isEnabled: true,
      triggerType: "COMMENT",
      matchMode: "KEYWORDS",
      keywords: ["DARS", "GAYD", "FREE", "УРОК"],
      targetMediaId: "ALL",
      publicReplyEnabled: true,
      publicReplies: [
        "Bepul dars Directda! 🎁",
        "Hozirgina DM ga yubordim 🚀",
      ],
      requireFollowGate: true,
      followGateMessage:
        "Salom {{username}}! 🎁 Bepul darsni faqat obunachilarimga yuboraman. Obuna bo'lib tugmani bosing:",
      followGateButtonLabel: "Tekshirish va olish ✅",
      followNotYetMessage: "Obuna bo'lganingizni tasdiqlab qayta bosing 👇",
      dmMessage:
        "Tabriklayman {{username}}! 🎓 Bepul darsingiz tayyor — pastdagi tugma orqali oching:",
      dmButtonLabel: "Darsni ochish 🎓",
      dmButtonUrl: bioUrl,
    },
    {
      templateKey: "price-shop",
      emoji: "🛍️",
      name: "Narx / Do'kon so'roviga avto-javob",
      isEnabled: true,
      triggerType: "COMMENT",
      matchMode: "KEYWORDS",
      keywords: ["NARX", "PRICE", "QANCHA", "ЦЕНА"],
      targetMediaId: "ALL",
      publicReplyEnabled: true,
      publicReplies: [
        "Narx va batafsil ma'lumotni Directga yubordim 🛍️",
        "Salom! DM ni tekshiring ✨",
      ],
      requireFollowGate: false,
      followGateMessage: "",
      followGateButtonLabel: "Obuna bo'ldim ✅",
      followNotYetMessage: "",
      dmMessage:
        "Salom {{username}}! 👋 Barcha mahsulotlar va narxlar mening rasmiy do'konimda:",
      dmButtonLabel: "Do'konni ochish 🛍️",
      dmButtonUrl: bioUrl,
    },
    {
      templateKey: "story-reply",
      emoji: "🔥",
      name: "Story javobiga avtomatik DM",
      isEnabled: true,
      triggerType: "STORY_REPLY",
      matchMode: "ANY",
      keywords: [],
      targetMediaId: "ALL",
      publicReplyEnabled: false,
      publicReplies: [],
      requireFollowGate: false,
      followGateMessage: "",
      followGateButtonLabel: "Obuna bo'ldim ✅",
      followNotYetMessage: "",
      dmMessage:
        "Story'ga munosabatingiz uchun rahmat {{username}}! ❤️ Barcha havolalarim shu yerda:",
      dmButtonLabel: "Profilimni ko'rish ✨",
      dmButtonUrl: bioUrl,
    },
  ];
}

export async function getInstagramWorkspace(
  profileId: string
): Promise<InstagramWorkspaceData> {
  try {
    const flag = await prisma.featureFlag.findUnique({
      where: { key: `${IG_WORKSPACE_PREFIX}${profileId}` },
    });
    if (flag?.rules) {
      const parsed = JSON.parse(flag.rules);
      return {
        connection: parsed.connection || null,
        rules: Array.isArray(parsed.rules) ? parsed.rules : [],
        logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 60) : [],
      };
    }
  } catch {
    // Return empty workspace
  }

  return {
    connection: null,
    rules: [],
    logs: [],
  };
}

export async function saveInstagramWorkspace(
  profileId: string,
  data: InstagramWorkspaceData
): Promise<void> {
  const cleanData: InstagramWorkspaceData = {
    connection: data.connection || null,
    rules: (data.rules || []).slice(0, 30),
    logs: (data.logs || []).slice(0, 60),
  };

  await prisma.featureFlag.upsert({
    where: { key: `${IG_WORKSPACE_PREFIX}${profileId}` },
    update: {
      name: `Instagram AutoDM (${profileId})`,
      isEnabled: Boolean(cleanData.connection?.connected),
      rules: JSON.stringify(cleanData),
    },
    create: {
      key: `${IG_WORKSPACE_PREFIX}${profileId}`,
      name: `Instagram AutoDM (${profileId})`,
      description: "Per-profile Instagram AutoDM connection, rules, and execution logs",
      isEnabled: Boolean(cleanData.connection?.connected),
      rules: JSON.stringify(cleanData),
    },
  });

  // Maintain O(1) igAccountId -> profileId index for Meta Webhook routing
  if (cleanData.connection?.connected && cleanData.connection.igAccountId) {
    await prisma.featureFlag.upsert({
      where: { key: `${IG_ACCOUNT_INDEX_PREFIX}${cleanData.connection.igAccountId}` },
      update: {
        name: `IG Account Index (${cleanData.connection.igUsername})`,
        isEnabled: true,
        rules: JSON.stringify({ profileId }),
      },
      create: {
        key: `${IG_ACCOUNT_INDEX_PREFIX}${cleanData.connection.igAccountId}`,
        name: `IG Account Index (${cleanData.connection.igUsername})`,
        isEnabled: true,
        rules: JSON.stringify({ profileId }),
      },
    });
  }
}

export async function findProfileIdByIgAccountId(
  igAccountId: string
): Promise<string | null> {
  try {
    const flag = await prisma.featureFlag.findUnique({
      where: { key: `${IG_ACCOUNT_INDEX_PREFIX}${igAccountId}` },
    });
    if (!flag?.rules) return null;
    const parsed = JSON.parse(flag.rules);
    return typeof parsed.profileId === "string" ? parsed.profileId : null;
  } catch {
    return null;
  }
}

export function sanitizeConnectionForClient(
  conn: InstagramConnection | null
): Omit<InstagramConnection, "accessTokenEnc"> | null {
  if (!conn) return null;
  const { accessTokenEnc: _hidden, ...safe } = conn;
  void _hidden;
  return safe;
}

function interpolateMessage(
  template: string,
  senderUsername: string,
  bioUrl: string
): string {
  const cleanHandle = senderUsername.startsWith("@")
    ? senderUsername
    : `@${senderUsername}`;
  return (template || "")
    .replace(/\{\{\s*username\s*\}\}/gi, cleanHandle)
    .replace(/\{\{\s*bio_link\s*\}\}/gi, bioUrl);
}

function findMatchingRule(
  rules: InstagramAutomationRule[],
  triggerType: InstagramTriggerType,
  text: string,
  mediaId?: string | null,
  explicitRuleId?: string | null
): { rule: InstagramAutomationRule; matchedKeyword: string | null } | null {
  const normalizedText = (text || "").trim().toLowerCase();

  const eligible = rules.filter((r) => {
    if (!r.isEnabled) return false;
    if (explicitRuleId && r.id !== explicitRuleId) return false;
    if (r.triggerType !== triggerType) return false;
    if (
      r.targetMediaId &&
      r.targetMediaId !== "ALL" &&
      mediaId &&
      r.targetMediaId !== mediaId
    ) {
      return false;
    }
    return true;
  });

  // 1) Try keyword-specific rules first
  for (const rule of eligible) {
    if (rule.matchMode === "KEYWORDS") {
      for (const kw of rule.keywords) {
        const cleanKw = kw.trim().toLowerCase();
        if (!cleanKw) continue;
        if (normalizedText === cleanKw || normalizedText.includes(cleanKw)) {
          return { rule, matchedKeyword: kw.trim() };
        }
      }
    }
  }

  // 2) Fallback to ANY catch-all rules
  for (const rule of eligible) {
    if (rule.matchMode === "ANY") {
      return { rule, matchedKeyword: "*" };
    }
  }

  return null;
}

async function sendLiveInstagramCommentReply(
  commentId: string,
  message: string,
  accessToken: string,
  graphVersion: string
): Promise<boolean> {
  const url = `https://graph.instagram.com/${graphVersion}/${encodeURIComponent(commentId)}/replies`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ message }),
  });
  return res.ok;
}

async function sendLiveInstagramDm(params: {
  recipient: { comment_id: string } | { id: string };
  text: string;
  buttonLabel?: string | null;
  buttonUrl?: string | null;
  secondButtonLabel?: string | null;
  secondButtonUrl?: string | null;
  quickReplyLabel?: string | null;
  quickReplyPayload?: string | null;
  accessToken: string;
  graphVersion: string;
}): Promise<{ ok: boolean; error?: string }> {
  const url = `https://graph.instagram.com/${params.graphVersion}/me/messages`;

  let messageBody: any;
  if (params.quickReplyLabel && params.quickReplyPayload) {
    messageBody = {
      text: params.text,
      quick_replies: [
        {
          content_type: "text",
          title: params.quickReplyLabel.slice(0, 20),
          payload: params.quickReplyPayload,
        },
      ],
    };
  } else if (params.buttonLabel && params.buttonUrl) {
    const buttons: any[] = [
      {
        type: "web_url",
        url: params.buttonUrl,
        title: params.buttonLabel.slice(0, 20),
      },
    ];
    if (params.secondButtonLabel && params.secondButtonUrl) {
      buttons.push({
        type: "web_url",
        url: params.secondButtonUrl,
        title: params.secondButtonLabel.slice(0, 20),
      });
    }
    messageBody = {
      attachment: {
        type: "template",
        payload: {
          template_type: "button",
          text: params.text.slice(0, 640),
          buttons,
        },
      },
    };
  } else {
    messageBody = { text: params.text };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      recipient: params.recipient,
      message: messageBody,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Instagram Graph API error");
    return { ok: false, error: errText.slice(0, 240) };
  }
  return { ok: true };
}

export async function executeAutomationTrigger(params: {
  profileId: string;
  profileUsername: string;
  triggerType: InstagramTriggerType;
  senderUsername: string;
  senderId?: string | null;
  commentId?: string | null;
  mediaId?: string | null;
  text: string;
  isFollower?: boolean;
  confirmFollowRuleId?: string | null;
  explicitRuleId?: string | null;
  mode: "live" | "simulation";
}): Promise<AutomationExecutionOutput> {
  const workspace = await getInstagramWorkspace(params.profileId);
  const bioUrl = `https://biospace.site/${params.profileUsername}`;
  const metaConfig = await getMetaConfig();
  const liveToken =
    params.mode === "live" && workspace.connection?.mode === "live"
      ? decryptToken(workspace.connection.accessTokenEnc)
      : null;

  let rule: InstagramAutomationRule | null = null;
  let matchedKeyword: string | null = null;

  if (params.confirmFollowRuleId) {
    rule =
      workspace.rules.find((r) => r.id === params.confirmFollowRuleId && r.isEnabled) ||
      null;
    matchedKeyword = "FOLLOW_CHECK";
  } else {
    const match = findMatchingRule(
      workspace.rules,
      params.triggerType,
      params.text,
      params.mediaId,
      params.explicitRuleId
    );
    if (match) {
      rule = match.rule;
      matchedKeyword = match.matchedKeyword;
    }
  }

  if (!rule) {
    return {
      matched: false,
      followGateStatus: "SKIPPED",
      dmSent: false,
    };
  }

  const now = new Date().toISOString();
  let publicReplyText: string | null = null;
  let followGateStatus: "SKIPPED" | "ASKED" | "VERIFIED" | "NOT_FOLLOWING" = "SKIPPED";
  let dmText: string | null = null;
  let dmButtonLabel: string | null = null;
  let dmButtonUrl: string | null = null;
  let secondButtonLabel: string | null = null;
  let secondButtonUrl: string | null = null;
  let quickReplyLabel: string | null = null;
  let dmSent = false;
  let apiError: string | null = null;

  // Step 1: Optional Public Comment Reply (only on initial comment, not follow re-check)
  if (
    !params.confirmFollowRuleId &&
    params.triggerType === "COMMENT" &&
    rule.publicReplyEnabled &&
    rule.publicReplies.length > 0
  ) {
    const validReplies = rule.publicReplies.map((s) => s.trim()).filter(Boolean);
    if (validReplies.length > 0) {
      const picked = validReplies[Math.floor(Math.random() * validReplies.length)];
      publicReplyText = interpolateMessage(picked, params.senderUsername, bioUrl);
      if (params.mode === "live" && liveToken && params.commentId) {
        try {
          await sendLiveInstagramCommentReply(
            params.commentId,
            publicReplyText,
            liveToken,
            metaConfig.graphVersion
          );
        } catch {
          // Non-fatal; continue to DM
        }
      }
    }
  }

  // Step 2: Follow Gate vs Direct Link Delivery
  const recipient: { comment_id: string } | { id: string } | null =
    params.commentId && !params.confirmFollowRuleId
      ? { comment_id: params.commentId }
      : params.senderId
      ? { id: params.senderId }
      : null;

  if (rule.requireFollowGate && !params.isFollower) {
    followGateStatus = params.confirmFollowRuleId ? "NOT_FOLLOWING" : "ASKED";
    dmText = interpolateMessage(
      params.confirmFollowRuleId
        ? rule.followNotYetMessage ||
            "Hali obuna ko'rinmadi 🤔 Obuna bo'lib, qayta bosing!"
        : rule.followGateMessage ||
            "Salom {{username}}! Avval sahifamga obuna bo'ling va tugmani bosing 👇",
      params.senderUsername,
      bioUrl
    );
    quickReplyLabel = rule.followGateButtonLabel || "Obuna bo'ldim ✅";

    if (params.mode === "live" && liveToken && recipient) {
      const res = await sendLiveInstagramDm({
        recipient,
        text: dmText,
        quickReplyLabel,
        quickReplyPayload: `BIOSPACE_FOLLOW_VERIFY:${rule.id}`,
        accessToken: liveToken,
        graphVersion: metaConfig.graphVersion,
      });
      dmSent = res.ok;
      if (!res.ok) apiError = res.error || "DM failed";
    } else {
      dmSent = true;
    }
  } else {
    followGateStatus = rule.requireFollowGate ? "VERIFIED" : "SKIPPED";
    dmText = interpolateMessage(rule.dmMessage, params.senderUsername, bioUrl);
    dmButtonLabel = rule.dmButtonLabel?.trim() || "Havolani ochish 🔗";
    dmButtonUrl = rule.dmButtonUrl?.trim() || bioUrl;
    secondButtonLabel = rule.secondButtonLabel?.trim() || null;
    secondButtonUrl = rule.secondButtonUrl?.trim() || null;

    if (params.mode === "live" && liveToken && recipient) {
      const res = await sendLiveInstagramDm({
        recipient,
        text: dmText,
        buttonLabel: dmButtonLabel,
        buttonUrl: dmButtonUrl,
        secondButtonLabel,
        secondButtonUrl,
        accessToken: liveToken,
        graphVersion: metaConfig.graphVersion,
      });
      dmSent = res.ok;
      if (!res.ok) apiError = res.error || "DM failed";
    } else {
      dmSent = true;
    }
  }

  // Step 3: Persist updated stats + log entry
  const nextRules = workspace.rules.map((r) => {
    if (r.id !== rule!.id) return r;
    return {
      ...r,
      stats: {
        triggered: r.stats.triggered + (params.confirmFollowRuleId ? 0 : 1),
        dmSent: r.stats.dmSent + (dmSent ? 1 : 0),
        followGateAsked:
          r.stats.followGateAsked + (followGateStatus === "ASKED" ? 1 : 0),
        followGatePassed:
          r.stats.followGatePassed + (followGateStatus === "VERIFIED" ? 1 : 0),
        lastTriggeredAt: now,
      },
    };
  });

  const newLog: InstagramExecutionLog = {
    id: `iglog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ruleId: rule.id,
    ruleName: rule.name,
    triggerType: params.triggerType,
    senderUsername: params.senderUsername.replace(/^@/, ""),
    incomingText: params.text.slice(0, 180),
    matchedKeyword,
    publicReplyText,
    followGateStatus,
    dmSent,
    mode: params.mode,
    error: apiError,
    createdAt: now,
  };

  await saveInstagramWorkspace(params.profileId, {
    ...workspace,
    rules: nextRules,
    logs: [newLog, ...workspace.logs].slice(0, 60),
  });

  return {
    matched: true,
    ruleId: rule.id,
    ruleName: rule.name,
    matchedKeyword,
    publicReplyText,
    followGateStatus,
    dmText,
    dmButtonLabel,
    dmButtonUrl,
    secondButtonLabel,
    secondButtonUrl,
    quickReplyLabel,
    dmSent,
    apiError,
  };
}

export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!appSecret) return true; // Dev mode without secret configured
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  const received = signatureHeader.slice("sha256=".length);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
