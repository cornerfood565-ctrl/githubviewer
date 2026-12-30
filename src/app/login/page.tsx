"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Eye, EyeOff, ScanSearch, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) {
      setMessage(authError.message);
      setError(true);
      setBusy(false);
      return;
    }
    window.location.assign("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen overflow-hidden bg-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_48%,rgba(255,255,255,0.055),transparent_48%)]" />
      <Link href="/" className="absolute left-6 top-6 z-10 flex items-center gap-3 sm:left-10 sm:top-9">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-sm font-bold tracking-tight">G</span>
        <span className="text-xs font-semibold tracking-[.2em] text-zinc-300">GITHUB PROJECT INSPECTOR</span>
      </Link>

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl items-center gap-12 px-6 pb-12 pt-24 lg:grid-cols-[1fr_440px] lg:gap-24 lg:px-12 lg:pt-20">
        <section className="hidden max-w-xl lg:block">
          <div className="mb-8 flex items-center gap-2 text-xs font-medium tracking-[.22em] text-zinc-500">
            <span className="h-px w-8 bg-zinc-600" /> PRIVATE DEVELOPER WORKSPACE
          </div>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-.045em] xl:text-6xl">
            Clarity for your codebase. <span className="text-zinc-500">Confidence for your next move.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-8 text-zinc-400">
            Inspect repositories on your terms. Get focused analysis, understand potential risks, and keep your projects moving.
          </p>
          <div className="mt-12 grid gap-5 border-t border-zinc-800 pt-7 sm:grid-cols-2">
            <div className="flex gap-3"><ScanSearch size={19} className="mt-0.5 text-zinc-400"/><div><p className="text-sm font-medium text-zinc-200">Manual by design</p><p className="mt-1 text-xs leading-5 text-zinc-500">Your click starts every inspection.</p></div></div>
            <div className="flex gap-3"><ShieldCheck size={19} className="mt-0.5 text-zinc-400"/><div><p className="text-sm font-medium text-zinc-200">Private workspace</p><p className="mt-1 text-xs leading-5 text-zinc-500">Your connected data stays account-scoped.</p></div></div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <p className="text-xs font-medium tracking-[.2em] text-zinc-500">REPOSITORY INTELLIGENCE</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">Welcome back.</h1>
            <p className="mt-2 text-sm leading-6 text-zinc-500">Sign in to continue to your developer workspace.</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-[#101214] p-6 shadow-2xl shadow-black/30 sm:p-9">
            <div className="hidden lg:block">
              <p className="text-xs font-medium tracking-[.2em] text-zinc-500">ACCOUNT ACCESS</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">Sign in</h2>
              <p className="mt-2 text-sm text-zinc-500">Enter your account details to continue.</p>
            </div>
            <form onSubmit={submit} className="mt-2 lg:mt-8">
              <label htmlFor="email" className="block text-xs font-medium text-zinc-300">EMAIL ADDRESS</label>
              <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="mt-2 h-12 w-full rounded-lg border border-zinc-700 bg-[#090a0b] px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-zinc-600 focus:border-zinc-400 focus:ring-2 focus:ring-white/5"/>
              <div className="mt-5 flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-medium text-zinc-300">PASSWORD</label>
                <Link href="/forgot-password" className="text-xs text-zinc-400 transition hover:text-white">Forgot password?</Link>
              </div>
              <div className="relative mt-2">
                <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-lg border border-zinc-700 bg-[#090a0b] px-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-zinc-600 focus:border-zinc-400 focus:ring-2 focus:ring-white/5"/>
                <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-zinc-500 transition hover:text-white">
                  {showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}
                </button>
              </div>
              {message && <p role="alert" className={`mt-4 rounded-lg border px-3 py-2.5 text-xs leading-5 ${error ? "border-red-900/70 bg-red-950/30 text-red-300" : "border-zinc-700 bg-zinc-900 text-zinc-300"}`}>{message}</p>}
              <button type="submit" disabled={busy} className="mt-7 flex h-12 w-full items-center justify-center rounded-lg bg-white px-4 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? "Signing in…" : <>Sign in <ArrowUpRight size={16} className="ml-2"/></>}
              </button>
            </form>
            <div className="mt-7 border-t border-zinc-800 pt-6 text-center text-sm text-zinc-500">
              New to the workspace? <Link href="/signup" className="font-medium text-white underline decoration-zinc-600 underline-offset-4 hover:decoration-white">Create an account</Link>
            </div>
          </div>
          <p className="mt-6 text-center text-[11px] leading-5 text-zinc-600">By continuing, you agree to use repository access responsibly. Inspections run only when you start them.</p>
        </section>
      </div>
    </main>
  );
}
