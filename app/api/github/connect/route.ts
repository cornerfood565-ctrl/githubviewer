import { NextResponse } from "next/server";
import { env, isGithubConfigured } from "@/lib/env";
import { getSession } from "@/lib/auth";
import { signToken } from "@/lib/crypto";
import { cookies } from "next/headers";

/** Starts GitHub OAuth (user token + installation listing). Requires sign-in first. */
export async function GET() {
  const session = await getSession().catch(() => null);
  if (!session) return NextResponse.redirect(new URL("/login?next=/projects", env.appUrl));
  if (!isGithubConfigured()) return NextResponse.redirect(new URL("/projects?github=not-configured", env.appUrl));
  const state = signToken({ purpose: "github-oauth", user_id: session.user.id });
  cookies().set("gpi_github_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  const params = new URLSearchParams({
    client_id: env.githubClientId, redirect_uri: `${env.appUrl}/api/github/callback`,
    scope: "read:user", state,
  });
  return NextResponse.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
}
