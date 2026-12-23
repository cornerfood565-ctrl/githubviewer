import { json } from "@/lib/api";
import { getSession, signOut } from "@/lib/auth";
export async function POST() {
  const s = await getSession().catch(() => null);
  await signOut(s || undefined);
  return json({ ok: true });
}
