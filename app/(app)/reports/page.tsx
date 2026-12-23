"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, api } from "@/lib/client";
import { Button, Card, EmptyState, HealthScore, PageHeader, SeverityBadge, Spinner, fmtDate } from "@/components/ui";

export default function ReportsPage() {
  const { loading } = useRequireAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const [deleting, setDeleting] = useState("");

  async function load() { try { setReports((await getJSON("/api/reports")).reports || []); } catch (e) { setError(e instanceof Error ? e.message : "Failed to load reports."); } }
  useEffect(() => { load(); }, []);
  async function remove(id: string) {
    if (!confirm("Delete this report and all its findings? This cannot be undone.")) return;
    setDeleting(id);
    try { await api(`/api/reports/${id}`, { method: "DELETE" }); await load(); } catch {}
    finally { setDeleting(""); }
  }
  function exportReport(r: any, format: "json" | "md") {
    let blob: Blob; let name = `${r.repo_full_name.replace("/", "-")}-${r.id.slice(0, 8)}`;
    if (format === "json") { blob = new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }); name += ".json"; }
    else {
      const md = [`# Inspection Report — ${r.repo_full_name}`, `Date: ${fmtDate(r.generated_at)}`, `Health score: ${r.health_score}/100`, "", "## Summary", ...(Object.entries(r.summary || {}).map(([k, v]) => `- **${k}**: ${v}`)), "", "## Findings", ...(r.findings || []).map((f: any) => `### [${f.severity}] ${f.title}\n- File: ${f.file_path || "—"}${f.line_start ? `:${f.line_start}` : ""}\n- Category: ${f.category} · Confidence: ${f.confidence}% (suspected, not verified)\n- ${f.explanation}\n- Why it matters: ${f.why_it_matters}\n- Suggested solution: ${f.suggested_solution}`)].join("\n\n");
      blob = new Blob([md], { type: "text/markdown" }); name += ".md";
    }
    const url = URL.createObjectURL(blob); const aEl = document.createElement("a"); aEl.href = url; aEl.download = name; aEl.click(); URL.revokeObjectURL(url);
  }
  const first = reports.find((r) => r.id === a); const second = reports.find((r) => r.id === b);
  function counts(r: any) { const o: Record<string, number> = {}; for (const f of r.findings || []) o[f.severity] = (o[f.severity] || 0) + 1; return o; }

  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Inspection Reports" sub="Every completed inspection, with severity-grouped findings." action={<Button href="/inspector">New inspection</Button>} />
      {error && <p className="mb-4 text-red-300">{error}</p>}
      {reports.length === 0 ? (
        <EmptyState title="No reports yet" body="Reports appear here after a manual inspection completes. Failed inspections are shown in Inspection History." action={<Button href="/inspector">Inspect Project</Button>} />
      ) : (
        <>
          <Card className="mb-4 p-5">
            <h2 className="text-sm font-semibold">Compare two reports</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              <select value={a} onChange={(e) => setA(e.target.value)} className="rounded-md border border-line bg-black px-3 py-2 text-sm"><option value="">Select first…</option>{reports.map((r) => <option key={r.id} value={r.id}>{r.repo_full_name} · {fmtDate(r.generated_at)}</option>)}</select>
              <select value={b} onChange={(e) => setB(e.target.value)} className="rounded-md border border-line bg-black px-3 py-2 text-sm"><option value="">Select second…</option>{reports.map((r) => <option key={r.id} value={r.id}>{r.repo_full_name} · {fmtDate(r.generated_at)}</option>)}</select>
            </div>
            {first && second && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[first, second].map((r, i) => (
                  <div key={r.id} className="rounded-md border border-line p-4 text-sm">
                    <p className="font-medium">{i === 0 ? "A" : "B"} · {r.repo_full_name} · {r.health_score}/100</p>
                    <p className="mt-1 text-zinc-400">{(r.findings || []).length} findings — critical {counts(r).critical || 0}, high {counts(r).high || 0}, medium {counts(r).medium || 0}, low {counts(r).low || 0}</p>
                  </div>
                ))}
                <p className="text-sm text-zinc-400 sm:col-span-2">Health delta: {((second.health_score || 0) - (first.health_score || 0)) >= 0 ? "+" : ""}{(second.health_score || 0) - (first.health_score || 0)} points from A to B. Finding counts are compared above — open each report for file-level detail.</p>
              </div>
            )}
          </Card>

          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id} className="p-5">
                <div className="flex flex-wrap items-center gap-4">
                  <HealthScore score={r.health_score} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/reports/${r.id}`} className="font-medium text-white hover:underline">{r.repo_full_name}</Link>
                    <p className="text-sm text-zinc-500">{fmtDate(r.generated_at)} · {r.files_analyzed} files · {r.findings.length} findings · branch {r.branch}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(["critical", "high", "medium", "low"] as const).map((s) => counts(r)[s] ? <span key={s} className="flex items-center gap-1"><SeverityBadge severity={s} /><span className="text-xs text-zinc-400">{counts(r)[s]}</span></span> : null)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" href={`/reports/${r.id}`}>Open</Button>
                    <Button variant="ghost" onClick={() => exportReport(r, "json")}>Export JSON</Button>
                    <Button variant="ghost" onClick={() => exportReport(r, "md")}>Export Markdown</Button>
                    <Button variant="danger" disabled={deleting === r.id} onClick={() => remove(r.id)}>{deleting === r.id ? "Deleting…" : "Delete"}</Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
