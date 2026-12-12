import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  buildDefaultRules,
  getInstagramAutoDMTemplates,
  getInstagramWorkspace,
  getMetaConfig,
  sanitizeConnectionForClient,
  saveInstagramWorkspace,
  saveMetaConfig,
  type InstagramAutomationRule,
} from "@/lib/instagram-autodm";
import { getSiteBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const ruleSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  isEnabled: z.boolean().default(true),
  triggerType: z.enum(["COMMENT", "DM_KEYWORD", "STORY_REPLY"]).default("COMMENT"),
  matchMode: z.enum(["KEYWORDS", "ANY"]).default("KEYWORDS"),
  keywords: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  targetMediaId: z.string().trim().max(120).default("ALL"),
  publicReplyEnabled: z.boolean().default(true),
  publicReplies: z.array(z.string().trim().max(240)).max(8).default([]),
  requireFollowGate: z.boolean().default(true),
  followGateMessage: z.string().trim().max(500).default(""),
  followGateButtonLabel: z.string().trim().max(30).default("Obuna bo'ldim ✅"),
  followNotYetMessage: z.string().trim().max(400).default(""),
  dmMessage: z.string().trim().min(1).max(640),
  dmButtonLabel: z.string().trim().max(30).default("Havolani ochish 🔗"),
  dmButtonUrl: z.string().trim().max(500).default(""),
  secondButtonLabel: z.string().trim().max(30).optional().default(""),
  secondButtonUrl: z.string().trim().max(500).optional().default(""),
});

function isUserAdmin(user: { role?: string | null; email?: string | null }): boolean {
  const email = (user.email || "").toLowerCase();
  return (
    user.role === "SUPER_ADMIN" ||
    user.role === "ADMIN" ||
    email === "shahuztech@gmail.com"
  );
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    let workspace = await getInstagramWorkspace(profile.id);
    if (workspace.rules.length === 0 && !workspace.connection) {
      // Seed 1 starter rule so the user immediately sees a working AutoDM flow
      workspace = {
        ...workspace,
        rules: buildDefaultRules(profile.username),
      };
      await saveInstagramWorkspace(profile.id, workspace);
    }

    const meta = await getMetaConfig();
    const baseUrl = getSiteBaseUrl().replace(/\/$/, "");
    const admin = isUserAdmin(user);

    return NextResponse.json({
      connection: sanitizeConnectionForClient(workspace.connection),
      rules: workspace.rules,
      logs: workspace.logs,
      templates: getInstagramAutoDMTemplates(profile.username),
      webhookUrl: `${baseUrl}/api/instagram/webhook`,
      callbackUrl: `${baseUrl}/api/instagram/callback`,
      verifyToken: meta.verifyToken,
      metaConfigured: Boolean(meta.appId && meta.appSecret),
      metaAppId: admin ? meta.appId : undefined,
      isAdmin: admin,
      profileUsername: profile.username,
    });
  } catch (err: any) {
    console.error("Instagram workspace GET error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load Instagram AutoDM workspace" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await request.json();
    const action = typeof body?.action === "string" ? body.action : "";
    const workspace = await getInstagramWorkspace(profile.id);
    const now = new Date().toISOString();

    if (action === "connectDemo") {
      const igHandle = (body.igUsername || profile.username || "creator")
        .toString()
        .trim()
        .replace(/^@/, "")
        .slice(0, 40);

      workspace.connection = {
        connected: true,
        mode: "demo",
        igAccountId: `demo_${profile.id}`,
        igUsername: igHandle,
        igName: profile.displayName || igHandle,
        igAvatarUrl: profile.avatarUrl || null,
        followersCount: 12480,
        accessTokenEnc: null,
        tokenExpiresAt: null,
        connectedAt: now,
      };
      if (workspace.rules.length === 0) {
        workspace.rules = buildDefaultRules(profile.username);
      }
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({
        success: true,
        connection: sanitizeConnectionForClient(workspace.connection),
        rules: workspace.rules,
      });
    }

    if (action === "disconnect") {
      workspace.connection = null;
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, connection: null });
    }

    if (action === "saveRule") {
      const parsed = ruleSchema.parse(body.rule);
      const existingIdx = parsed.id
        ? workspace.rules.findIndex((r) => r.id === parsed.id)
        : -1;

      if (existingIdx >= 0) {
        const existing = workspace.rules[existingIdx];
        const updated: InstagramAutomationRule = {
          ...existing,
          ...parsed,
          id: existing.id,
          updatedAt: now,
        };
        workspace.rules[existingIdx] = updated;
      } else {
        const created: InstagramAutomationRule = {
          ...parsed,
          id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          stats: {
            triggered: 0,
            dmSent: 0,
            followGateAsked: 0,
            followGatePassed: 0,
            lastTriggeredAt: null,
          },
          createdAt: now,
          updatedAt: now,
        };
        workspace.rules = [created, ...workspace.rules].slice(0, 30);
      }

      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, rules: workspace.rules });
    }

    if (action === "toggleRule") {
      const ruleId = String(body.ruleId || "");
      const isEnabled = Boolean(body.isEnabled);
      workspace.rules = workspace.rules.map((r) =>
        r.id === ruleId ? { ...r, isEnabled, updatedAt: now } : r
      );
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, rules: workspace.rules });
    }

    if (action === "deleteRule") {
      const ruleId = String(body.ruleId || "");
      workspace.rules = workspace.rules.filter((r) => r.id !== ruleId);
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, rules: workspace.rules });
    }

    if (action === "installTemplate") {
      const templateKey = String(body.templateKey || "");
      const templates = getInstagramAutoDMTemplates(profile.username);
      const tpl = templates.find((t) => t.templateKey === templateKey);
      if (!tpl) {
        return NextResponse.json({ error: "Template not found" }, { status: 404 });
      }
      const { templateKey: _k, emoji: _e, ...ruleFields } = tpl;
      void _k;
      void _e;
      const newRule: InstagramAutomationRule = {
        ...ruleFields,
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        stats: {
          triggered: 0,
          dmSent: 0,
          followGateAsked: 0,
          followGatePassed: 0,
          lastTriggeredAt: null,
        },
        createdAt: now,
        updatedAt: now,
      };
      workspace.rules = [newRule, ...workspace.rules].slice(0, 30);
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, rules: workspace.rules, created: newRule });
    }

    if (action === "clearLogs") {
      workspace.logs = [];
      await saveInstagramWorkspace(profile.id, workspace);
      return NextResponse.json({ success: true, logs: [] });
    }

    if (action === "saveMetaConfig") {
      if (!isUserAdmin(user)) {
        return NextResponse.json({ error: "Admin access required" }, { status: 403 });
      }
      await saveMetaConfig({
        appId: typeof body.appId === "string" ? body.appId : undefined,
        appSecret: typeof body.appSecret === "string" ? body.appSecret : undefined,
        verifyToken: typeof body.verifyToken === "string" ? body.verifyToken : undefined,
      });
      const updated = await getMetaConfig();
      return NextResponse.json({
        success: true,
        metaConfigured: Boolean(updated.appId && updated.appSecret),
        verifyToken: updated.verifyToken,
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    console.error("Instagram workspace PUT error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update Instagram AutoDM workspace" },
      { status: 400 }
    );
  }
}
