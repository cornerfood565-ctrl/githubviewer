"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getJSON, postJSON } from "@/lib/client";

const NAV = [
  { href: "/overview", label: "Overview", icon: "▦" },
  { href: "/projects", label: "Projects", icon: "◫" },
  { href: "/inspector", label: "AI Inspector", icon: "⌕" },
  { href: "/reports", label: "Inspection Reports", icon: "▤" },
  { href: "/history", label: "Inspection History", icon: "↺" },
  { href: "/discord", label: "Discord Notifications", icon: "✦" },
  { href: "/reminders", label: "Reminders", icon: "◷" },
  { href: "/settings", label: "Settings", icon: "⚙" },
  { href: "/account", label: "Account", icon: "●" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  useEffect(() => { getJSON("/api/auth/me").then((d) => setEmail(d.user?.email || "")).catch(() => {}); }, []);
  async function logout() { await postJSON("/api/auth/signout").catch(() => {}); router.replace("/login"); }
  const active = NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));

  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ink/95 px-4 py-3 backdrop-blur lg:hidden">
        <span className="text-sm font-semibold tracking-tight text-white">GitHub Project Inspector</span>
        <button onClick={() => setOpen(!open)} aria-label="Toggle navigation" className="rounded-md border border-line px-3 py-1.5 text-sm text-white">☰</button>
      </div>
      <aside className={`${open ? "flex" : "hidden"} lg:flex w-64 shrink-0 flex-col border-r border-line bg-panel px-4 py-5 lg:sticky lg:top-0 lg:h-screen`}>
        <Link href="/overview" className="px-2 text-[15px] font-semibold tracking-tight text-white">
          GitHub Project <span className="text-zinc-400">Inspector</span>
          <span className="mt-1 block text-[11px] font-normal uppercase tracking-widest text-zinc-500">AI code review</span>
        </Link>
        <nav className="mt-8 space-y-1">
          {NAV.map((item) => {
            const isActive = active?.href === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${isActive ? "bg-zinc-100 text-black font-medium" : "text-zinc-400 hover:bg-panel2 hover:text-white"}`}>
                <span className="w-5 text-center text-xs">{item.icon}</span>{item.label}
                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-black" />}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-line pt-4">
          {email && <p className="truncate px-2 text-xs text-zinc-500">{email}</p>}
          <button onClick={logout} className="mt-3 w-full rounded-md border border-line px-3 py-2 text-left text-sm text-zinc-300 hover:bg-panel2">Sign out</button>
        </div>
      </aside>
    </>
  );
}
