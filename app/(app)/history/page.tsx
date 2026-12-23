"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON } from "@/lib/client";
import { Button, EmptyState, PageHeader, Spinner, StatusBadge, fmtDate, fmtDuration } from "@/components/ui";

export default function HistoryPage() {
  const { loading } = useRequireAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  useEffect(() => { getJSON("/api/history").then((d) => setRows(d.history || [])).catch(() => setRows([])); }, []);
  const visible = rows.filter((r) => filter === "all" || r.status === filter);
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Inspection History" sub="Every manual inspection, including failed runs." action={<Button href="/inspector">New inspection</Button>} />
      <div className="mb-4 flex gap-2">
        {["all", "completed", "failed", "running"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-md border px-3 py-1.5 text-sm capitalize ${filter === s ? "border-white bg-white text-black" : "border-line text-zinc-300 hover:bg-panel2"}`}>{s}</button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No inspections yet" body="Your inspection history will appear here after you run a manual inspection." action={<Button href="/inspector">Inspect Project</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState title="No inspections match this filter" body="Try a different status filter." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-panel text-xs uppercase tracking-wider text-zinc-500">
              <tr><th className="px-5 py-3 font-medium">Repository</th><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Score</th><th className="px-5 py-3 font-medium">Findings</th><th className="px-5 py-3 font-medium">Duration</th><th className="px-5 py-3 font-medium">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-line bg-panel">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-panel2">
                  <td className="px-5 py-3 font-medium">{r.repo_full_name}<span className="block font-mono text-xs text-zinc-500">{r.branch || "—"}</span></td>
                  <td className="px-5 py-3 text-zinc-400">{fmtDate(r.completed_at || r.created_at)}</td>
                  <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3 text-zinc-300">{r.health_score ?? "—"}</td>
                  <td className="px-5 py-3 text-zinc-300">{r.findings_count}</td>
                  <td className="px-5 py-3 text-zinc-400">{fmtDuration(r.duration_ms)}</td>
                  <td className="px-5 py-3">{r.status === "completed" ? <Link href={`/reports/${r.id}`} className="text-white underline">Open report</Link> : r.error ? <span className="max-w-[220px] truncate text-red-300" title={r.error}>{r.error}</span> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
