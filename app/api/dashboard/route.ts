import { json, guard, isResponse } from "@/lib/api";
import { listInspections, listInstallations, listCachedRepositories, listReminders, getDiscordIntegration, countFindingsBySeverity, getInspectionWithFindings } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  const [inspections, installations, repos, reminders, discord, severities] = await Promise.all([
    listInspections(g.session.token, g.session.user.id, 100).catch(() => []),
    listInstallations(g.session.token, g.session.user.id).catch(() => []),
    listCachedRepositories(g.session.token, g.session.user.id).catch(() => []),
    listReminders(g.session.token, g.session.user.id).catch(() => []),
    getDiscordIntegration(g.session.token, g.session.user.id).catch(() => null),
    countFindingsBySeverity(g.session.token, g.session.user.id).catch(() => ({})),
  ]);
  const completed = inspections.filter((i) => i.status === "completed");
  const latest = completed[0] || null;
  const latestDetail = latest ? await getInspectionWithFindings(g.session.token, g.session.user.id, latest.id).catch(() => null) : null;
  const scores = completed.filter((i) => typeof i.health_score === "number").map((i) => i.health_score as number);
  return json({
    stats: {
      totalRepositories: repos.length,
      totalInspections: inspections.length,
      completedInspections: completed.length,
      failedInspections: inspections.filter((i) => i.status === "failed").length,
      averageHealth: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    },
    github: { connected: installations.length > 0, installations: installations.map(({ encrypted_access_token: _t, ...r }) => r) },
    discord: {
      configured: Boolean(discord?.encrypted_webhook_url),
      enabled: Boolean(discord?.enabled),
      webhook_masked: discord?.webhook_masked || null,
      test_status: discord?.test_status || "never",
    },
    latestInspection: latest ? { ...latest, findings_count: latestDetail?.findings.length ?? 0 } : null,
    recentHistory: inspections.slice(0, 6),
    upcomingReminders: reminders.filter((r) => r.status === "active").slice(0, 5),
    severityCounts: severities,
    totalFindings: Object.values(severities).reduce((a, b) => a + b, 0),
  });
}
