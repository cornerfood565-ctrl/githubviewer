import { json, err, guard, isResponse } from "@/lib/api";
import { getProfile, upsertProfile } from "@/lib/store";
import { nowIso } from "@/lib/crypto";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  return json({ profile: await getProfile(g.session.token, g.session.user.id).catch(() => null) });
}
export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const existing = await getProfile(g.session.token, g.session.user.id).catch(() => null);
  if (!existing) return err("Profile not found.", 404);
  const displayName = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 80) || null : existing.display_name;
  const timezone = typeof body.timezone === "string" && body.timezone ? body.timezone : existing.timezone;
  const updated = { ...existing, display_name: displayName, timezone, updated_at: nowIso() };
  await upsertProfile(g.session.token, updated);
  return json({ profile: updated });
}
