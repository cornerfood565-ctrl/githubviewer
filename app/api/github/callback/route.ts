import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getSession } from "@/lib/auth";
import { verifyToken, encryptSecret, uid, nowIso } from "@/lib/crypto";
import { exchangeOAuthCode, getGithubUser, listUserInstallations } from "@/lib/github";
import { saveInstallation, upsertProfile, getProfile } from "@/lib/store";
import { cookies } from "next/headers";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";
  const expected = cookies().get("gpi_github_state")?.value || "";
  const session = await getSession().catch(() => null);
  const fail = (m: string) => NextResponse.redirect(new URL(`/projects?github=${encodeURIComponent(m)}`, env.appUrl));

  if (!session) return fail("sign-in required first");
  if (!code || state !== expected || !verifyToken(state)) return fail("invalid OAuth state");
  try {
    const token = await exchangeOAuthCode(code);
    const ghUser = await getGithubUser(token.access_token);
    const installations = await listUserInstallations(token.access_token);
    if (!installations.length) return fail("no GitHub App installations found — install the app on GitHub first");
    for (const inst of installations) {
      await saveInstallation(session.token, {
        id: uid(), user_id: session.user.id, installation_id: inst.id,
        account_login: inst.account.login, account_type: inst.account.type,
        repository_selection: inst.repository_selection, status: "connected",
        encrypted_access_token: encryptSecret(token.access_token),
        created_at: nowIso(), updated_at: nowIso(),
      });
    }
    const profile = await getProfile(session.token, session.user.id).catch(() => null);
    if (profile) await upsertProfile(session.token, { ...profile, github_username: ghUser.login, avatar_url: ghUser.avatar_url || profile.avatar_url, updated_at: nowIso() });
    cookies().delete("gpi_github_state");
    return NextResponse.redirect(new URL("/projects?github=connected", env.appUrl));
  } catch (e) {
    return fail(e instanceof Error ? e.message : "GitHub connection failed");
  }
}
