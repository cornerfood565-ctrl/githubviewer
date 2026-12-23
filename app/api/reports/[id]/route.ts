import { json, err, guard, isResponse } from "@/lib/api";
import { getInspectionWithFindings, deleteInspection } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const g = await guard(); if (isResponse(g)) return g;
  const detail = await getInspectionWithFindings(g.session.token, g.session.user.id, params.id).catch(() => null);
  if (!detail) return err("Report not found.", 404);
  return json({ report: { ...detail.inspection, findings: detail.findings } });
}
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const g = await guard(); if (isResponse(g)) return g;
  await deleteInspection(g.session.token, g.session.user.id, params.id);
  return json({ ok: true });
}
