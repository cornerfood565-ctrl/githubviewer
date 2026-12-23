import { json, err, validateEmail, validatePassword } from "@/lib/api";
import { signUp } from "@/lib/auth";
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = validateEmail(body.email); const password = validatePassword(body.password);
  if (!email) return err("A valid email address is required.");
  if (!password) return err("Password must be at least 8 characters.");
  try {
    const result: any = await signUp(email, password);
    if (result.pendingConfirmation) return json({ message: "Account created. Check your inbox to confirm your email, then sign in." }, 201);
    return json({ user: result.user }, 201);
  } catch (e) { return err(e instanceof Error ? e.message : "Sign up failed.", 400); }
}
