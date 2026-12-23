import { json, guard, isResponse } from "@/lib/api";
import { listInspections, getInspectionWithFindings } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  const inspections = await listInspections(g.session.token, g.session.user.id, 100).catch(() => []);
  const rows = [];
  for (const insp of inspections) {
    const detail = await getInspectionWithFindings(g.session.token, g.session.user.id, insp.id).catch(() => null);
    rows.push({ ...insp, findings_count: detail?.findings.length ?? 0 });
  }
  return json({ history: rows });
}
