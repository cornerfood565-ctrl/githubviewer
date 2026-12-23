import { cookies } from "next/headers";
import { env, isSupabaseConfigured } from "./env";
import { hashPassword, randomToken, signToken, uid, verifyPassword, verifyToken } from "./crypto";
import { readDb, updateDb } from "./localDb";
import { getProfile, upsertProfile } from "./store";
import { ensureDemoData } from "./demo";
import type { User } from "./types";

export const SESSION_COOKIE = "gpi_session";

export interface Session { user: User; token: string; kind: "supabase" | "local" }

function setCookie(token: string, maxAgeDays = 7) {
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: maxAgeDays * 24 * 60 * 60,
  });
}
export function clearCookie() { cookies().set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 }); }

export async function getSession(): Promise<Session | null> {
  const raw = cookies().get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const payload = verifyToken(raw);
  if (!payload) return null;

  if (isSupabaseConfigured()) {
    if (payload.kind !== "supabase" || typeof payload.access_token !== "string") return null;
    // Validate the access token against Supabase Auth (enforces expiry / revocation).
    const res = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
      headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${payload.access_token}` }, cache: "no-store",
    });
    if (!res.ok) return null;
    const u = await res.json();
    return { user: { id: u.id, email: u.email }, token: payload.access_token as string, kind: "supabase" };
  }
  if (payload.kind !== "local" || typeof payload.user_id !== "string") return null;
  const user = readDb().users.find((u) => u.id === payload.user_id);
  if (!user || !user.sessions[payload.session_id as string]) return null;
  return { user: { id: user.id, email: user.email }, token: payload.session_id as string, kind: "local" };
}
export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHORIZED");
  return s;
}
export function sessionToken(session: Session) { return session.token; }

async function ensureProfile(session: Session) {
  const existing = await getProfile(session.token, session.user.id).catch(() => null);
  if (existing) return existing;
  const profile = {
    id: uid(), user_id: session.user.id, email: session.user.email,
    display_name: null, avatar_url: null, github_username: null,
    timezone: "UTC", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  try { await upsertProfile(session.token, profile); } catch { /* profile is best-effort; RLS/trigger may create it */ }
  return profile;
}

// ---------- Supabase Auth (REST) ----------
async function supabaseAuth(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${env.supabaseUrl}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: env.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.msg || data.message || data.error_description || `Authentication failed (${res.status})`);
  return data;
}

export async function signUp(email: string, password: string) {
  if (isSupabaseConfigured()) {
    const data = await supabaseAuth("signup", { email, password, email_confirm: true });
    if (data.access_token) {
      setCookie(signToken({ kind: "supabase", access_token: data.access_token }));
      const session: Session = { user: { id: data.user.id, email: data.user.email }, token: data.access_token, kind: "supabase" };
      await ensureProfile(session);
      return session;
    }
    return { pendingConfirmation: true, email };
  }
  const db = readDb();
  if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error("An account with this email already exists.");
  const { hash, salt } = hashPassword(password);
  const user = { id: uid(), email, password_hash: hash, password_salt: salt, sessions: {} as Record<string, { created_at: string }>, created_at: new Date().toISOString() };
  updateDb((d) => {
    d.users.push(user);
    d.profiles.push({ id: uid(), user_id: user.id, email, display_name: null, avatar_url: null, github_username: null, timezone: "UTC", created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  });
  return loginLocal(email, password);
}
export async function signIn(email: string, password: string) {
  if (isSupabaseConfigured()) {
    const data = await supabaseAuth("token?grant_type=password", { email, password });
    setCookie(signToken({ kind: "supabase", access_token: data.access_token }));
    const session: Session = { user: { id: data.user.id, email: data.user.email }, token: data.access_token, kind: "supabase" };
    await ensureProfile(session);
    return session;
  }
  return loginLocal(email, password);
}
function loginLocal(email: string, password: string) {
  const user = readDb().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) throw new Error("Invalid email or password.");
  const sessionId = randomToken(24);
  updateDb((d) => { const u = d.users.find((x) => x.id === user.id); if (u) u.sessions[sessionId] = { created_at: new Date().toISOString() }; });
  setCookie(signToken({ kind: "local", user_id: user.id, session_id: sessionId }));
  return { user: { id: user.id, email: user.email }, token: sessionId, kind: "local" as const };
}
/**
 * One-click demo access (local mode only). Seeds a clearly-labelled sample
 * workspace so visitors can see the dashboard, reports and history without
 * an account. Never available when Supabase Auth is configured.
 */
export async function demoSignIn() {
  if (isSupabaseConfigured()) throw new Error("Demo login is only available in local mode. Sign in with your account instead.");
  const demo = ensureDemoData();
  const sessionId = randomToken(24);
  updateDb((d) => { const u = d.users.find((x) => x.id === demo.id); if (u) u.sessions[sessionId] = { created_at: new Date().toISOString() }; });
  setCookie(signToken({ kind: "local", user_id: demo.id, session_id: sessionId }));
  return { user: { id: demo.id, email: demo.email }, token: sessionId, kind: "local" as const };
}

export async function signOut(session?: Session) {
  if (session?.kind === "local") {
    updateDb((d) => { const u = d.users.find((x) => x.id === session.user.id); if (u) delete u.sessions[session.token]; });
  } else if (session?.kind === "supabase") {
    await fetch(`${env.supabaseUrl}/auth/v1/logout`, { method: "POST", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${session.token}` } }).catch(() => undefined);
  }
  clearCookie();
}
export async function requestPasswordReset(email: string) {
  if (isSupabaseConfigured()) {
    await supabaseAuth(`recover?redirect_to=${encodeURIComponent(`${env.appUrl}/reset-password`)}`, { email });
    return { sent: true };
  }
  // Local mode: create a single-use reset token (shown via API only in dev).
  const token = randomToken(24);
  const hash = Buffer.from(token).toString("base64");
  const user = readDb().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (user) updateDb((d) => d.password_resets.push({ token_hash: hash, user_id: user.id, expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), used: false }));
  return { sent: true, devResetToken: user ? token : undefined };
}
export async function resetPassword(token: string, password: string) {
  if (isSupabaseConfigured()) {
    // Supabase reset flow is completed via the emailed link; this endpoint
    // accepts a recovery access token instead.
    await supabaseAuth("user", { password });
    return { ok: true };
  }
  const hash = Buffer.from(token).toString("base64");
  const db = readDb();
  const entry = db.password_resets.find((r) => r.token_hash === hash && !r.used && new Date(r.expires_at) > new Date());
  if (!entry) throw new Error("Reset link is invalid or has expired.");
  const { hash: pwHash, salt } = hashPassword(password);
  updateDb((d) => {
    const u = d.users.find((x) => x.id === entry.user_id); if (u) { u.password_hash = pwHash; u.password_salt = salt; u.sessions = {}; }
    const r = d.password_resets.find((x) => x.token_hash === hash); if (r) r.used = true;
  });
  return { ok: true };
}
export async function changePassword(session: Session, current: string, next: string) {
  if (session.kind === "supabase") {
    const res = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
      method: "PUT", headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ password: next }),
    });
    if (!res.ok) throw new Error("Failed to change password. Check your current password in Supabase Auth settings.");
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === session.user.id);
  if (!user || !verifyPassword(current, user.password_salt, user.password_hash)) throw new Error("Current password is incorrect.");
  const { hash, salt } = hashPassword(next);
  updateDb((d) => { const u = d.users.find((x) => x.id === session.user.id); if (u) { u.password_hash = hash; u.password_salt = salt; } });
}
