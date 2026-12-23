import { json, err, guard, isResponse } from "@/lib/api";
import { getDiscordIntegration, saveDiscordIntegration, logNotification } from "@/lib/store";
import { sendDiscordWebhook, webhookFromIntegration } from "@/lib/discord";
import { uid, nowIso } from "@/lib/crypto";
export async function POST() {
  const g = await guard(); if (isResponse(g)) return g;
  const d = await getDiscordIntegration(g.session.token, g.session.user.id).catch(() => null);
  const url = webhookFromIntegration(d);
  if (!url) return err("No Discord webhook is configured. Save a webhook URL first.", 400);
  const result = await sendDiscordWebhook(url, "✅ GitHub Project Inspector — test notification. Discord integration is working.");
  await logNotification(g.session.token, {
    id: uid(), user_id: g.session.user.id, kind: "test", channel: "discord-webhook",
    status: result.ok ? "sent" : "failed", message_preview: "Test notification", error: result.error || null, created_at: nowIso(),
  }).catch(() => undefined);
  if (d) await saveDiscordIntegration(g.session.token, { ...d, test_status: result.ok ? "success" : "failed", last_test_at: nowIso(), updated_at: nowIso() }).catch(() => undefined);
  if (!result.ok) return err(result.error || "Discord test failed.", 502);
  return json({ ok: true, message: "Test notification sent." });
}
