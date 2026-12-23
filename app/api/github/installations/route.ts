import { json, guard, isResponse } from "@/lib/api";
import { listInstallations } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  const rows = await listInstallations(g.session.token, g.session.user.id).catch(() => []);
  // Strip encrypted tokens from any response.
  return json({ installations: rows.map(({ encrypted_access_token: _t, ...rest }) => rest) });
}
