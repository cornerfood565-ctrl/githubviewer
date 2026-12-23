import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getJSON } from "@/lib/client";

export function useRequireAuth() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    getJSON("/api/auth/me").then((d) => { setUser(d.user); setLoading(false); })
      .catch(() => router.replace("/login"));
  }, [router]);
  return { user, loading };
}
