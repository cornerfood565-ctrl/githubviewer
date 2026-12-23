# Setup

## Quick start (local development, no credentials needed)

```bash
npm install
npm run dev
```

With no `NEXT_PUBLIC_SUPABASE_URL` set, the app runs in **local mode**: server-side
file-backed store (`data/local-db.json`, git-ignored) and local password auth
(scrypt hashes). This exercises every page, the inspection pipeline against
public GitHub repositories, Discord webhooks and reminders end to end.

Local-mode limitations (by design): no real Supabase Auth, no GitHub App token
minting, no emailed password-reset links (a dev reset token is returned by
`POST /api/auth/forgot-password` instead). Groq still requires a real key.

## Production setup

1. **Supabase** — create a project, run `supabase/migrations/001_init.sql`
   (SQL editor or `supabase db push`). Enable Email auth. Copy
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` (server-only).
2. **Groq** — create a key at console.groq.com. Set `GROQ_API_KEY` and
   `GROQ_MODEL` (default `openai/gpt-oss-120b`; the deprecated
   `llama-3.3-70b-versatile` is intentionally **not** used). The model list is
   fetched live from `GET /api/groq/models`.
3. **GitHub** — create a GitHub App (repository read-only, Contents:
   Read-only) and an OAuth App for user sign-in. Set `GITHUB_APP_ID`,
   `GITHUB_PRIVATE_KEY`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`,
   `NEXT_PUBLIC_APP_URL`. OAuth callback: `https://<your-domain>/api/github/callback`.
   Users install the app from the GitHub App page, then **Connect GitHub** in
   the Projects page.
4. **Discord** — create a webhook in a channel (Settings → Integrations →
   Webhooks). Paste it into Discord Notifications; it is AES-256-GCM
   encrypted at rest and only ever masked in the UI. The bot token is
   optional (webhooks are the primary destination).
5. **Secrets** — generate `SESSION_SECRET` and `CRON_SECRET` (long random
   strings). `CRON_SECRET` protects `GET /api/cron/reminders`; Vercel Cron
   sends it automatically when the cron is configured via `vercel.json`.

Copy `.env.example` → `.env.local` and fill in real values. Never commit secrets.

## How inspection works

`POST /api/inspect` (authenticated, 5/hour rate limit):

1. Verifies access — installation token for private repos, unauthenticated
   public read otherwise.
2. Fetches the recursive git tree, excludes binaries, secrets, lockfiles,
   `node_modules`, build output and files > 120 KB.
3. Prioritizes entry points, manifests and `src/` files; caps files and
   context (Settings).
4. Redacts secret-like values, chunks context, calls Groq with JSON-only,
   prompt-injection-hardened prompts (repo content is data, never instructions).
5. Validates findings (severity/category/confidence, de-duplication), computes
   the health score deterministically from severity counts, persists
   inspection + findings, and notifies Discord if enabled.

Groq failures return a real error — the app never fabricates findings.

## Reminders

`GET /api/cron/reminders` (Bearer `CRON_SECRET`) runs every 5 minutes via
`vercel.json`, delivers due reminders to Discord, logs to
`notification_logs`, and advances recurring reminders. No browser tab needed.
