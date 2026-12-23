import { json, err } from "@/lib/api";
import { demoSignIn } from "@/lib/auth";
export async function POST() {
  try {
    const s = await demoSignIn();
    return json({ user: s.user, demo: true });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Demo login failed.", 503);
  }
}
