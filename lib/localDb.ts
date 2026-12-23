import fs from "fs";
import path from "path";
import type { LocalDb } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "local-db.json");
const emptyDb = (): LocalDb => ({
  users: [], profiles: [], github_installations: [], repositories: [], inspections: [],
  findings: [], discord_integrations: [], reminders: [], notification_logs: [],
  user_settings: [], password_resets: [],
});

export function readDb(): LocalDb {
  try {
    if (!fs.existsSync(DB_PATH)) return emptyDb();
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as LocalDb;
    return { ...emptyDb(), ...parsed };
  } catch { return emptyDb(); }
}
export function writeDb(db: LocalDb) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_PATH);
}
export function updateDb(fn: (db: LocalDb) => void): LocalDb {
  const db = readDb(); fn(db); writeDb(db); return db;
}
