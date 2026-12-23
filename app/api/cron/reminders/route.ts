import { json, err } from "@/lib/api";
import { env } from "@/lib/env";
import { deliverDueReminders } from "@/lib/cron";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` automatically.
  const auth = req.headers.get("authorization") || "";
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) return err("Unauthorized.", 401);
  try {
    const result = await deliverDueReminders();
    return json({ ok: true, ...result });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Reminder delivery failed.", 500);
  }
}
