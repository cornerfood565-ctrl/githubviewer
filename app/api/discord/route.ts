import { json, err, guard, isResponse } from "@/lib/api";
import { getDiscordIntegration, saveDiscordIntegration } from "@/lib/store";
import { isValidDiscordWebhook } from "@/lib/discord";
import { encryptSecret, maskWebhook, uid, nowIso } from "@/lib/crypto";
export const dynamic = "force-dynamic";

export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  const d = await getDiscordIntegration(g.session.token, g.session.user.id).catch(() => null);
  if (!d) return json({ integration: null });
  const { encrypted_webhook_url: _enc, ...rest } = d;
  return json({ integration: rest });
}

export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const existing = await getDiscordIntegration(g.session.token, g.session.user.id).catch(() => null);
  let encrypted = existing?.encrypted_webhook_url || null;
  let masked = existing?.webhook_masked || null;

  if (typeof body.webhookUrl === "string" && body.webhookUrl.trim()) {
    if (!isValidDiscordWebhook(body.webhookUrl.trim())) return err("That URL is not a valid Discord webhook URL (expected https://discord.com/api/webhooks/…).");
    encrypted = encryptSecret(body.webhookUrl.trim());
    masked = maskWebhook(body.webhookUrl.trim());
  }
  const record = {
    id: existing?.id || uid(), user_id: g.session.user.id,
    encrypted_webhook_url: encrypted, webhook_masked: masked,
    enabled: typeof body.enabled === "boolean" ? body.enabled : existing?.enabled ?? false,
    notify_inspection_completed: typeof body.notify_inspection_completed === "boolean" ? body.notify_inspection_completed : existing?.notify_inspection_completed ?? true,
    notify_critical: typeof body.notify_critical === "boolean" ? body.notify_critical : existing?.notify_critical ?? true,
    notify_inspection_failed: typeof body.notify_inspection_failed === "boolean" ? body.notify_inspection_failed : existing?.notify_inspection_failed ?? true,
    notify_reminders: typeof body.notify_reminders === "boolean" ? body.notify_reminders : existing?.notify_reminders ?? true,
    notify_weekly_summary: typeof body.notify_weekly_summary === "boolean" ? body.notify_weekly_summary : existing?.notify_weekly_summary ?? false,
    custom_message: typeof body.custom_message === "string" ? body.custom_message.slice(0, 2000) : existing?.custom_message ?? "",
    test_status: existing?.test_status || "never", last_test_at: existing?.last_test_at || null,
    created_at: existing?.created_at || nowIso(), updated_at: nowIso(),
  };
  await saveDiscordIntegration(g.session.token, record);
  const { encrypted_webhook_url: _enc, ...rest } = record;
  return json({ integration: rest });
}

export async function DELETE() {
  const g = await guard(); if (isResponse(g)) return g;
  const existing = await getDiscordIntegration(g.session.token, g.session.user.id).catch(() => null);
  if (existing) {
    await saveDiscordIntegration(g.session.token, { ...existing, encrypted_webhook_url: null, webhook_masked: null, enabled: false, updated_at: nowIso() });
  }
  return json({ ok: true });
}
