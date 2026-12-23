import { json, err, guard, isResponse } from "@/lib/api";
import { disconnectInstallation } from "@/lib/store";
export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  if (!Number.isInteger(body.installationId)) return err("installationId is required.");
  await disconnectInstallation(g.session.token, g.session.user.id, body.installationId);
  return json({ ok: true });
}
