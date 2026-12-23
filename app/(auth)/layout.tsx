export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-4 py-10">
      <div className="w-full max-w-md animate-fadein">
        <a href="/" className="mb-8 block text-center text-lg font-semibold tracking-tight text-white">GitHub Project <span className="text-zinc-400">Inspector</span></a>
        {children}
      </div>
    </main>
  );
}
