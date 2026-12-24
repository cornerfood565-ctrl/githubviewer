import Link from "next/link";
import { ArrowUpRight, Github, ShieldCheck, ScanSearch, Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <main className="min-h-screen bg-ink">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
      <Link href="/" className="text-sm font-semibold tracking-[.18em]">GPI<span className="text-zinc-500"> / INSPECTOR</span></Link>
      <nav className="flex items-center gap-3 text-sm">
        {user ? <Link href="/dashboard" className="rounded-lg bg-white px-4 py-2 font-medium text-black">Open dashboard <ArrowUpRight size={15} className="ml-1 inline"/></Link> : <Link href="/login" className="rounded-lg border border-line px-4 py-2 hover:bg-white/5">Sign in</Link>}
      </nav>
    </header>
    <section className="mx-auto grid max-w-7xl gap-14 px-6 pb-24 pt-24 md:grid-cols-[1.2fr_.8fr] md:pt-36">
      <div><p className="mb-6 text-xs font-semibold tracking-[.24em] text-zinc-500">REPOSITORY INTELLIGENCE</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">Understand your code. <span className="text-zinc-500">Improve with intent.</span></h1>
        <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-400">A focused workspace for manual AI code inspections, actionable findings, and developer reminders.</p>
        <div className="mt-9 flex flex-wrap gap-3"><Link href={user ? "/dashboard" : "/login"} className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black">Get started <ArrowUpRight size={16} className="ml-2 inline"/></Link><a href="#workflow" className="rounded-lg border border-line px-5 py-3 text-sm text-zinc-300">How it works</a></div>
      </div>
      <div className="rounded-2xl border border-line bg-panel p-7">
        <div className="mb-8 flex items-center justify-between"><span className="text-xs tracking-widest text-zinc-500">INSPECTION PRINCIPLES</span><span className="h-2 w-2 rounded-full bg-emerald-400"/></div>
        {[{icon:Github,title:"Authorized repositories",desc:"Only inspect repositories you can access."},{icon:ScanSearch,title:"Manual by design",desc:"Analysis starts only when you press Inspect Project."},{icon:ShieldCheck,title:"No code execution",desc:"Repository content is treated as untrusted input."},{icon:Bell,title:"Useful notifications",desc:"Send reports and reminders to your Discord destination."}].map(({icon:Icon,title,desc})=><div key={title} className="flex gap-4 border-t border-line py-5"><Icon className="mt-1 text-zinc-400" size={19}/><div><h2 className="text-sm font-medium">{title}</h2><p className="mt-1 text-sm text-zinc-500">{desc}</p></div></div>)}
      </div>
    </section>
    <section id="workflow" className="mx-auto max-w-7xl border-t border-line px-6 py-12 text-sm text-zinc-500">Connect GitHub → choose a repository → manually inspect → review findings.</section>
  </main>;
}