import { env, isSupabaseConfigured } from "./env";
import { readDb, updateDb } from "./localDb";
import { uid, nowIso } from "./crypto";
import type { DiscordIntegration, Finding, GithubInstallation, Inspection, NotificationLog, Profile, Reminder, Repository, UserSettings } from "./types";

/**
 * Data-access layer. When Supabase is configured every query goes through
 * PostgREST with the *user's* access token, so Row Level Security is the
 * enforcement boundary. Without Supabase, a file-backed store with the same
 * shapes is used for local development only (still server-side only).
 */
async function pg(table: string, token: string, init: RequestInit = {}) {
  const res = await fetch(`${env.supabaseUrl}/rest/v1/${table}`, {
    ...init,
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Database error (${table}): ${res.status} ${text.slice(0, 300)}`);
  }
  return res.status === 204 ? null : res.json();
}
const eq = (col: string, v: unknown) => `${col}.eq.${encodeURIComponent(String(v))}`;
const order = (col: string, asc = false) => `${col}.${asc ? "asc" : "desc"}`;

// ---------- profiles / settings ----------
export async function getProfile(token: string, userId: string): Promise<Profile | null> {
  if (!isSupabaseConfigured()) {
    return readDb().profiles.find((p) => p.user_id === userId) || null;
  }
  const res = await fetch(`${env.supabaseUrl}/rest/v1/profiles?${eq("user_id", userId)}&select=*`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json(); return data[0] || null;
}
export async function upsertProfile(token: string, profile: Profile) {
  if (!isSupabaseConfigured()) {
    updateDb((db) => { const i = db.profiles.findIndex((p) => p.user_id === profile.user_id); if (i >= 0) db.profiles[i] = profile; else db.profiles.push(profile); });
    return profile;
  }
  const res = await fetch(`${env.supabaseUrl}/rest/v1/profiles?on_conflict=user_id`, {
    method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error("Failed to save profile");
  return (await res.json())[0];
}
export async function getSettings(token: string, userId: string): Promise<UserSettings> {
  const fallback: UserSettings = { user_id: userId, groq_model: env.groqModel, max_context_chars: 110000, max_files: 60, min_confidence: 40, created_at: nowIso(), updated_at: nowIso() };
  if (!isSupabaseConfigured()) return readDb().user_settings.find((s) => s.user_id === userId) || fallback;
  const res = await fetch(`${env.supabaseUrl}/rest/v1/user_settings?${eq("user_id", userId)}&select=*`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!res.ok) return fallback;
  const data = await res.json(); return data[0] || fallback;
}
export async function saveSettings(token: string, settings: UserSettings) {
  if (!isSupabaseConfigured()) {
    updateDb((db) => { const i = db.user_settings.findIndex((s) => s.user_id === settings.user_id); if (i >= 0) db.user_settings[i] = settings; else db.user_settings.push(settings); });
    return;
  }
  await fetch(`${env.supabaseUrl}/rest/v1/user_settings?on_conflict=user_id`, {
    method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal,resolution=merge-duplicates" },
    body: JSON.stringify(settings),
  });
}

// ---------- github installations ----------
export async function listInstallations(token: string, userId: string): Promise<GithubInstallation[]> {
  if (!isSupabaseConfigured()) return readDb().github_installations.filter((i) => i.user_id === userId && i.status === "connected");
  const res = await fetch(`${env.supabaseUrl}/rest/v1/github_installations?${eq("user_id", userId)}&${eq("status", "connected")}&select=*&order=created_at.desc`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  return res.ok ? res.json() : [];
}
export async function saveInstallation(token: string, inst: GithubInstallation) {
  if (!isSupabaseConfigured()) {
    updateDb((db) => { const i = db.github_installations.findIndex((x) => x.user_id === inst.user_id && x.installation_id === inst.installation_id); if (i >= 0) db.github_installations[i] = inst; else db.github_installations.push(inst); });
    return;
  }
  await fetch(`${env.supabaseUrl}/rest/v1/github_installations?on_conflict=user_id,installation_id`, {
    method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal,resolution=merge-duplicates" },
    body: JSON.stringify(inst),
  });
}
export async function getInstallation(token: string, userId: string, installationId: number): Promise<GithubInstallation | null> {
  if (!isSupabaseConfigured()) return readDb().github_installations.find((i) => i.user_id === userId && i.installation_id === installationId && i.status === "connected") || null;
  const res = await fetch(`${env.supabaseUrl}/rest/v1/github_installations?${eq("user_id", userId)}&${eq("installation_id", installationId)}&select=*`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!res.ok) return null; const d = await res.json(); return d[0] || null;
}
export async function disconnectInstallation(token: string, userId: string, installationId: number) {
  if (!isSupabaseConfigured()) { updateDb((db) => { const i = db.github_installations.findIndex((x) => x.user_id === userId && x.installation_id === installationId); if (i >= 0) db.github_installations[i] = { ...db.github_installations[i], status: "disconnected", encrypted_access_token: null, updated_at: nowIso() }; }); return; }
  await fetch(`${env.supabaseUrl}/rest/v1/github_installations?${eq("user_id", userId)}&${eq("installation_id", installationId)}`, {
    method: "PATCH", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "disconnected", encrypted_access_token: null, updated_at: nowIso() }),
  });
}

// ---------- repositories (cache) ----------
export async function upsertRepository(token: string, repo: Repository) {
  if (!isSupabaseConfigured()) {
    updateDb((db) => { const i = db.repositories.findIndex((r) => r.user_id === repo.user_id && r.github_id === repo.github_id); if (i >= 0) db.repositories[i] = repo; else db.repositories.push(repo); });
    return;
  }
  await fetch(`${env.supabaseUrl}/rest/v1/repositories?on_conflict=user_id,github_id`, {
    method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal,resolution=merge-duplicates" },
    body: JSON.stringify(repo),
  }).catch(() => undefined);
}
export async function listCachedRepositories(token: string, userId: string, query?: string, lang?: string): Promise<Repository[]> {
  const db = readDb();
  let rows: Repository[] = isSupabaseConfigured()
    ? await (async () => {
        const params = [`${eq("user_id", userId)}`, "select=*", `order=${order("pushed_at", true)}`];
        if (query) params.push(`full_name.ilike.%${encodeURIComponent(query)}%`);
        if (lang) params.push(`${eq("language", lang)}`);
        const res = await fetch(`${env.supabaseUrl}/rest/v1/repositories?${params.join("&")}`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
        return res.ok ? res.json() : [];
      })()
    : db.repositories.filter((r) => r.user_id === userId);
  if (!isSupabaseConfigured()) {
    if (query) rows = rows.filter((r) => r.full_name.toLowerCase().includes(query.toLowerCase()));
    if (lang) rows = rows.filter((r) => r.language === lang);
  }
  return rows.sort((a, b) => (b.pushed_at || "").localeCompare(a.pushed_at || ""));
}

// ---------- inspections / findings ----------
export async function createInspection(token: string, insp: Inspection) {
  if (!isSupabaseConfigured()) { updateDb((db) => db.inspections.push(insp)); return; }
  await pg("inspections", token, { method: "POST", body: JSON.stringify(insp) });
}
export async function updateInspection(token: string, id: string, patch: Partial<Inspection>) {
  if (!isSupabaseConfigured()) { updateDb((db) => { const i = db.inspections.findIndex((x) => x.id === id); if (i >= 0) db.inspections[i] = { ...db.inspections[i], ...patch }; }); return; }
  await fetch(`${env.supabaseUrl}/rest/v1/inspections?${eq("id", id)}`, {
    method: "PATCH", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(patch),
  });
}
export async function addFindings(token: string, findings: Finding[]) {
  if (!findings.length) return;
  if (!isSupabaseConfigured()) { updateDb((db) => db.findings.push(...findings)); return; }
  await pg("inspection_findings", token, { method: "POST", body: JSON.stringify(findings) });
}
export async function listInspections(token: string, userId: string, limit = 50): Promise<Inspection[]> {
  if (!isSupabaseConfigured()) return readDb().inspections.filter((i) => i.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  const res = await fetch(`${env.supabaseUrl}/rest/v1/inspections?${eq("user_id", userId)}&select=*&order=created_at.desc&limit=${limit}`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  return res.ok ? res.json() : [];
}
export async function getInspectionWithFindings(token: string, userId: string, id: string): Promise<{ inspection: Inspection; findings: Finding[] } | null> {
  if (!isSupabaseConfigured()) {
    const db = readDb(); const inspection = db.inspections.find((i) => i.id === id && i.user_id === userId);
    if (!inspection) return null;
    return { inspection, findings: db.findings.filter((f) => f.inspection_id === id) };
  }
  const [r1, r2] = await Promise.all([
    fetch(`${env.supabaseUrl}/rest/v1/inspections?${eq("id", id)}&${eq("user_id", userId)}&select=*`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" }),
    fetch(`${env.supabaseUrl}/rest/v1/inspection_findings?${eq("inspection_id", id)}&${eq("user_id", userId)}&select=*&order=severity`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" }),
  ]);
  if (!r1.ok || !r2.ok) return null;
  const insp = (await r1.json())[0]; if (!insp) return null;
  return { inspection: insp, findings: await r2.json() };
}
export async function deleteInspection(token: string, userId: string, id: string) {
  if (!isSupabaseConfigured()) { updateDb((db) => { db.inspections = db.inspections.filter((i) => !(i.id === id && i.user_id === userId)); db.findings = db.findings.filter((f) => f.inspection_id !== id); }); return; }
  await fetch(`${env.supabaseUrl}/rest/v1/inspections?${eq("id", id)}&${eq("user_id", userId)}`, { method: "DELETE", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` } });
}
export async function countFindingsBySeverity(token: string, userId: string): Promise<Record<string, number>> {
  if (!isSupabaseConfigured()) {
    const done = new Set(readDb().inspections.filter((i) => i.user_id === userId && i.status === "completed").map((i) => i.id));
    const out: Record<string, number> = {};
    for (const f of readDb().findings.filter((x) => x.user_id === userId && done.has(x.inspection_id))) out[f.severity] = (out[f.severity] || 0) + 1;
    return out;
  }
  // PostgREST cannot aggregate cheaply here — fetch findings of completed inspections
  const res = await fetch(`${env.supabaseUrl}/rest/v1/inspection_findings?${eq("user_id", userId)}&select=severity,inspection_id`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return {};
  const out: Record<string, number> = {};
  for (const r of await res.json()) out[r.severity] = (out[r.severity] || 0) + 1;
  return out;
}

// ---------- discord ----------
export async function getDiscordIntegration(token: string, userId: string): Promise<DiscordIntegration | null> {
  if (!isSupabaseConfigured()) return readDb().discord_integrations.find((d) => d.user_id === userId) || null;
  const res = await fetch(`${env.supabaseUrl}/rest/v1/discord_integrations?${eq("user_id", userId)}&select=*`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return null; const d = await res.json(); return d[0] || null;
}
export async function saveDiscordIntegration(token: string, d: DiscordIntegration) {
  if (!isSupabaseConfigured()) {
    updateDb((db) => { const i = db.discord_integrations.findIndex((x) => x.user_id === d.user_id); if (i >= 0) db.discord_integrations[i] = d; else db.discord_integrations.push(d); }); return;
  }
  await fetch(`${env.supabaseUrl}/rest/v1/discord_integrations?on_conflict=user_id`, {
    method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal,resolution=merge-duplicates" }, body: JSON.stringify(d),
  });
}
export async function logNotification(token: string, log: NotificationLog) {
  if (!isSupabaseConfigured()) { updateDb((db) => db.notification_logs.push(log)); return; }
  await pg("notification_logs", token, { method: "POST", body: JSON.stringify(log) }).catch(() => undefined);
}

// ---------- reminders ----------
export async function listReminders(token: string, userId: string): Promise<Reminder[]> {
  if (!isSupabaseConfigured()) return readDb().reminders.filter((r) => r.user_id === userId).sort((a, b) => a.next_run_at.localeCompare(b.next_run_at));
  const res = await fetch(`${env.supabaseUrl}/rest/v1/reminders?${eq("user_id", userId)}&select=*&order=next_run_at.asc`, { headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  return res.ok ? res.json() : [];
}
export async function saveReminder(token: string, r: Reminder) {
  if (!isSupabaseConfigured()) { updateDb((db) => db.reminders.push(r)); return; }
  await pg("reminders", token, { method: "POST", body: JSON.stringify(r) });
}
export async function updateReminder(token: string, id: string, userId: string, patch: Partial<Reminder>) {
  if (!isSupabaseConfigured()) { updateDb((db) => { const i = db.reminders.findIndex((x) => x.id === id && x.user_id === userId); if (i >= 0) db.reminders[i] = { ...db.reminders[i], ...patch, updated_at: nowIso() }; }); return; }
  await fetch(`${env.supabaseUrl}/rest/v1/reminders?${eq("id", id)}&${eq("user_id", userId)}`, { method: "PATCH", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ ...patch, updated_at: nowIso() }) });
}
export async function deleteReminder(token: string, id: string, userId: string) {
  if (!isSupabaseConfigured()) { updateDb((db) => { db.reminders = db.reminders.filter((r) => !(r.id === id && r.user_id === userId)); }); return; }
  await fetch(`${env.supabaseUrl}/rest/v1/reminders?${eq("id", id)}&${eq("user_id", userId)}`, { method: "DELETE", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${token}` } });
}
export const newId = uid;
export const timestamp = nowIso;
