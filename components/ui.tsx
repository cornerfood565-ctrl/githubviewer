import { ReactNode } from "react";
import Link from "next/link";
import type { Severity } from "@/lib/types";

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger"; href?: string }) {
  const { variant = "primary", href, className = "", children, ...rest } = props;
  const base = "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-white/40";
  const styles = variant === "primary" ? "bg-white text-black hover:bg-zinc-200" : variant === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "border border-line bg-transparent text-zinc-200 hover:bg-panel2";
  if (href) return <Link href={href} className={`${base} ${styles} ${className}`}>{children}</Link>;
  return <button className={`${base} ${styles} ${className}`} {...rest}>{children}</button>;
}
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`w-full rounded-md border border-line bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none ${props.className || ""}`} />;
}
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`w-full rounded-md border border-line bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none ${props.className || ""}`} />;
}
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`w-full rounded-md border border-line bg-black px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none ${props.className || ""}`} />;
}
export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">{children}</label>;
}
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-line bg-panel ${className}`}>{children}</div>;
}
export function CardHeader({ title, sub }: { title: string; sub?: string }) {
  return <div className="border-b border-line px-5 py-4"><h2 className="text-sm font-semibold text-white">{title}</h2>{sub && <p className="mt-0.5 text-xs text-zinc-400">{sub}</p>}</div>;
}
export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-fadein">
      <div><h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>{sub && <p className="mt-1 text-sm text-zinc-400">{sub}</p>}</div>
      {action}
    </div>
  );
}
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line bg-panel px-6 py-12 text-center"><h3 className="text-sm font-semibold text-white">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">{body}</p>{action && <div className="mt-5">{action}</div>}</div>;
}
export function Spinner() {
  return <div className="flex items-center gap-3 text-sm text-zinc-400"><span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-white" /> Loading…</div>;
}
export function ErrorBanner({ message }: { message: string }) {
  return <div className="mb-5 rounded-md border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-200">{message}</div>;
}
export function SuccessBanner({ message }: { message: string }) {
  return <div className="mb-5 rounded-md border border-emerald-900/60 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">{message}</div>;
}
const severityStyles: Record<Severity, string> = {
  critical: "border-red-900/70 bg-red-950/60 text-red-300",
  high: "border-orange-900/70 bg-orange-950/50 text-orange-300",
  medium: "border-yellow-900/70 bg-yellow-950/40 text-yellow-300",
  low: "border-zinc-700 bg-zinc-900 text-zinc-300",
};
export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${severityStyles[severity]}`}>{severity}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "border-emerald-900/70 bg-emerald-950/50 text-emerald-300",
    failed: "border-red-900/70 bg-red-950/50 text-red-300",
    running: "border-yellow-900/70 bg-yellow-950/40 text-yellow-300",
    queued: "border-zinc-700 bg-zinc-900 text-zinc-300",
    active: "border-emerald-900/70 bg-emerald-950/50 text-emerald-300",
    paused: "border-yellow-900/70 bg-yellow-950/40 text-yellow-300",
    cancelled: "border-zinc-700 bg-zinc-900 text-zinc-400",
  };
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${map[status] || "border-zinc-700 bg-zinc-900 text-zinc-300"}`}>{status}</span>;
}
export function HealthScore({ score, size = "md" }: { score: number | null; size?: "sm" | "md" | "lg" }) {
  if (score === null || score === undefined) return <span className="text-zinc-500">—</span>;
  const color = score >= 80 ? "#34d399" : score >= 60 ? "#facc15" : score >= 40 ? "#fb923c" : "#f87171";
  const dim = size === "lg" ? "h-24 w-24 text-2xl" : size === "sm" ? "h-10 w-10 text-xs" : "h-14 w-14 text-base";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`relative flex items-center justify-center rounded-full border-4 ${dim}`} style={{ borderColor: color }}>
        <span className="font-semibold text-white">{score}</span>
      </div>
      <span className="text-[11px] uppercase tracking-wider text-zinc-500">/ 100</span>
    </div>
  );
}
export function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}
export function fmtDuration(ms?: number | null) {
  if (!ms) return "—";
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}
export const categoryLabels: Record<string, string> = {
  bugs: "Bug Detection", code_quality: "Code Quality", security: "Security", dependencies: "Dependencies",
  dead_code: "Dead Code", architecture: "Architecture", performance: "Performance", improvements: "Improvements",
};
