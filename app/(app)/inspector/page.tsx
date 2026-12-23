"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, HealthScore, Input, Label, PageHeader, SeverityBadge, Spinner, SuccessBanner, categoryLabels, fmtDate } from "@/components/ui";

const STEPS = ["Verifying repository access", "Fetching repository tree", "Filtering source files", "Preparing context chunks", "Analyzing with Groq", "Saving report"];

function InspectorInner() {
  const { loading } = useRequireAuth();
  const params = useSearchParams();
  const router = useRouter();
  const [config, setConfig] = useState<any>(null);
  const [installations, setInstallations] = useState<any[]>([]);
  const [repos, setRepos] = useState<any[]>([]);
  const [repo, setRepo] = useState(params.get("repo") || "");
  const [branch, setBranch] = useState("");
  const [installationId, setInstallationId] = useState<number | "">("");
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    getJSON("/api/config").then(setConfig).catch(() => {});
    getJSON("/api/github/installations").then((d) => setInstallations(d.installations || [])).catch(() => {});
    getJSON("/api/github/repos").then((d) => setRepos(d.repositories || [])).catch(() => {});
  }, []);
  useEffect(() => { if (params.get("repo")) setRepo(params.get("repo") || ""); }, [params]);

  async function inspect() {
    setError(""); setResult(null);
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo.trim())) { setError("Enter a repository as owner/repository."); return; }
    setRunning(true); setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 900);
    try {
      const data = await postJSON("/api/inspect", {
        repoFullName: repo.trim(), branch: branch.trim() || undefined,
        installationId: installationId || undefined,
      });
      clearInterval(timer); setResult(data);
    } catch (e) { clearInterval(timer); setError(e instanceof Error ? e.message : "Inspection failed."); }
    finally { setRunning(false); }
  }

  if (loading) return <Spinner />;
  const selected = repos.find((r) => r.full_name === repo);
  return (
    <div>
      <PageHeader title="AI Inspector" sub="Manual only. Nothing is inspected until you press Inspect Project." />
      {error && <ErrorBanner message={error} />}
      {!config?.groqConfigured && (
        <Card className="mb-4 p-5"><h2 className="text-sm font-semibold">Groq is not configured</h2><p className="mt-2 text-sm text-zinc-400">Set <span className="font-mono">GROQ_API_KEY</span> on the server. The inspector will return a clear error instead of fabricating findings.</p></Card>
      )}
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Repository (owner/name)</Label>
            <Input list="known-repos" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="octocat/Hello-World" />
            <datalist id="known-repos">{repos.map((r) => <option key={r.github_id} value={r.full_name} />)}</datalist>
            <p className="mt-1 text-xs text-zinc-500">{selected ? `Default branch ${selected.default_branch} · ${selected.language || "unknown language"}` : "Public repos work without an installation. Private repos need one."}</p>
          </div>
          <div>
            <Label>Branch (optional)</Label>
            <Input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder={selected?.default_branch || "Leave blank for default"} />
          </div>
          <div className="sm:col-span-2">
            <Label>GitHub installation (required for private repos)</Label>
            <select value={installationId} onChange={(e) => setInstallationId(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-md border border-line bg-black px-3 py-2 text-sm">
              <option value="">Public repository — no installation</option>
              {installations.map((i) => <option key={i.installation_id} value={i.installation_id}>{i.account_login} (installation {i.installation_id})</option>)}
            </select>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button onClick={inspect} disabled={running || !repo.trim()} className="px-6 py-2.5">
            {running ? "Inspecting…" : "Inspect Project"}
          </Button>
          <p className="text-xs text-zinc-500">Filters binaries, secrets, lockfiles and build output · chunks context · never executes repo code.</p>
        </div>
        {running && (
          <div className="mt-5 rounded-md border border-line bg-black px-4 py-3">
            <p className="text-sm font-medium text-white">{STEPS[step]}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded bg-zinc-800"><div className="h-full animate-pulse bg-white" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
            <p className="mt-2 text-xs text-zinc-500">Progress is indicative — the server runs the pipeline end to end before returning results.</p>
          </div>
        )}
      </Card>

      {result && (
        <div className="mt-4 animate-fadein">
          <SuccessBanner message={`Inspection complete for ${result.inspection.repo_full_name}. ${result.findings.length} finding(s) across ${result.inspection.files_analyzed} file(s).`} />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="flex flex-col items-center p-6">
              <HealthScore score={result.inspection.health_score} size="lg" />
              <p className="mt-2 text-sm text-zinc-400">{fmtDate(new Date().toISOString())}</p>
              <Button className="mt-4 w-full" href={`/reports/${result.inspection.id}`}>Open full report</Button>
            </Card>
            <Card className="lg:col-span-2 p-5">
              <h2 className="text-sm font-semibold">Summary</h2>
              {Object.entries(result.summary || {}).map(([k, v]) => (
                <div key={k} className="mt-3 border-t border-line pt-3 first:border-0 first:pt-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{categoryLabels[k] || k}</p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-300">{String(v)}</p>
                </div>
              ))}
            </Card>
          </div>
          <div className="mt-4 space-y-3">
            {result.findings.map((f: any) => (
              <Card key={f.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2"><SeverityBadge severity={f.severity} /><span className="text-xs text-zinc-500">{categoryLabels[f.category] || f.category}</span><span className="text-xs text-zinc-500">Confidence {f.confidence}% · suspected, not verified</span></div>
                <h3 className="mt-2 font-medium">{f.title}</h3>
                {f.file_path && <p className="mt-1 font-mono text-xs text-zinc-400">{f.file_path}{f.line_start ? `:${f.line_start}${f.line_end ? `–${f.line_end}` : ""}` : ""}</p>}
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{f.explanation}</p>
                {f.suggested_solution && <p className="mt-2 text-sm text-zinc-400"><span className="font-medium text-zinc-200">Suggested solution:</span> {f.suggested_solution}</p>}
              </Card>
            ))}
            {result.findings.length === 0 && <Card className="p-5 text-sm text-zinc-400">No findings passed the confidence threshold in the sampled files. This is not a guarantee the project is bug-free.</Card>}
          </div>
        </div>
      )}
    </div>
  );
}
export default function InspectorPage() { return <Suspense><InspectorInner /></Suspense>; }
