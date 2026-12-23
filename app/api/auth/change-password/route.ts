import { json, err, guard, isResponse, validatePassword } from "@/lib/api";
import { changePassword } from "@/lib/auth";
export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const next = validatePassword(body.newPassword);
  if (!body.currentPassword || typeof body.currentPassword !== "string") return err("Current password is required.");
  if (!next) return err("New password must be at least 8 characters.");
  try { await changePassword(g.session, body.currentPassword, next); return json({ ok: true }); }
  catch (e) { return err(e instanceof Error ? e.message : "Failed to change password.", 400); }
}
