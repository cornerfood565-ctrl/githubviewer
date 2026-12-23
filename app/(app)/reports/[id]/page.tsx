"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, api } from "@/lib/client";
import { Button, Card, ErrorBanner, HealthScore, PageHeader, SeverityBadge, Spinner, StatusBadge, categoryLabels, fmtDate, fmtDuration } from "@/components/ui";

const ORDER = ["critical", "high", "medium", "low"] as const;
export default function ReportDetailPage() {
  const { loading } = useRequireAuth();
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getJSON(`/api/reports/${id}`).then((d) => setReport(d.report)).catch((e) => setError(e instanceof Error ? e.message : "Report not found."));
  }, [id]);
  if (loading) return <Spinner />;
  if (error) return <div><ErrorBanner message={error} /><Link href="/reports" className="text-white underline">Back to reports</Link></div>;
  if (!report) return <Spinner />;
  const findings: any[] = report.findings || [];
  const bySev = (s: string) => findings.filter((f) => f.severity === s);
  async function remove() {
    if (!confirm("Delete this report?")) return;
    await api(`/api/reports/${id}`, { method: "DELETE" }).catch(() => {});
    window.location.href = "/reports";
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `report-${id.slice(0, 8)}.json`; a.click(); URL.revokeObjectURL(url);
  }
  return (
    <div>
      <PageHeader title={report.repo_full_name} sub={`Inspected ${fmtDate(report.completed_at || report.created_at)} · branch ${report.branch} · ${report.files_analyzed} files analyzed · ${fmtDuration(report.duration_ms)}`} action={
        <div className="flex gap-2"><Button variant="ghost" onClick={exportJson}>Export JSON</Button><Button variant="danger" onClick={remove}>Delete report</Button></div>
      } />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-6">
          <HealthScore score={report.health_score} size="lg" />
          <p className="mt-3 text-sm text-zinc-400">Computed from severity counts (critical −25, high −12, medium −5, low −1.5), not invented by the model.</p>
          <div className="mt-4 w-full space-y-2 text-sm">
            <p className="flex justify-between"><span className="text-zinc-400">Status</span><StatusBadge status={report.status} /></p>
            <p className="flex justify-between"><span className="text-zinc-400">Model</span><span className="font-mono text-xs">{report.model || "—"}</span></p>
            <p className="flex justify-between"><span className="text-zinc-400">Findings</span><span>{findings.length}</span></p>
          </div>
        </Card>
        <Card className="lg:col-span-2 p-5">
          <h2 className="text-sm font-semibold">Summaries</h2>
          {Object.entries(report.summary || {}).map(([k, v]) => (
            <div key={k} className="mt-3 border-t border-line pt-3 first:border-0 first:pt-0">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{categoryLabels[k] || k}</p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">{String(v)}</p>
            </div>
          ))}
          {(!report.summary || !Object.keys(report.summary).length) && <p className="mt-3 text-sm text-zinc-400">No summary was returned for this inspection.</p>}
        </Card>
      </div>

      <p className="mt-6 text-sm text-zinc-500">All findings below are <strong className="text-zinc-300">AI suspicions, not verified facts</strong>. Line numbers are only shown when the model cited them; secrets are redacted.</p>
      {ORDER.map((sev) => bySev(sev).length ? (
        <section key={sev} className="mt-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider"><SeverityBadge severity={sev} /> {sev} priority ({bySev(sev).length})</h2>
          <div className="space-y-3">
            {bySev(sev).map((f: any) => (
              <Card key={f.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span>{categoryLabels[f.category] || f.category}</span><span>·</span><span>Confidence {f.confidence}%</span><span>·</span><span>Not verified</span>
                </div>
                <h3 className="mt-2 font-medium text-white">{f.title}</h3>
                {f.file_path && <p className="mt-1 font-mono text-xs text-zinc-400">{f.file_path}{f.line_start ? `:${f.line_start}${f.line_end ? `–${f.line_end}` : ""}` : ""}</p>}
                <p className="mt-3 text-sm leading-relaxed text-zinc-300"><span className="font-medium text-zinc-100">Explanation. </span>{f.explanation}</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400"><span className="font-medium text-zinc-200">Why it matters. </span>{f.why_it_matters}</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400"><span className="font-medium text-zinc-200">Suggested solution. </span>{f.suggested_solution}</p>
              </Card>
            ))}
          </div>
        </section>
      ) : null)}
      {findings.length === 0 && <Card className="mt-4 p-5 text-sm text-zinc-400">No findings passed the confidence threshold.</Card>}
    </div>
  );
}
