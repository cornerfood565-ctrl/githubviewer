"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState(false);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");setError(false);
    const supabase=createClient();
    const {error:resetError}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/auth/callback?next=/reset-password`});
    if(resetError){setError(true);setMessage(resetError.message);}else{setMessage("If an account exists for that email, a password reset link will arrive shortly.");}
    setBusy(false);
  }

  return <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-20">
    <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#101214] p-7 sm:p-9">
      <Link href="/login" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white"><ArrowLeft size={14}/> Back to sign in</Link>
      <p className="mt-9 text-xs tracking-[.2em] text-zinc-500">ACCOUNT RECOVERY</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-500">Enter the email address associated with your account. We’ll send a secure reset link if the account exists.</p>
      <form onSubmit={submit} className="mt-8">
        <label htmlFor="email" className="block text-xs font-medium text-zinc-300">EMAIL ADDRESS</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="mt-2 h-12 w-full rounded-lg border border-zinc-700 bg-[#090a0b] px-3.5 text-sm outline-none placeholder:text-zinc-600 focus:border-zinc-400"/>
        {message&&<p role="status" className={`mt-4 text-xs leading-5 ${error?"text-red-300":"text-zinc-300"}`}>{message}</p>}
        <button disabled={busy} className="mt-6 flex h-12 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-50">{busy?"Sending…":<>Send reset link <ArrowUpRight size={16} className="ml-2"/></>}</button>
      </form>
    </div>
  </main>;
}