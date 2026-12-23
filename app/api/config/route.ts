import { json } from "@/lib/api";
import { publicConfig } from "@/lib/env";
export const dynamic = "force-dynamic";
export async function GET() { return json(publicConfig()); }
