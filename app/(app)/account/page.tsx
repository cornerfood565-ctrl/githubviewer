"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner } from "@/components/ui";
import { COMMON_TIMEZONES } from "@/lib/timezone";

export default function AccountPage() {
  const { loading, user } = useRequireAuth();
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ display_name: "", timezone: "UTC" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  useEffect(() => {
    getJSON("/api/account").then((d) => { setProfile(d.profile); setForm({ display_name: d.profile?.display_name || "", timezone: d.profile?.timezone || "UTC" }); }).catch(() => {});
  }, []);
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    try { const d = await postJSON("/api/account", form); setProfile(d.profile); setMessage("Profile updated."); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to update profile."); }
  }
  async function savePassword(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    try { await postJSON("/api/auth/change-password", pw); setMessage("Password changed."); setPw({ currentPassword: "", newPassword: "" }); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to change password."); }
  }
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Account" sub="Your identity, GitHub profile and security settings." />
      {error && <ErrorBanner message={error} />}
      {message && <SuccessBanner message={message} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Profile</h2>
          <p className="mt-2 text-sm text-zinc-400">Signed in as <span className="text-white">{user?.email}</span></p>
          {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="mt-3 h-14 w-14 rounded-full border border-line" />}
          <p className="mt-2 text-sm text-zinc-400">GitHub: {profile?.github_username || "Not connected"}</p>
          <form onSubmit={saveProfile} className="mt-4 space-y-4">
            <div><Label>Display name</Label><Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></div>
            <div><Label>Time zone</Label><Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>{COMMON_TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}</Select></div>
            <Button>Save profile</Button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Change password</h2>
          <form onSubmit={savePassword} className="mt-4 space-y-4">
            <div><Label>Current password</Label><Input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></div>
            <div><Label>New password</Label><Input type="password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></div>
            <Button variant="ghost">Change password</Button>
          </form>
          <p className="mt-4 text-xs leading-relaxed text-zinc-500">With Supabase Auth enabled, password changes go through Supabase. In local mode they update the local account store.</p>
        </Card>
      </div>
    </div>
  );
}
