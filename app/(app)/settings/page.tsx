"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Spinner, SuccessBanner } from "@/components/ui";
import { COMMON_TIMEZONES } from "@/lib/timezone";

export default function SettingsPage() {
  const { loading } = useRequireAuth();
  const [config, setConfig] = useState<any>(null);
  const [settings, setSettings] = useState<any>({ groq_model: "", max_context_chars: 110000, max_files: 60, min_confidence: 40 });
  const [models, setModels] = useState<string[]>([]);
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => {
    getJSON("/api/config").then(setConfig).catch(() => {});
    getJSON("/api/settings").then((d) => setSettings(d.settings)).catch(() => {});
    getJSON("/api/groq/models").then((d) => setModels(d.models || [])).catch(() => {});
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setSaving(true);
    try { await postJSON("/api/settings", settings); setMessage("Inspection settings saved."); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to save settings."); }
    finally { setSaving(false); }
  }
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Settings" sub="Inspection controls. Secrets stay on the server and are never shown here." />
      {error && <ErrorBanner message={error} />}
      {message && <SuccessBanner message={message} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">AI inspection</h2>
          <form onSubmit={save} className="mt-4 space-y-4">
            <div>
              <Label>Groq model</Label>
              {models.length ? (
                <select value={settings.groq_model} onChange={(e) => setSettings({ ...settings, groq_model: e.target.value })} className="w-full rounded-md border border-line bg-black px-3 py-2 text-sm">
                  {models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              ) : <Input value={settings.groq_model} onChange={(e) => setSettings({ ...settings, groq_model: e.target.value })} />}
              <p className="mt-1 text-xs text-zinc-500">Live model list from Groq{models.length ? "" : " (unavailable — key not configured or API unreachable)"}. Deprecated Llama models are not used by default.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Max context (chars)</Label><Input type="number" min={12000} max={200000} step={5000} value={settings.max_context_chars} onChange={(e) => setSettings({ ...settings, max_context_chars: Number(e.target.value) })} /></div>
              <div><Label>Max files</Label><Input type="number" min={5} max={120} value={settings.max_files} onChange={(e) => setSettings({ ...settings, max_files: Number(e.target.value) })} /></div>
              <div><Label>Min confidence</Label><Input type="number" min={0} max={95} value={settings.min_confidence} onChange={(e) => setSettings({ ...settings, min_confidence: Number(e.target.value) })} /></div>
            </div>
            <Button disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Service status</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-400">Mode</dt><dd className="capitalize">{config?.mode || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">Supabase</dt><dd>{config?.supabaseConfigured ? "Configured" : "Local development store"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">Groq</dt><dd>{config?.groqConfigured ? `Configured (${config.groqModel})` : "Not configured"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">GitHub OAuth</dt><dd>{config?.githubConfigured ? "Configured" : "Not configured"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">GitHub App</dt><dd>{config?.githubAppConfigured ? "Configured" : "Not configured"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-400">Discord bot</dt><dd>{config?.discordBotConfigured ? "Configured" : "Not configured (webhooks work without it)"}</dd></div>
          </dl>
          <p className="mt-5 text-xs leading-relaxed text-zinc-500">In local mode the app uses a server-side file store so the full flow works without Supabase credentials. Production should use Supabase Auth + PostgreSQL with the migrations in <span className="font-mono">supabase/migrations</span>.</p>
        </Card>
      </div>
    </div>
  );
}
