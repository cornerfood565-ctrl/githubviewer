import { json, guard, isResponse } from "@/lib/api";
import { listInspections, getInspectionWithFindings } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  const inspections = await listInspections(g.session.token, g.session.user.id, 50).catch(() => []);
  const reports = [];
  for (const insp of inspections.filter((i) => i.status === "completed")) {
    const detail = await getInspectionWithFindings(g.session.token, g.session.user.id, insp.id).catch(() => null);
    if (!detail) continue;
    reports.push({
      id: insp.id, inspection_id: insp.id, repo_full_name: insp.repo_full_name, branch: insp.branch,
      health_score: insp.health_score, generated_at: insp.completed_at || insp.created_at,
      findings: detail.findings, summary: insp.summary, files_analyzed: insp.files_analyzed,
    });
  }
  return json({ reports });
}
