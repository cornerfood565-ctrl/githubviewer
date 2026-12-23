import { json, err, guard, isResponse } from "@/lib/api";
import { updateReminder, deleteReminder } from "@/lib/store";
import { zonedToUtc } from "@/lib/timezone";
import { nowIso } from "@/lib/crypto";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const g = await guard(); if (isResponse(g)) return g;
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 120);
  if (typeof body.description === "string") patch.description = body.description.slice(0, 2000);
  if (["active", "paused", "cancelled"].includes(body.status)) patch.status = body.status;
  if (["once", "daily", "weekly", "monthly"].includes(body.frequency)) patch.frequency = body.frequency;
  if (body.date && body.time && body.timezone) {
    try {
      const next = zonedToUtc(body.date, body.time, body.timezone);
      if (next.getTime() <= Date.now()) return err("Reminder date/time must be in the future.");
      patch.scheduled_at = next.toISOString(); patch.next_run_at = next.toISOString(); patch.timezone = body.timezone;
    } catch { return err("Invalid date/time or timezone."); }
  }
  if (!Object.keys(patch).length) return err("Nothing to update.");
  await updateReminder(g.session.token, params.id, g.session.user.id, patch as any);
  return json({ ok: true });
}
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const g = await guard(); if (isResponse(g)) return g;
  await deleteReminder(g.session.token, params.id, g.session.user.id);
  return json({ ok: true });
}
