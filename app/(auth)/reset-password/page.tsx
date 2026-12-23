"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, SuccessBanner, Input, Label } from "@/components/ui";

function ResetForm() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") || params.get("access_token") || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [done, setDone] = useState(false); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try { await postJSON("/api/auth/reset-password", { token, password }); setDone(true); }
    catch (err) { setError(err instanceof Error ? err.message : "Reset failed."); }
    finally { setLoading(false); }
  }
  return (
    <Card className="p-6">
      <h1 className="text-xl font-semibold text-white">Set a new password</h1>
      <p className="mt-1 text-sm text-zinc-400">Paste the reset token from the email (or use the dev token shown in local mode).</p>
      {error && <div className="mt-4"><ErrorBanner message={error} /></div>}
      {done ? <div className="mt-4"><SuccessBanner message="Password updated. You can sign in now." /></div> : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><Label>Reset token</Label><Input required value={token} onChange={(e) => setToken(e.target.value)} className="font-mono text-xs" /></div>
          <div><Label>New password</Label><Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <Button className="w-full" disabled={loading}>{loading ? "Updating…" : "Update password"}</Button>
        </form>
      )}
      <p className="mt-5 text-center text-sm text-zinc-500"><Link href="/login" className="text-white hover:underline">Back to sign in</Link></p>
    </Card>
  );
}
export default function ResetPasswordPage() { return <Suspense><ResetForm /></Suspense>; }
