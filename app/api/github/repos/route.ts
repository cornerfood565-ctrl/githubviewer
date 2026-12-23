import { json, err, guard, isResponse } from "@/lib/api";
import { listInstallationRepos } from "@/lib/github";
import { upsertRepository, listCachedRepositories } from "@/lib/store";
import { nowIso, uid } from "@/lib/crypto";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const url = new URL(req.url);
  const installationId = Number(url.searchParams.get("installationId") || 0);
  const sync = url.searchParams.get("sync") === "1";

  // Cached / search path (works without a live GitHub call).
  if (!installationId || url.searchParams.has("q") || url.searchParams.has("lang")) {
    const repos = await listCachedRepositories(g.session.token, g.session.user.id, url.searchParams.get("q") || undefined, url.searchParams.get("lang") || undefined);
    return json({ repositories: repos, source: "cache" });
  }
  if (!sync) {
    const repos = await listCachedRepositories(g.session.token, g.session.user.id);
    return json({ repositories: repos.filter((r) => r.installation_id === installationId), source: "cache" });
  }
  try {
    const fresh = await listInstallationRepos(installationId);
    for (const r of fresh) {
      await upsertRepository(g.session.token, {
        id: uid(), user_id: g.session.user.id, installation_id: installationId, github_id: r.id,
        full_name: r.full_name, name: r.name, owner: r.owner.login, private: r.private,
        default_branch: r.default_branch, description: r.description, html_url: r.html_url,
        language: r.language, stargazers_count: r.stargazers_count, forks_count: r.forks_count,
        pushed_at: r.pushed_at, updated_at: r.updated_at, last_synced_at: nowIso(),
      });
    }
    const cached = await listCachedRepositories(g.session.token, g.session.user.id);
    return json({ repositories: cached.filter((r) => r.installation_id === installationId), source: "github" });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Failed to load repositories from GitHub.", 502);
  }
}
