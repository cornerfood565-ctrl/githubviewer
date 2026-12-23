import { json, err, validateEmail, validatePassword } from "@/lib/api";
import { signIn } from "@/lib/auth";
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = validateEmail(body.email); const password = validatePassword(body.password);
  if (!email || !password) return err("Email and password are required.");
  try { const s = await signIn(email, password); return json({ user: s.user }); }
  catch (e) { return err(e instanceof Error ? e.message : "Sign in failed.", 401); }
}
