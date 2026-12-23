import { json, err, validatePassword } from "@/lib/api";
import { resetPassword } from "@/lib/auth";
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const password = validatePassword(body.password);
  if (!body.token || typeof body.token !== "string") return err("Reset token is required.");
  if (!password) return err("Password must be at least 8 characters.");
  try { await resetPassword(body.token, password); return json({ ok: true }); }
  catch (e) { return err(e instanceof Error ? e.message : "Reset failed.", 400); }
}
