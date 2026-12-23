import crypto from "crypto";
import { env, isGithubAppConfigured } from "./env";
import { decryptSecret } from "./crypto";

/** Create a GitHub App JWT (RS256) from the private key. Server-side only. */
export function createAppJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = { iat: now - 60, exp: now + 9 * 60, iss: env.githubAppId };
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64(header)}.${b64(payload)}`;
  const key = env.githubPrivateKey.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  return `${unsigned}.${signer.sign(key).toString("base64url")}`;
}

async function githubFetch(path: string, token?: string | null, init: RequestInit = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      ...(token && token !== "anonymous" ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new Error(`GitHub API ${res.status}: ${body.slice(0, 300)}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return res.json();
}

export async function getInstallationToken(installationId: number): Promise<string> {
  if (!isGithubAppConfigured()) throw new Error("GitHub App is not configured. Set GITHUB_APP_ID and GITHUB_PRIVATE_KEY.");
  const res = await fetch(`https://api.github.com/app/installations/${installationId}/access_tokens`, {
    method: "POST",
    headers: { Authorization: `Bearer ${createAppJwt()}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
  if (!res.ok) throw new Error(`Failed to create installation token (${res.status}). The installation may have been removed.`);
  const data = await res.json();
  return data.token as string;
}

export interface GithubRepo {
  id: number; full_name: string; name: string; owner: { login: string };
  private: boolean; default_branch: string; description: string | null;
  html_url: string; language: string | null; stargazers_count: number;
  forks_count: number; pushed_at: string | null; updated_at: string;
}

export async function listInstallationRepos(installationId: number, perPage = 100): Promise<GithubRepo[]> {
  const token = await getInstallationToken(installationId);
  const out: GithubRepo[] = [];
  let page = 1;
  while (page <= 10) {
    const data = await githubFetch(`/installation/repositories?per_page=${perPage}&page=${page}`, token) as { repositories?: GithubRepo[] } | null;
    if (!data?.repositories?.length) break;
    out.push(...data.repositories);
    if (data.repositories.length < perPage) break;
    page++;
  }
  return out;
}
export async function listUserInstallations(userAccessToken: string) {
  const data = await githubFetch(`/user/installations?per_page=100`, userAccessToken) as { installations?: Array<{ id: number; account: { login: string; type: string }; repository_selection: string }> } | null;
  return data?.installations || [];
}
export async function exchangeOAuthCode(code: string) {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: env.githubClientId, client_secret: env.githubClientSecret, code }),
  });
  if (!res.ok) throw new Error("GitHub OAuth exchange failed.");
  const data = await res.json();
  if (data.error) throw new Error(data.error_description || "GitHub OAuth exchange failed.");
  return data as { access_token: string; token_type: string; scope: string };
}
export async function getGithubUser(accessToken: string) {
  return githubFetch("/user", accessToken) as Promise<{ login: string; id: number; avatar_url?: string }>;
}

export interface RepoMeta extends GithubRepo { commits?: Array<{ sha: string; message: string; date: string; author: string }>; languages?: Record<string, number> }

export async function fetchRepoMeta(fullName: string, token?: string | null): Promise<RepoMeta> {
  const repo = await githubFetch(`/repos/${fullName}`, token || "anonymous") as GithubRepo | null;
  if (!repo) throw new Error(`Repository "${fullName}" was not found or is not accessible.`);
  // Unauthenticated requests share a low rate limit; anonymous marker avoids sending a bad token.
  if (repo) {
    try {
      const [langs, commits] = await Promise.all([
        token ? githubFetch(`/repos/${fullName}/languages`, token) : Promise.resolve(null),
        token ? githubFetch(`/repos/${fullName}/commits?per_page=5&sha=${encodeURIComponent(repo.default_branch)}`, token) : Promise.resolve(null),
      ]);
      return {
        ...repo,
        languages: langs as Record<string, number> | undefined,
        commits: Array.isArray(commits) ? commits.map((c: any) => ({ sha: c.sha, message: c.commit?.message?.split("\n")[0] || "", date: c.commit?.author?.date || "", author: c.author?.login || c.commit?.author?.name || "" })) : undefined,
      };
    } catch { return repo; }
  }
  return repo;
}

export interface TreeEntry { path: string; type: "blob" | "tree"; size?: number; sha: string }

export async function fetchRepoTree(fullName: string, branch: string, token?: string | null): Promise<TreeEntry[]> {
  const data = await githubFetch(`/repos/${fullName}/git/refs/heads/${encodeURIComponent(branch)}`, token || "anonymous") as { object?: { sha: string } } | null;
  if (!data?.object?.sha) throw new Error(`Branch "${branch}" could not be resolved.`);
  const tree = await githubFetch(`/repos/${fullName}/git/trees/${data.object.sha}?recursive=1`, token || "anonymous") as { tree?: TreeEntry[]; truncated?: boolean } | null;
  if (!tree?.tree) throw new Error("Repository tree could not be fetched.");
  if (tree.truncated) throw new Error("Repository is too large (tree response truncated). Inspect a smaller subset manually.");
  return tree.tree;
}

export async function fetchFileContent(fullName: string, path: string, token?: string | null): Promise<string | null> {
  try {
    const data = await githubFetch(`/repos/${fullName}/contents/${path.split("/").map(encodeURIComponent).join("/")}`, token || "anonymous") as { content?: string; encoding?: string } | null;
    if (!data?.content || data.encoding !== "base64") return null;
    const buf = Buffer.from(data.content, "base64");
    if (buf.includes(0)) return null; // binary
    return buf.toString("utf8");
  } catch { return null; }
}

export function tokenFromInstallation(encrypted: string | null): string | null {
  return decryptSecret(encrypted);
}
