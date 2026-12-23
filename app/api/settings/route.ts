import { json, err, guard, isResponse } from "@/lib/api";
import { getSettings, saveSettings } from "@/lib/store";
import { env } from "@/lib/env";
import { nowIso } from "@/lib/crypto";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  return json({ settings: await getSettings(g.session.token, g.session.user.id) });
}
export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const current = await getSettings(g.session.token, g.session.user.id);
  const maxContext = Number.isInteger(body.max_context_chars) ? Math.min(200000, Math.max(12000, body.max_context_chars)) : current.max_context_chars;
  const maxFiles = Number.isInteger(body.max_files) ? Math.min(120, Math.max(5, body.max_files)) : current.max_files;
  const minConfidence = Number.isInteger(body.min_confidence) ? Math.min(95, Math.max(0, body.min_confidence)) : current.min_confidence;
  const model = typeof body.groq_model === "string" && body.groq_model.trim() ? body.groq_model.trim() : env.groqModel;
  await saveSettings(g.session.token, { ...current, groq_model: model, max_context_chars: maxContext, max_files: maxFiles, min_confidence: minConfidence, updated_at: nowIso() });
  return json({ ok: true });
}
