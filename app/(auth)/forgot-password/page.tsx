"use client";
import { useState } from "react";
import Link from "next/link";
import { postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, SuccessBanner, Input, Label } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(""); const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [devToken, setDevToken] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setDevToken(""); setLoading(true);
    try {
      const data = await postJSON("/api/auth/forgot-password", { email });
      setMessage(data.message); if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) { setError(err instanceof Error ? err.message : "Request failed."); }
    finally { setLoading(false); }
  }
  return (
    <Card className="p-6">
      <h1 className="text-xl font-semibold text-white">Reset password</h1>
      <p className="mt-1 text-sm text-zinc-400">We will send a reset link if an account exists.</p>
      {error && <div className="mt-4"><ErrorBanner message={error} /></div>}
      {message && <div className="mt-4"><SuccessBanner message={message} /></div>}
      {devToken && (
        <div className="mt-4 rounded-md border border-line bg-black px-4 py-3 text-xs text-zinc-300">
          <p className="font-medium text-white">Local development reset token</p>
          <p className="mt-1 break-all font-mono">{devToken}</p>
          <p className="mt-1 text-zinc-500">Use this token on the reset-password page when Supabase email is not configured.</p>
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <Button className="w-full" disabled={loading}>{loading ? "Sending…" : "Send reset link"}</Button>
      </form>
      <p className="mt-5 text-center text-sm text-zinc-500"><Link href="/login" className="text-white hover:underline">Back to sign in</Link></p>
    </Card>
  );
}
