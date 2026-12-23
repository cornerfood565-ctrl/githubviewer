import { json, err, validateEmail } from "@/lib/api";
import { requestPasswordReset } from "@/lib/auth";
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = validateEmail(body.email);
  if (!email) return err("A valid email address is required.");
  const result: any = await requestPasswordReset(email).catch(() => ({ sent: true }));
  return json({ message: "If an account exists for that email, a reset link has been sent.", ...(result.devResetToken ? { devResetToken: result.devResetToken } : {}) });
}
