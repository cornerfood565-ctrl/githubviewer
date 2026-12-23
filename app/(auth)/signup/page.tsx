"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";
import { Button, Card, ErrorBanner, SuccessBanner, Input, Label } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setLoading(true);
    try {
      const data = await postJSON("/api/auth/signup", { email, password });
      if (data.message) setMessage(data.message);
      else router.replace("/overview");
    } catch (err) { setError(err instanceof Error ? err.message : "Sign up failed."); }
    finally { setLoading(false); }
  }
  return (
    <Card className="p-6">
      <h1 className="text-xl font-semibold text-white">Create account</h1>
      <p className="mt-1 text-sm text-zinc-400">Start inspecting GitHub repositories with AI.</p>
      {error && <div className="mt-4"><ErrorBanner message={error} /></div>}
      {message && <div className="mt-4"><SuccessBanner message={message} /></div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><Label>Password</Label><Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /><p className="mt-1 text-xs text-zinc-500">At least 8 characters.</p></div>
        <Button className="w-full" disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-5 text-center text-sm text-zinc-500">Already have an account? <Link href="/login" className="text-white hover:underline">Sign in</Link></p>
    </Card>
  );
}
