import { NextResponse } from "next/server";
import { getSession, type Session } from "./auth";

export function json(data: unknown, status = 200) { return NextResponse.json(data, { status }); }
export function err(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }

export async function guard(): Promise<{ session: Session } | NextResponse> {
  try {
    const session = await getSession();
    if (!session) return err("Unauthorized. Please sign in.", 401);
    return { session };
  } catch { return err("Unauthorized.", 401); }
}
export function isResponse(v: { session: Session } | NextResponse): v is NextResponse {
  return v instanceof NextResponse;
}

export function validateEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.trim() : null;
}
export function validatePassword(password: unknown): string | null {
  if (typeof password !== "string" || password.length < 8) return null;
  return password;
}
