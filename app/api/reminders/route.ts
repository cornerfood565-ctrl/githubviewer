import { json, err, guard, isResponse } from "@/lib/api";
import { listReminders, saveReminder } from "@/lib/store";
import { zonedToUtc } from "@/lib/timezone";
import { uid, nowIso } from "@/lib/crypto";
export const dynamic = "force-dynamic";

export async function GET() {
  const g = await guard(); if (isResponse(g)) return g;
  return json({ reminders: await listReminders(g.session.token, g.session.user.id) });
}

export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const description = typeof body.description === "string" ? body.description.slice(0, 2000) : "";
  const date = typeof body.date === "string" ? body.date : "";
  const time = typeof body.time === "string" ? body.time : "09:00";
  const timezone = typeof body.timezone === "string" && body.timezone ? body.timezone : "UTC";
  const frequency = ["once", "daily", "weekly", "monthly"].includes(body.frequency) ? body.frequency : "once";
  if (!title) return err("Reminder title is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return err("Valid date and time are required.");
  let nextRun: Date;
  try { nextRun = zonedToUtc(date, time, timezone); } catch { return err("Invalid timezone.", 400); }
  if (nextRun.getTime() <= Date.now()) return err("Reminder date/time must be in the future.");
  const reminder = {
    id: uid(), user_id: g.session.user.id, title, description,
    scheduled_at: nextRun.toISOString(), timezone, frequency,
    status: "active" as const, next_run_at: nextRun.toISOString(),
    created_at: nowIso(), updated_at: nowIso(),
  };
  await saveReminder(g.session.token, reminder);
  return json({ reminder }, 201);
}
