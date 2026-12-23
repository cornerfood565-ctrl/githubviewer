import { json } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { getProfile } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  const s = await getSession().catch(() => null);
  if (!s) return json({ user: null }, 401);
  const profile = await getProfile(s.token, s.user.id).catch(() => null);
  return json({ user: s.user, profile });
}
