import type { TreeEntry } from "./github";

const ALLOWED_EXT = new Set([
  "ts", "tsx", "js", "jsx", "mjs", "cjs", "py", "rb", "go", "rs", "java", "kt", "php", "cs", "cpp", "c", "h", "hpp",
  "swift", "scala", "sh", "json", "yaml", "yml", "toml", "xml", "css", "scss", "html", "md", "sql", "graphql", "proto",
  "dockerfile", "tf", "gradle", "csproj", "sln",
]);
const EXCLUDE_DIRS = [
  ".git/", "node_modules/", ".next/", "dist/", "build/", "out/", "target/", "vendor/", "__pycache__/",
  ".venv/", "venv/", "coverage/", ".idea/", ".vscode/", "Pods/", "bin/", "obj/", ".terraform/",
];
const EXCLUDE_FILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", "poetry.lock", "composer.lock",
  "Cargo.lock", "Gemfile.lock", "go.sum", ".env", ".env.local", ".env.production", ".env.development",
]);
const SECRET_NAME = /(\.env|secret|credentials|\.pem$|\.key$|id_rsa|id_ed25519|token\.json)/i;
const MAX_FILE_CHARS = 18000;
const MAX_FILE_BYTES = 120_000;

export function isEligible(entry: TreeEntry): boolean {
  if (entry.type !== "blob") return false;
  if (typeof entry.size === "number" && entry.size > MAX_FILE_BYTES) return false;
  const p = entry.path;
  if (EXCLUDE_DIRS.some((d) => p.includes(d))) return false;
  if (EXCLUDE_FILES.has(p.split("/").pop() || "")) return false;
  if (SECRET_NAME.test(p)) return false;
  if (p.includes("min.js") || p.includes(".min.css") || p.includes("generated")) return false;
  const base = p.split("/").pop() || "";
  if (base === "Dockerfile" || base === "docker-compose.yml" || base === "docker-compose.yaml" || base === ".gitignore") return true;
  const ext = base.includes(".") ? base.split(".").pop()!.toLowerCase() : "";
  return ALLOWED_EXT.has(ext);
}

function priority(path: string): number {
  const p = path.toLowerCase();
  if (p === "readme.md" || p.endsWith("/readme.md")) return 0;
  if (["package.json", "pyproject.toml", "requirements.txt", "cargo.toml", "go.mod", "pom.xml", "composer.json", "gemfile"].includes(p.split("/").pop() || "")) return 1;
  if (p.includes("src/") && /(main|index|app|server|api)\.(ts|js|py|go|rs|java)/.test(p)) return 2;
  if (/^\w+\.(ts|js|py|go|rs|java|rb|php|cs)$/.test(p)) return 3;
  if (p.includes("src/") || p.includes("lib/") || p.includes("app/")) return 4;
  if (p.includes("test") || p.includes("spec") || p.includes("__tests__")) return 7;
  if (p.endsWith(".md") || p.endsWith(".yml") || p.endsWith(".yaml") || p.endsWith(".toml") || p.endsWith(".json")) return 5;
  return 6;
}

export interface ContextFile { path: string; content: string }
export function buildChunks(files: ContextFile[], maxCharsPerChunk: number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const f of files) {
    const block = `\n--- FILE: ${f.path} ---\n${f.content.slice(0, MAX_FILE_CHARS)}\n`;
    if (current && current.length + block.length > maxCharsPerChunk) { chunks.push(current); current = ""; }
    current += block;
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Redact secret-like values from text before it ever leaves the server / reaches the AI. */
const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/((?:api[_-]?key|secret|token|password|passwd|pwd)\s*[:=]\s*["']?)[^\s"'`]+/gi, "$1[REDACTED]"],
  [/(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}/g, "[REDACTED_GITHUB_TOKEN]"],
  [/gsk_[A-Za-z0-9]{16,}/g, "[REDACTED_GROQ_KEY]"],
  [/sk-[A-Za-z0-9]{16,}/g, "[REDACTED_API_KEY]"],
  [/AKIA[0-9A-Z]{16}/g, "[REDACTED_AWS_KEY]"],
  [/(-----BEGIN [A-Z ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+ PRIVATE KEY-----)/g, "[REDACTED_PRIVATE_KEY]"],
  [/xox[baprs]-[A-Za-z0-9-]{10,}/g, "[REDACTED_DISCORD_TOKEN]"],
];
export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce((acc, [re, repl]) => acc.replace(re, repl), text);
}
export function looksBinary(text: string): boolean {
  return text.includes("\0");
}
export { priority };
