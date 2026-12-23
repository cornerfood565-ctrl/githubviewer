import Link from "next/link";
import { Button, Card } from "@/components/ui";

export default function Home() {
  return (
    <main className="min-h-screen bg-ink text-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold tracking-tight">GitHub Project <span className="text-zinc-400">Inspector</span></span>
          <nav className="flex gap-3">
            <Button variant="ghost" href="/login">Sign in</Button>
            <Button href="/signup">Create account</Button>
          </nav>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">Manual AI inspection · Groq · GitHub App</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Inspect a repository only when you say so.</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400">
          Connect GitHub, pick a repository, and trigger a focused static inspection. Findings are filtered, chunked and sent to Groq as data — never executed — then saved as a professional report you can compare, export and act on.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/signup">Get started</Button>
          <Button variant="ghost" href="/login">View demo dashboard</Button>
          <Button variant="ghost" href="/login">Sign in to your workspace</Button>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Manual only", "No background or automatic scans. You press Inspect Project."],
            ["Filtered context", "Binaries, secrets, lockfiles and build output are excluded before AI."],
            ["Verified vs suspected", "AI suspicions are labelled. No invented line numbers or test results."],
            ["Discord & reminders", "Webhooks, critical alerts and scheduled reminders via cron — not browser tabs."],
          ].map(([t, b]) => (
            <Card key={t} className="p-5"><h3 className="text-sm font-semibold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-zinc-400">{b}</p></Card>
          ))}
        </div>
      </section>
    </main>
  );
}
