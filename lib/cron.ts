import { env, isSupabaseConfigured } from "./env";
import { readDb, writeDb } from "./localDb";
import { decryptSecret, uid, nowIso } from "./crypto";
import { sendDiscordWebhook } from "./discord";
import { advanceReminder } from "./timezone";

async function serviceFetch(table: string, init: RequestInit, query = "") {
  const res = await fetch(`${env.supabaseUrl}/rest/v1/${table}?${query}`, {
    ...init,
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${env.supabaseServiceKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Service query ${table} failed (${res.status})`);
  return res.status === 204 ? null : res.json();
}

export async function deliverDueReminders(): Promise<{ checked: number; sent: number; failed: number }> {
  const now = new Date().toISOString();

  if (!isSupabaseConfigured() || !env.supabaseServiceKey) {
    // Local development: file-backed store, server process only.
    let checked = 0, sent = 0, failed = 0;
    const db = readDb();
    const due = db.reminders.filter((r) => r.status === "active" && r.next_run_at <= now);
    checked = due.length;
    for (const reminder of due) {
      const integration = db.discord_integrations.find((d) => d.user_id === reminder.user_id);
      const webhook = integration && integration.enabled && integration.notify_reminders ? decryptSecret(integration.encrypted_webhook_url) : null;
      if (webhook) {
        const message = integration?.custom_message
          ? integration.custom_message.replace(/\{\{title\}\}/g, reminder.title).replace(/\{\{description\}\}/g, reminder.description)
          : `⏰ **Reminder:** ${reminder.title}${reminder.description ? `\n${reminder.description}` : ""}`;
        const result = await sendDiscordWebhook(webhook, message);
        db.notification_logs.push({
          id: uid(), user_id: reminder.user_id, kind: "reminder", channel: "discord-webhook",
          status: result.ok ? "sent" : "failed", message_preview: message.slice(0, 200),
          error: result.error || null, created_at: nowIso(),
        });
        result.ok ? sent++ : failed++;
      } else {
        failed++;
        db.notification_logs.push({ id: uid(), user_id: reminder.user_id, kind: "reminder", channel: "discord-webhook", status: "failed", message_preview: reminder.title, error: "No enabled Discord webhook for this user.", created_at: nowIso() });
      }
      const next = advanceReminder(reminder.next_run_at, reminder.frequency);
      const entry = db.reminders.find((r) => r.id === reminder.id);
      if (entry) {
        if (next) { entry.next_run_at = next; entry.scheduled_at = next; entry.updated_at = nowIso(); }
        else { entry.status = "completed"; entry.updated_at = nowIso(); }
      }
    }
    if (due.length) writeDb(db);
    return { checked, sent, failed };
  }

  const due = await serviceFetch("reminders", { method: "GET" }, `status=eq.active&next_run_at=lte.${now}&order=next_run_at.asc`);
  let sent = 0, failed = 0;
  for (const reminder of due || []) {
    const integrations = await serviceFetch("discord_integrations", { method: "GET" }, `user_id=eq.${reminder.user_id}&select=*`);
    const integration = integrations?.[0];
    const webhook = integration?.enabled && integration?.notify_reminders ? decryptSecret(integration.encrypted_webhook_url) : null;
    let ok = false, error: string | null = null;
    if (webhook) {
      const message = integration?.custom_message
        ? integration.custom_message.replace(/\{\{title\}\}/g, reminder.title).replace(/\{\{description\}\}/g, reminder.description)
        : `⏰ **Reminder:** ${reminder.title}${reminder.description ? `\n${reminder.description}` : ""}`;
      const result = await sendDiscordWebhook(webhook, message);
      ok = result.ok; error = result.error || null;
      ok ? sent++ : failed++;
    } else { failed++; error = "No enabled Discord webhook for this user."; }
    await fetch(`${env.supabaseUrl}/rest/v1/notification_logs`, {
      method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseServiceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id: uid(), user_id: reminder.user_id, kind: "reminder", channel: "discord-webhook", status: ok ? "sent" : "failed", message_preview: (reminder.title || "").slice(0, 200), error, created_at: nowIso() }),
    }).catch(() => undefined);
    const next = advanceReminder(reminder.next_run_at, reminder.frequency);
    await fetch(`${env.supabaseUrl}/rest/v1/reminders?id=eq.${reminder.id}`, {
      method: "PATCH", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseServiceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(next ? { next_run_at: next, scheduled_at: next, updated_at: nowIso() } : { status: "completed", updated_at: nowIso() }),
    }).catch(() => undefined);
  }
  return { checked: due?.length || 0, sent, failed };
}
