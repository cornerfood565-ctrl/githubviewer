"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useAuth";
import { getJSON, postJSON, api } from "@/lib/client";
import { Button, Card, EmptyState, ErrorBanner, Input, PageHeader, Spinner, SuccessBanner } from "@/components/ui";

export default function ProjectsPage() {
  const { loading } = useRequireAuth();
  const [config, setConfig] = useState<any>(null);
  const [installations, setInstallations] = useState<any[]>([]);
  const [repos, setRepos] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState("");
  const [selectedInstallation, setSelectedInstallation] = useState<number | "">("");
  const [lookup, setLookup] = useState("");
  const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [cfg, inst] = await Promise.all([getJSON("/api/config"), getJSON("/api/github/installations")]);
      setConfig(cfg); setInstallations(inst.installations || []);
      const cached = await getJSON(`/api/github/repos?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(lang)}`);
      setRepos(cached.repositories || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load projects."); }
  }, [query, lang]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); }, [query, lang, load]);

  async function syncFromGithub() {
    if (!selectedInstallation) { setError("Choose an installation first, then sync its repositories."); return; }
    setSyncing(true); setError(""); setMessage("");
    try {
      const data = await getJSON(`/api/github/repos?installationId=${selectedInstallation}&sync=1`);
      setRepos(data.repositories || []); setMessage(`Synced ${data.repositories.length} repositories from GitHub.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Sync failed."); }
    finally { setSyncing(false); }
  }
  async function lookupPublic() {
    setError(""); setMessage("");
    try {
      const data = await getJSON(`/api/projects?repo=${encodeURIComponent(lookup.trim())}`);
      setRepos([data.repository, ...repos.filter((r) => r.full_name !== data.repository.full_name)]);
      setMessage(`${data.repository.full_name} cached. Public repositories only — private repos require a GitHub App installation.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Lookup failed."); }
  }
  async function disconnect(id: number) {
    if (!confirm("Disconnect this GitHub installation? Cached repository metadata stays, but live access is revoked.")) return;
    await postJSON("/api/github/disconnect", { installationId: id }).catch(() => undefined);
    setInstallations((prev) => prev.filter((i) => i.installation_id !== id)); setMessage("GitHub installation disconnected.");
  }
  const languages = Array.from(new Set(repos.map((r) => r.language).filter(Boolean))).sort();

  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Projects" sub="Repositories you have authorized through GitHub. Inspections are manual only." action={config?.githubConfigured ? <Button href="/api/github/connect">Connect GitHub</Button> : undefined} />
      {error && <ErrorBanner message={error} />}
      {message && <SuccessBanner message={message} />}
      {!config?.githubConfigured && (
        <Card className="mb-4 p-5">
          <h2 className="text-sm font-semibold">GitHub is not configured on the server</h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">Set <span className="font-mono text-zinc-200">GITHUB_CLIENT_ID</span> and <span className="font-mono text-zinc-200">GITHUB_CLIENT_SECRET</span> (OAuth App) plus <span className="font-mono text-zinc-200">GITHUB_APP_ID</span> / <span className="font-mono text-zinc-200">GITHUB_PRIVATE_KEY</span> (GitHub App) in the environment. Public repositories can still be looked up below.</p>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Installations</h2>
          {installations.length === 0 ? <p className="mt-3 text-sm text-zinc-400">No installations connected. Connect GitHub and install the GitHub App on the repositories you want to inspect.</p> : (
            <ul className="mt-3 space-y-3">
              {installations.map((i) => (
                <li key={i.installation_id} className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2 text-sm">
                  <span><span className="font-medium">{i.account_login}</span><span className="block text-xs text-zinc-500">ID {i.installation_id} · {i.repository_selection}</span></span>
                  <button onClick={() => disconnect(i.installation_id)} className="text-red-300 hover:text-red-200">Disconnect</button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 space-y-3">
            <label className="block text-xs uppercase tracking-wider text-zinc-500">Sync repositories from</label>
            <select value={selectedInstallation} onChange={(e) => setSelectedInstallation(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-md border border-line bg-black px-3 py-2 text-sm">
              <option value="">Select installation…</option>
              {installations.map((i) => <option key={i.installation_id} value={i.installation_id}>{i.account_login} ({i.installation_id})</option>)}
            </select>
            <Button variant="ghost" className="w-full" disabled={syncing} onClick={syncFromGithub}>{syncing ? "Syncing…" : "Sync repositories"}</Button>
          </div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Look up a public repository</h2>
          <p className="mt-1 text-sm text-zinc-400">Use owner/repository. Private repositories require an installation sync.</p>
          <div className="mt-4 flex gap-2">
            <Input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="vercel/next.js" />
            <Button onClick={lookupPublic}>Look up</Button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500">Search cached</label><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Repository name…" /></div>
            <div><label className="mb-1.5 block text-xs uppercase tracking-wider text-zinc-500">Language</label>
              <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full rounded-md border border-line bg-black px-3 py-2 text-sm">
                <option value="">All languages</option>{languages.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4">
        {repos.length === 0 ? (
          <EmptyState title="No repositories cached yet" body="Sync an installation or look up a public repository to populate this list. Nothing is invented — only records from GitHub or your database appear here." action={<Button href="/inspector">Go to AI Inspector</Button>} />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-panel text-xs uppercase tracking-wider text-zinc-500">
                <tr><th className="px-5 py-3 font-medium">Repository</th><th className="px-5 py-3 font-medium">Language</th><th className="px-5 py-3 font-medium">Default branch</th><th className="px-5 py-3 font-medium">Stars</th><th className="px-5 py-3 font-medium">Last pushed</th><th className="px-5 py-3 font-medium">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-line bg-panel">
                {repos.map((r) => (
                  <tr key={`${r.github_id}-${r.user_id || ""}`} className="hover:bg-panel2">
                    <td className="px-5 py-3"><a href={r.html_url} target="_blank" rel="noreferrer" className="font-medium text-white hover:underline">{r.full_name}</a><span className="block text-xs text-zinc-500">{r.description || "No description"}{r.private ? " · Private" : ""}</span></td>
                    <td className="px-5 py-3 text-zinc-300">{r.language || "—"}</td>
                    <td className="px-5 py-3 font-mono text-xs text-zinc-300">{r.default_branch}</td>
                    <td className="px-5 py-3 text-zinc-300">{r.stargazers_count}</td>
                    <td className="px-5 py-3 text-zinc-400">{r.pushed_at ? new Date(r.pushed_at).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-3"><a href={`/inspector?repo=${encodeURIComponent(r.full_name)}`} className="text-white underline">Inspect</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
