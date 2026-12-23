import { json, err, guard, isResponse } from "@/lib/api";
import { listGroqModels } from "@/lib/groq";
import { isGroqConfigured, env } from "@/lib/env";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  if (!isGroqConfigured()) return err("GROQ_API_KEY is not configured.", 503);
  try { return json({ models: await listGroqModels(), current: env.groqModel }); }
  catch (e) { return err(e instanceof Error ? e.message : "Failed to list Groq models.", 502); }
}
