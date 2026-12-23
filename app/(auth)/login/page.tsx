"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, Input, Label } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try { await postJSON("/api/auth/signin", { email, password }); router.replace("/overview"); }
    catch (err) { setError(err instanceof Error ? err.message : "Sign in failed."); }
    finally { setLoading(false); }
  }
  return (
    <Card className="p-6">
      <h1 className="text-xl font-semibold text-white">Sign in</h1>
      <p className="mt-1 text-sm text-zinc-400">Access your inspections, reports and reminders.</p>
      {error && <div className="mt-4"><ErrorBanner message={error} /></div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><Label>Password</Label><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
        <Button className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
      </form>
      <div className="mt-5 flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="text-zinc-400 hover:text-white">Forgot password?</Link>
        <span className="text-zinc-500">No account? <Link href="/signup" className="text-white hover:underline">Sign up</Link></span>
      </div>
    </Card>
  );
}
