"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON, api } from "@/lib/client";
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner, Textarea, fmtDate } from "@/components/ui";
import { COMMON_TIMEZONES } from "@/lib/timezone";

export default function RemindersPage() {
  const { loading } = useRequireAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", description: "", date: new Date().toISOString().slice(0, 10), time: "09:00", timezone: "UTC", frequency: "once" });
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  async function load() { try { setRows((await getJSON("/api/reminders")).reminders || []); } catch { setRows([]); } }
  useEffect(() => { load(); }, []);
  async function create(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setSaving(true);
    try { await postJSON("/api/reminders", form); setMessage("Reminder created. It will be delivered by cron when due."); setForm({ ...form, title: "", description: "" }); load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to create reminder."); }
    finally { setSaving(false); }
  }
  async function patch(id: string, patch: any) {
    try { await api(`/api/reminders/${id}`, { method: "PATCH", body: JSON.stringify(patch) }); load(); } catch {}
  }
  async function remove(id: string) { if (!confirm("Delete this reminder?")) return; await api(`/api/reminders/${id}`, { method: "DELETE" }).catch(() => {}); load(); }
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Reminders" sub="Delivered by Vercel Cron every 5 minutes — no open browser tab required." />
      {error && <ErrorBanner message={error} />}
      {message && <SuccessBanner message={message} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Create reminder</h2>
          <form onSubmit={create} className="mt-4 space-y-4">
            <div><Label>Title</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Review the security findings" /></div>
            <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Date</Label><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><Label>Time</Label><Input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Time zone</Label><Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>{COMMON_TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}</Select></div>
              <div><Label>Frequency</Label><Select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select></div>
            </div>
            <Button className="w-full" disabled={saving}>{saving ? "Creating…" : "Create reminder"}</Button>
            <p className="text-xs text-zinc-500">Requires an enabled Discord webhook. The date/time is converted to UTC using your selected time zone.</p>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <div className="border-b border-line px-5 py-4"><h2 className="text-sm font-semibold">All reminders</h2><p className="mt-0.5 text-xs text-zinc-400">Next run is always shown in UTC.</p></div>
          {rows.length === 0 ? <p className="px-5 py-8 text-sm text-zinc-400">No reminders yet. Create one on the left.</p> : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{r.title}</p>
                      {r.description && <p className="mt-0.5 text-sm text-zinc-400">{r.description}</p>}
                      <p className="mt-1 text-xs text-zinc-500">Next run {fmtDate(r.next_run_at)} · {r.timezone} · {r.frequency} · <span className="capitalize">{r.status}</span></p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {r.status === "active" && <Button variant="ghost" onClick={() => patch(r.id, { status: "paused" })}>Pause</Button>}
                      {r.status === "paused" && <Button variant="ghost" onClick={() => patch(r.id, { status: "active" })}>Resume</Button>}
                      <Button variant="danger" onClick={() => remove(r.id)}>Delete</Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
