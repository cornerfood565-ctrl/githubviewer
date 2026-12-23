"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Spinner, SuccessBanner, Textarea } from "@/components/ui";

const TOGGLES: Array<[string, string]> = [
  ["notify_inspection_completed", "Inspection completed"],
  ["notify_critical", "Critical issue detected"],
  ["notify_inspection_failed", "Inspection failed"],
  ["notify_reminders", "Scheduled reminders"],
  ["notify_weekly_summary", "Weekly project summary"],
];
export default function DiscordPage() {
  const { loading } = useRequireAuth();
  const [form, setForm] = useState<any>({
    webhookUrl: "", enabled: false, notify_inspection_completed: true, notify_critical: true,
    notify_inspection_failed: true, notify_reminders: true, notify_weekly_summary: false, custom_message: "",
  });
  const [masked, setMasked] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState("never");
  const [logs, setLogs] = useState<any[]>([]);
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false); const [testing, setTesting] = useState(false);

  async function load() {
    try {
      const [d, l] = await Promise.all([getJSON("/api/discord"), getJSON("/api/notifications")]);
      if (d.integration) {
        setForm({ ...form, ...d.integration, webhookUrl: "" });
        setMasked(d.integration.webhook_masked); setTestStatus(d.integration.test_status);
      }
      setLogs(l.logs || []);
    } catch {}
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setSaving(true);
    try {
      const data = await postJSON("/api/discord", form);
      setForm({ ...form, ...data.integration, webhookUrl: "" }); setMasked(data.integration.webhook_masked);
      setMessage("Discord settings saved. The webhook URL is stored encrypted and never shown again.");
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to save Discord settings."); }
    finally { setSaving(false); }
  }
  async function test() {
    setError(""); setMessage(""); setTesting(true);
    try { await postJSON("/api/discord/test"); setMessage("Test notification sent to Discord."); setTestStatus("success"); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Test failed."); setTestStatus("failed"); }
    finally { setTesting(false); }
  }
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Discord Notifications" sub="Use a Discord webhook channel. The URL is encrypted at rest and masked everywhere in the UI." />
      {error && <ErrorBanner message={error} />}
      {message && <SuccessBanner message={message} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Webhook URL</Label>
              <Input type="password" value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} placeholder={masked ? `Stored: ${masked}` : "https://discord.com/api/webhooks/…"} />
              <p className="mt-1 text-xs text-zinc-500">{masked ? "A webhook is already stored. Leave this blank to keep it." : "Create one in Discord: Channel settings → Integrations → Webhooks."}</p>
            </div>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="h-4 w-4 accent-white" /> Enable Discord notifications</label>
            <div className="grid gap-3 sm:grid-cols-2">
              {TOGGLES.map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 rounded-md border border-line px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={!!form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="h-4 w-4 accent-white" /> {label}
                </label>
              ))}
            </div>
            <div>
              <Label>Custom reminder message (optional)</Label>
              <Textarea rows={3} value={form.custom_message} onChange={(e) => setForm({ ...form, custom_message: e.target.value })} placeholder="⏰ {{title}} — {{description}}" />
              <p className="mt-1 text-xs text-zinc-500">Placeholders: {"{{title}}"} and {"{{description}}"}. Leave blank for the default reminder format.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>
              <Button type="button" variant="ghost" disabled={testing} onClick={test}>{testing ? "Sending…" : "Send test notification"}</Button>
            </div>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Delivery status</h2>
          <p className="mt-2 text-sm text-zinc-400">Last test: <span className="text-white">{testStatus}</span></p>
          <h3 className="mt-5 text-sm font-semibold">Notification log</h3>
          {logs.length === 0 ? <p className="mt-2 text-sm text-zinc-500">No notifications have been sent yet.</p> : (
            <ul className="mt-2 space-y-2 text-sm">
              {logs.slice(0, 12).map((l: any) => (
                <li key={l.id} className="border-b border-line pb-2 last:border-0">
                  <span className={l.status === "sent" ? "text-emerald-300" : "text-red-300"}>{l.status}</span> · {l.kind} · {new Date(l.created_at).toLocaleString()}
                  <span className="block truncate text-xs text-zinc-500">{l.message_preview}{l.error ? ` — ${l.error}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs leading-relaxed text-zinc-500">Bot tokens are server-only. Weekly summaries use the same webhook; enable the toggle above to receive them.</p>
        </Card>
      </div>
    </div>
  );
}
