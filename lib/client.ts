export async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}
export const getJSON = <T = any>(path: string) => api<T>(path);
export const postJSON = <T = any>(path: string, body?: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(body || {}) });
