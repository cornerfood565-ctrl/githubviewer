import { decryptSecret } from "./crypto";

/** Send a message to a Discord webhook. Server-side only — the URL never leaves the server. */
export async function sendDiscordWebhook(webhookUrl: string, content: string, embeds?: any[]): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: content.slice(0, 2000), embeds: embeds?.slice(0, 10) }),
    });
    if (!res.ok) return { ok: false, error: `Discord webhook returned ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Discord request failed" };
  }
}

export async function sendBotMessage(channelId: string, content: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return { ok: false, error: "DISCORD_BOT_TOKEN is not configured." };
  try {
    const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`, {
      method: "POST", headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ content: content.slice(0, 2000) }),
    });
    return res.ok ? { ok: true } : { ok: false, error: `Discord bot returned ${res.status}` };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Bot request failed" }; }
}

export function webhookFromIntegration(integration: { encrypted_webhook_url: string | null } | null): string | null {
  return integration ? decryptSecret(integration.encrypted_webhook_url) : null;
}

export function isValidDiscordWebhook(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.hostname === "discord.com" || u.hostname === "discordapp.com") && u.pathname.startsWith("/api/webhooks/");
  } catch { return false; }
}

export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}
