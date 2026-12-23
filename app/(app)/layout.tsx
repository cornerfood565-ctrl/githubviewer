import Sidebar from "@/components/Sidebar";
import DemoBanner from "@/components/DemoBanner";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-ink text-white">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <DemoBanner />
          {children}
        </div>
      </main>
    </div>
  );
}
