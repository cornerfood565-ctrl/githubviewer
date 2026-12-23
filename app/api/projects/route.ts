import { json, err, guard, isResponse } from "@/lib/api";
import { fetchRepoMeta } from "@/lib/github";
import { upsertRepository } from "@/lib/store";
import { uid, nowIso } from "@/lib/crypto";
export const dynamic = "force-dynamic";
/** Fetch & cache a single public repository by owner/name (no automatic inspection). */
export async function GET(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const fullName = new URL(req.url).searchParams.get("repo") || "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(fullName)) return err("Provide a valid owner/repository value.");
  try {
    const meta = await fetchRepoMeta(fullName, null);
    await upsertRepository(g.session.token, {
      id: uid(), user_id: g.session.user.id, installation_id: null, github_id: meta.id,
      full_name: meta.full_name, name: meta.name, owner: meta.owner.login, private: meta.private,
      default_branch: meta.default_branch, description: meta.description, html_url: meta.html_url,
      language: meta.language, stargazers_count: meta.stargazers_count, forks_count: meta.forks_count,
      pushed_at: meta.pushed_at, updated_at: meta.updated_at, last_synced_at: nowIso(),
    }).catch(() => undefined);
    return json({ repository: meta });
  } catch (e) { return err(e instanceof Error ? e.message : "Repository lookup failed.", 502); }
}
