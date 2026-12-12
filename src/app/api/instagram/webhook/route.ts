import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  executeAutomationTrigger,
  findProfileIdByIgAccountId,
  getMetaConfig,
  verifyMetaSignature,
} from "@/lib/instagram-autodm";

export const dynamic = "force-dynamic";

/**
 * Meta Webhook Verification Handshake (GET)
 * Meta sends: ?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const meta = await getMetaConfig();

  if (mode === "subscribe" && token && token === meta.verifyToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Webhook verification failed" }, { status: 403 });
}

/**
 * Meta Instagram Webhook Receiver (POST)
 * Handles:
 *  - Reel / Post comments (entry[].changes[field=comments])
 *  - Direct Messages & Story Replies & Follow Gate Quick Replies (entry[].messaging[])
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");
    const meta = await getMetaConfig();

    if (meta.appSecret && !verifyMetaSignature(rawBody, signature, meta.appSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || "{}");
    const entries: any[] = Array.isArray(payload.entry) ? payload.entry : [];

    for (const entry of entries) {
      const igAccountId = String(entry?.id || "");
      if (!igAccountId) continue;

      const profileId = await findProfileIdByIgAccountId(igAccountId);
      if (!profileId) continue;

      const profile = await prisma.profile.findUnique({
        where: { id: profileId },
        select: { id: true, username: true },
      });
      if (!profile) continue;

      // 1) Comment Events (Reels & Posts)
      if (Array.isArray(entry.changes)) {
        for (const change of entry.changes) {
          if (change?.field !== "comments") continue;
          const val = change.value || {};
          const commentId = String(val.id || "");
          const text = String(val.text || "").trim();
          const fromId = String(val.from?.id || "");
          const fromUsername = String(val.from?.username || "instagram_user");
          const mediaId = val.media?.id ? String(val.media.id) : null;

          // Ignore comments authored by the connected account itself
          if (!text || fromId === igAccountId) continue;

          await executeAutomationTrigger({
            profileId: profile.id,
            profileUsername: profile.username,
            triggerType: "COMMENT",
            senderUsername: fromUsername,
            senderId: fromId || null,
            commentId: commentId || null,
            mediaId,
            text,
            isFollower: false,
            mode: "live",
          });
        }
      }

      // 2) Direct Message / Story Reply / Follow-Gate Quick Reply Events
      if (Array.isArray(entry.messaging)) {
        for (const msgEvent of entry.messaging) {
          const senderId = String(msgEvent?.sender?.id || "");
          if (!senderId || senderId === igAccountId) continue;
          if (msgEvent?.message?.is_echo) continue;

          const quickPayload =
            msgEvent?.message?.quick_reply?.payload ||
            msgEvent?.postback?.payload ||
            "";

          // Handle "Obuna bo'ldim ✅" Follow Gate confirmation
          if (
            typeof quickPayload === "string" &&
            quickPayload.startsWith("BIOSPACE_FOLLOW_VERIFY:")
          ) {
            const ruleId = quickPayload.replace("BIOSPACE_FOLLOW_VERIFY:", "").trim();
            await executeAutomationTrigger({
              profileId: profile.id,
              profileUsername: profile.username,
              triggerType: "DM_KEYWORD",
              senderUsername: senderId,
              senderId,
              text: "Follow confirmed",
              isFollower: true,
              confirmFollowRuleId: ruleId,
              mode: "live",
            });
            continue;
          }

          const text = String(msgEvent?.message?.text || "").trim();
          if (!text) continue;

          const isStoryReply = Boolean(msgEvent?.message?.reply_to?.story);

          await executeAutomationTrigger({
            profileId: profile.id,
            profileUsername: profile.username,
            triggerType: isStoryReply ? "STORY_REPLY" : "DM_KEYWORD",
            senderUsername: senderId,
            senderId,
            text,
            isFollower: true,
            mode: "live",
          });
        }
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    console.error("Instagram webhook POST error:", err);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}
