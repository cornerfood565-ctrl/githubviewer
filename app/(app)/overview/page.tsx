"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON } from "@/lib/client";
import { Button, Card, CardHeader, EmptyState, HealthScore, PageHeader, SeverityBadge, Spinner, StatusBadge, fmtDate, fmtDuration } from "@/components/ui";

export default function OverviewPage() {
  const { loading } = useRequireAuth();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { getJSON("/api/dashboard").then(setData).catch((e) => setError(e.message)); }, []);
  if (loading || !data) return loading ? <Spinner /> : <p className="text-zinc-400">Loading dashboard…</p>;
  if (error) return <p className="text-red-300">{error}</p>;
  const s = data.stats;
  const sev = data.severityCounts || {};
  const cards = [
    { label: "Connected repositories", value: s.totalRepositories, href: "/projects" },
    { label: "Manual inspections", value: s.totalInspections, href: "/history" },
    { label: "Total findings", value: data.totalFindings, href: "/reports" },
    { label: "Average health", value: s.averageHealth ?? "—", href: "/reports" },
  ];
  return (
    <div>
      <PageHeader title="Overview" sub="Real records from your account — nothing here is seeded or estimated." action={<Button href="/inspector">Inspect Project</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg border border-line bg-panel p-5 transition hover:bg-panel2">
            <p className="text-xs uppercase tracking-wider text-zinc-500">{c.label}</p>
            <p className="mt-2 text-3xl font-semibold">{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div><p className="text-xs uppercase tracking-wider text-zinc-500">Project health</p><p className="mt-1 text-sm text-zinc-400">{data.latestInspection ? `Latest: ${data.latestInspection.repo_full_name}` : "No completed inspections yet"}</p></div>
            <HealthScore score={data.latestInspection?.health_score ?? s.averageHealth} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <SeverityBadge severity="critical" /> <span className="text-sm text-zinc-300">{sev.critical || 0}</span>
            <SeverityBadge severity="high" /> <span className="text-sm text-zinc-300">{sev.high || 0}</span>
            <SeverityBadge severity="medium" /> <span className="text-sm text-zinc-300">{sev.medium || 0}</span>
            <SeverityBadge severity="low" /> <span className="text-sm text-zinc-300">{sev.low || 0}</span>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-zinc-500">Connection status</p>
          <div className="mt-4 space-y-3 text-sm">
            <p className="flex items-center justify-between"><span className="text-zinc-400">GitHub</span><span className={data.github.connected ? "text-emerald-300" : "text-zinc-400"}>{data.github.connected ? "Connected" : "Not connected"}</span></p>
            <p className="flex items-center justify-between"><span className="text-zinc-400">Discord</span><span className={data.discord.configured ? "text-emerald-300" : "text-zinc-400"}>{data.discord.configured ? (data.discord.enabled ? "Enabled" : "Configured, disabled") : "Not configured"}</span></p>
            {data.discord.webhook_masked && <p className="truncate font-mono text-xs text-zinc-500">{data.discord.webhook_masked}</p>}
          </div>
          <div className="mt-4 flex gap-2"><Button variant="ghost" href="/projects">GitHub</Button><Button variant="ghost" href="/discord">Discord</Button></div>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-zinc-500">Latest inspection</p>
          {data.latestInspection ? (
            <div className="mt-3 text-sm">
              <p className="font-medium text-white">{data.latestInspection.repo_full_name}</p>
              <p className="mt-1 text-zinc-400">{fmtDate(data.latestInspection.completed_at || data.latestInspection.created_at)} · {data.latestInspection.findings_count} findings · {fmtDuration(data.latestInspection.duration_ms)}</p>
              <Link href={`/reports/${data.latestInspection.id}`} className="mt-3 inline-block text-white underline">Open report →</Link>
            </div>
          ) : <p className="mt-3 text-sm text-zinc-400">Run a manual inspection to generate your first report.</p>}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent inspection history" sub="Most recent first" />
          {data.recentHistory.length === 0 ? (
            <div className="p-5"><EmptyState title="No inspections yet" body="Inspections only run when you click Inspect Project. No scans happen in the background." action={<Button href="/inspector">Inspect Project</Button>} /></div>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentHistory.map((h: any) => (
                <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <span className="font-medium">{h.repo_full_name}</span>
                  <StatusBadge status={h.status} />
                  <span className="text-zinc-500">{h.health_score ?? "—"}/100</span>
                  <span className="ml-auto text-zinc-500">{fmtDate(h.created_at)}</span>
                  {h.status === "completed" && <Link href={`/reports/${h.id}`} className="text-white underline">View</Link>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Upcoming reminders" sub="Delivered to Discord by scheduled cron" />
          {data.upcomingReminders.length === 0 ? (
            <div className="p-5"><EmptyState title="No upcoming reminders" body="Create a reminder and it will be delivered to your Discord webhook when due." action={<Button href="/reminders">New reminder</Button>} /></div>
          ) : (
            <ul className="divide-y divide-line">
              {data.upcomingReminders.map((r: any) => (
                <li key={r.id} className="px-5 py-3 text-sm"><p className="font-medium">{r.title}</p><p className="text-zinc-500">{fmtDate(r.next_run_at)} · {r.timezone} · {r.frequency}</p></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
