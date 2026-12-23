import { json, guard, isResponse } from "@/lib/api";
import { isSupabaseConfigured, env } from "@/lib/env";
import { readDb } from "@/lib/localDb";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  if (isSupabaseConfigured()) {
    const res = await fetch(`${env.supabaseUrl}/rest/v1/notification_logs?user_id=eq.${g.session.user.id}&select=*&order=created_at.desc&limit=50`, {
      headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${g.session.token}` }, cache: "no-store",
    });
    return json({ logs: res.ok ? await res.json() : [] });
  }
  return json({ logs: readDb().notification_logs.filter((l) => l.user_id === g.session.user.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50) });
}
